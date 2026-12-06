# 双色球历史开奖数据源调研（Cloudflare 部署场景）

> 调研日期：**2026-12-06**（下文所有"实测"均在该日执行）。实测出口 IP 经 `ip-api.com` 确认为 **中国重庆 · CNC/China169 网络**，因此"打不通"只能证明该源拦机器人，**不能**证明境外 IP 被封（标注方式见下）。

## 结论与建议（先看这里）

1. **官方 cwl.gov.cn 接口确认只有 2013-01-01 起共 2098 期**（`total:2098` 实测），`issueStart/issueEnd`、`dayStart/dayEnd` 查 2003–2012 一律 `total:0`；旧路径 `/cwl_admin/kjxx/findDrawNotice`、`/cwl_admin/kjxx/findKjxx/forIssue` 已 404。**官方源拿不到 2003–2012，这是数据缺失，不是参数问题。**
2. **推荐架构：不要把"运行时直连抓取"作为唯一链路。** 主链路 = 外部定时任务（GitHub Actions cron 或国内 VPS）抓取 → 规范化 → 写入 **R2/KV**；Worker 只读 KV 提供服务。运行时兜底 = Worker 直连 **中彩网 JSON 接口**（字段最全、覆盖 2003 至今）；再兜底 = 仓库内预置全量 JSON 快照（零外部依赖）。
3. **首选数据源：中彩网 `m.zhcw.com/clienth5.do`（JSON）**——实测覆盖 2003-02-23 至今 ~3537 期，含销售额、奖池、六个奖级注数与单注金额、兑奖截止日，无需 Cookie/Referer。次选官方 API（仅补 2013 至今的官方口径字段）。
4. **关于 Cloudflare Workers 直连 cwl.gov.cn：无直接证据，判定为高风险。** 未找到任何 Workers/GitHub-Actions 视角的实测记录；仅有社区"cwl.gov.cn 被 WAF 拦截 403"的迁移说明。**建议按"大概率失败"设计，而不是按"能用"设计。**

## 1. 官方源 `findDrawNotice` 核查（实测，2026-12-06）

| 问题 | 结论 | 证据 |
|---|---|---|
| 基础接口可用性 | `200`，`state:0`，`total:2098`，`pageNum:420`(pageSize=5)。与你实测一致 | `https://www.cwl.gov.cn/cwl_admin/front/cwlkj/search/kjxx/findDrawNotice?name=ssq&pageNo=1&pageSize=5&systemType=PC`（直接证据） |
| 1a 参数全集 | 官方前端 `wqcx()` 支持 `name, issueCount, issueStart, issueEnd, dayStart, dayEnd, pageNo, pageSize, week, systemType` 共 10 个参数；**没有**年份/彩种历史库参数 | `https://www.cwl.gov.cn/js/lottery.js`（直接证据，前端源码） |
| 1a 期号区间取 2003 | `issueStart=2003001&issueEnd=2003010` → `state:1,total:0` | 同上接口 + 参数（直接证据） |
| 1a 日期区间取 2003 | `dayStart=2003-02-23&dayEnd=2003-12-31` → `total:0,Tflag:2` | 同上（直接证据） |
| 1a 对照实验（排除参数写错） | `issueStart=2013001&issueEnd=2013010` → `total:10`；`2012001-2012154` → `total:0`。**区间参数有效，2012 及更早确无数据** | 同上（直接证据，关键对照） |
| 1a 其它官方页面 | "往期开奖公告" `https://www.cwl.gov.cn/ygkj/wqkjgg/ssq/` 是 JS 空壳表格，引用的正是同一套 `lottery.js` + 同一 API；**官方站自身也没有 2003–2012 的独立列表入口** | 该页 raw HTML 无任何数据行（直接证据）；"同一 API 驱动"为**研究者推断** |
| 1a 旧接口 | `/cwl_admin/kjxx/findDrawNotice`、`/cwl_admin/kjxx/findKjxx/forIssue?code=2003001` 均返回站点 404 页 | 实测（直接证据） |
| 1b 反爬 | 实测用**机器人 UA**（`OpenAI File Downloader, XaiImageApiFetch/1.0`，经 `httpbin.org/headers` 确认）+ 无 Referer + 无 Cookie → 仍返回正常 JSON。**当前无 UA 白名单、无 Referer 强制、无 Cookie 前置** | 实测（直接证据，限于中国 IP 单点） |
| 1b 频率限制/WAF | 本轮约 10 次连续请求未触发限频；官方站点由国内云 WAF 承载（具体厂商**未验证**） | 实测 + 推断 |
| 1c 境外 IP 403 | **未取得直接证据。** 找不到 Cloudflare Workers / 境外 VPS 访问 cwl.gov.cn 的公开实测记录 | 见下"缺失证据" |
| 1c 社区间接证据 | 某开源工具 README："v6.3 改动（2026-05）：数据源从 cwl.gov.cn（**被 WAF 拦截 403**）迁移至 500.com HTML 表格" | `https://github.com/Lucasyao1985/lottery-skills/blob/main/README.zh-CN.md`（**社区实操记录，非直接复现**；运行环境未说明） |
| 1c 反面证据（有限） | 同日从中国重庆 IP 请求官方页面正常返回；`total:2098` 与 `pageSize=5` 时 `pageNum:420` 的分页数学自洽（`pageSize=1000` 本轮**未复测**） | 实测（说明拦截并非"全 UA 一律拒绝"，更可能落在 IP/地域/频控维度；**此为推断，非结论**） |
| 1c 结构性约束（补充） | Cloudflare Workers 的 `fetch()` **没有 proxy 选项**，`cloudflare:sockets` 只能出原始 TCP —— 想在 Worker 里"走国内代理出海"需自建 TLS over CONNECT，成本高 | `https://github.com/latentharbor/tunnelfetch/blob/main/README.zh-CN.md`（第三方文档，直接引用） |

**判读：** 1(c) 属**未验证但高风险**。任何"Worker 直连官方接口"的方案都必须内置超时（3–5s）+ 缓存兜底，否则一旦失败整站空白。

## 2. 可替代数据源清单（按可靠性/字段完整度排序）

| # | 源 | 入口 URL | 格式 | 覆盖 | 字段 | 反爬 | 近 12 月更新 |
|---|---|---|---|---|---|---|---|
| 1 | **中彩网 移动端 JSON**（首选） | `http://m.zhcw.com/clienth5.do?lottery=FC_SSQ&pageSize=N&pageNo=P&transactionType=300301&src=0000100001%7C6000003060` | JSON | **2003-02-23 至今 ~3537 期**（`pageSize=3`→`totalPage:1179`，`pageSize=2`→`1769`，自洽） | `kjIssue` `kjdate` `kjznum`(6红) `kjtnum`(蓝) `mlist`(本期销量/奖池累计/派奖余额) `bonus[]{zname,znum,money}`(1–6 等奖全量) `awardEndDesc`(兑奖截止日，新期有、老期缺失) | 实测无 UA/Referer/Cookie 要求 | **是**（实测最新 2026140 / 2026-12-06） |
| 2 | **中彩网 往期回顾 HTML** | `https://kaijiang.zhcw.com/zhcw/html/ssq/list.html`；分页 `https://kaijiang.zhcw.com/zhcw/inc/ssq/ssq_wqhg.jsp?pageNum=N` | HTML 表格 | **2003 至今，177 页 / 3536 条**（末页=2003001，实测） | 日期、期号、6红+蓝、销售额、一等奖注数、二等奖注数（**无奖池、无单注金额**） | 实测无要求（机器人 UA 可读） | **是**，但比 JSON 慢约 1 期（顶部 2026139） |
| 3 | **官方 cwl API** | `https://www.cwl.gov.cn/cwl_admin/front/cwlkj/search/kjxx/findDrawNotice?name=ssq&pageNo=1&pageSize=100&systemType=PC` | JSON | **仅 2013-01-01 起 2098 期** | 最权威：`sales` `poolmoney` `prizegrades[1..7]` `addmoney`(派奖) `zj6/mj6`(六等奖翻番) `content`(中奖地区) `detailsLink`；**无兑奖截止日** | 见 §1（UA 不校验；地域/频控风险未知） | **是**（2026140） |
| 4 | 500.com 走势图历史 | `https://datachart.500.com/ssq/history/newinc/history.php?start=03001&end=26140`（亦支持 `?limit=N`） | HTML（**GB2312/GBK**） | 2003-02-23 起（社区与导出数据均以 03001 开头） | 期号、6红、蓝、快乐星期天、**奖池**、一等奖注数/金额、二等奖注数/金额、总投注额、开奖日期 | **有 WAF**：实测同一机器人 UA 被 **Tencent EdgeOne 拦截（HTTP 567「请求已被拦截」）**，需浏览器 UA+Referer，可能需 JS 挑战 | **未验证**（被拦，无法确认） |
| 5 | GitHub 静态数据集 `wangdaodao/DoubleColorBall` | `https://raw.githubusercontent.com/wangdaodao/DoubleColorBall/main/data/<年份>.json`、`/data/index.json`、`/data/latest.json` | JSON（按年分文件） | README 声明 **2003–2026 共 3513 期** | `code` `date` `week` `red[6]` `blue` `sum`(**无销售额/奖池/奖级**) | 无（CDN 可直连） | 声明"开奖日 GitHub Actions 自动跑"；`2026.json` 的 `updatedAt` 为 2026-10-13（搜索索引缓存），**未直接复核**；**许可证未验证（未见 LICENSE）** |
| 6 | GitHub 静态数据集 `BEWINDOWEB/lotterydata` | `https://github.com/BEWINDOWEB/lotterydata` → `lot_500_ssq.txt` / `lot_zhcw_ssq.txt` | 纯文本 CSV | 2003 → **约 2018** | 极全（含奖池、一二等奖注数/金额、总投注额、快乐星期天） | 无 | **否**（最后提交 2018-08-11，已过期）——仅作**字段口径样本**，勿作数据源 |

> 另有 中彩网分布图按年页 `https://tubiao.zhcw.com/tubiao/ssqNew/ssqJsp/ssqZongHeFengBuTuAsc.jsp?kj_year=2003`：**实测可用**，年份下拉覆盖 2003–2026，但号码以"填充格"编码在 49 个 `<td>` 中，解析成本高于 #2，仅在 #1/#2 失效时考虑。

## 3. 字段与口径（以官方 API + 中彩网 JSON 交叉确认）

- **期号**：`年份(4) + 当年序号(3)`，如 `2026140` = 2026 年第 140 期；2003–2004 年数据在部分源写成 5 位 `03001`（缺年份首位），入库时需归一。
- **开奖日**：周二 / 周四 / 周日，**21:15**（官方页 `ygkj/wqkjgg/ssq/` 标注"每周二、四、日21:15开奖"；中彩网 JSON `textTitle` 同为"周二、四、日 21:15"，两源一致）。
- **标准字段**：期号、开奖日期、星期、红球 6（升序，01–33）、蓝球 1（01–16）、销售额（元）、奖池滚存（元）、一等奖注数/单注金额、二等奖注数/单注金额、三~六等奖注数/单注金额、派奖/加奖金额（`addmoney`、`addmoney2`、六等奖翻番 `zj6/mj6`）、一等奖中奖地区（`content`）、开奖公告链接（`detailsLink`）、兑奖截止日（仅中彩网 JSON `awardEndDesc`，且仅近若干年有值）。
- **注意口径差异**：① 六等奖存在"翻番奖"时期，`prizegrades[6].typemoney` 仍为 5，需另取 `zj6/mj6` 才是完整派奖；② 官方 `prizegrades` 的 `type:7` 常年为空；③ 2013 年前部分期的"一等奖单注"含加奖，官方字符串形如 `7500000（含加奖2500000）`，需清洗为数值 + 加奖标记。

## Contradictions

- **2003–2012 是否可得**：官方接口坚决为 0（多参数实测），而中彩网/500.com 均有 2003 起全量 → 属"官方库只保留 2013+"，非"数据不存在"。
- **中彩网最新期**：JSON 接口已到 `2026140`（2026-12-06），HTML 列表页顶部仍是 `2026139` → HTML 页存在 1 期缓存滞后（推断，未查缓存头）。
- **cwl.gov.cn 是否拦境外**：社区称 403；本人中国 IP 实测 200。两者不矛盾（维度不同），但**无法据此断言 Worker 可用**。

## Missing evidence

- **无任何 Cloudflare Workers / 境外 VPS 访问 cwl.gov.cn 的可复现记录**（未在 V2EX / GitHub issues / Stack Overflow / 掘金 找到）。本轮尝试用境外代理复测全部失败（`allorigins` 连 baidu.com 也超时，服务本身故障；`corsproxy.io` 需付费 key；`codetabs` 521）→ **该测试作废，不构成证据**。
- cwl.gov.cn 的 WAF 厂商、是否有 IP 黑白名单、频控阈值：**未验证**。
- 中彩网 `m.zhcw.com` / `kaijiang.zhcw.com` 是否对境外 IP 友好：**未验证**（本轮仅中国 IP 实测）。
- `pageSize=1000` 是否仍可用：本轮**未复测**（仅据 `total` 与 `pageNum` 数学自洽）。
- 2003–2012 各期"开奖公告"静态页（形如 `/c/2013/01/01/384379.shtml`）是否仍存在：**未验证**（无索引页，无法枚举）。
- 各 GitHub 数据集 LICENSE：`wangdaodao/DoubleColorBall` **未验证/未见 LICENSE**；重分发前须自行确认。
- 500.com 在浏览器 UA 下是否仍可抓、其最近 12 个月是否更新：**未验证**（被 EdgeOne 拦在门外）。

## Sources

- 保留：`cwl.gov.cn/cwl_admin/front/cwlkj/search/kjxx/findDrawNotice`（官方一手 JSON，实测）
- 保留：`https://www.cwl.gov.cn/js/lottery.js`（官方前端源码，参数全集的唯一权威依据）
- 保留：`https://www.cwl.gov.cn/ygkj/wqkjgg/ssq/`（官方"往期开奖"，证明官方也无 2003–2012 入口；含 21:15 开奖时间）
- 保留：`http://m.zhcw.com/clienth5.do?...`（覆盖最全、字段最全的 JSON，实测 2003/2011/2026 三个时间点）
- 保留：`https://kaijiang.zhcw.com/zhcw/html/ssq/list.html` + `?pageNum=177`（证明 3536 条、末页 2003001）
- 保留：`https://github.com/wangdaodao/DoubleColorBall`（可直接 CDN 取用的 2003–2026 号码数据集，兜底）
- 保留：`https://github.com/Lucasyao1985/lottery-skills/blob/main/README.zh-CN.md`（cwl 被 WAF 403 的社区记录 + 迁移决策）
- 保留：`https://github.com/latentharbor/tunnelfetch/blob/main/README.zh-CN.md`（Workers 无 proxy 的结构性约束）
- 保留：`https://github.com/BEWINDOWEB/lotterydata`（字段口径样本，2018 数据，勿作源）
- 弃用：`datachart.500.com`（EdgeOne 567，无法取证；仅保留"需伪装请求头"这一结论）
- 弃用：各类 SEO 查询站 / 微信爆款文 / 百度百科（无一手数据，字段不可核）
- 弃用：`allorigins.win`、`corsproxy.io`、`codetabs.com` 代理测试（服务自身故障/需付费，结论作废）

## Next steps

1. **一次性实测（最关键的未知项）**：在本机用 `wrangler dev`（或部署一个临时 Worker）打 `m.zhcw.com` 与 `cwl.gov.cn` 两个 URL，记录状态码/耗时 —— 这一步直接决定"运行时直连"是否可行，成本约 10 分钟。
2. 若 Worker 直连中彩网可用：Worker `fetch` → `caches.default`/KV 双写，cron 每开奖日 21:30 拉取 `pageNo=1&pageSize=3` 增量，全量只在首次/季度重建。
3. 若不可用：把 `m.zhcw.com` 抓取搬到 GitHub Actions（或国内 VPS），产物 commit 到仓库/推 R2，Worker 只读；用 `wangdaodao/DoubleColorBall` 的 raw 链接做二级兜底。
4. 补全 2003–2012 的"奖池/奖级金额"：优先中彩网 JSON（已含），仅当缺字段时再考虑 500.com（需浏览器 UA + GBK 解码 + 失败即跳过）。
