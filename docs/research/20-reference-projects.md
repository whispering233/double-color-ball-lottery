# 研究：双色球 / 彩票数据分析与预测 Web 项目参考

> **采集时间**：2026-12（GitHub 元数据经 ungh.cc 代理 API 实时读取，全量候选中最新 `pushedAt` = 2026-12-03，据此推断采集发生在该日之后）。
> **限制披露**：本机对 `github.com` / `api.github.com` / `raw.githubusercontent.com` 的请求被解析到 127.0.0.1 而拦截，故 star/push/license 取自 ungh.cc（GitHub 只读镜像）与 ecosyste.ms；star 数为采集当日量级、会浮动，凡标「未验证」者为未取得一手证据。

## 摘要

中文「双色球」生态在 GitHub 上**普遍星数不高（多为个位数到三百以内）**，工程质量与「预测宣称」常常背离：星数最高的项目恰恰是停更的 LSTM 预测玩具，而结构最接近「移动端 + 定时更新 + 图表」目标的是两个低星但活跃的静态站项目（sinyu1012/Double-Color-Ball-AI、uriekang1211-bot/dsh-ssq-plugin）。数据侧最值得抄的是 wangdaodao/DoubleColorBall 的「Actions 定时抓取 → 按年 JSON + index/latest 索引 → Pages 发布」模型，以及「内置快照 + 多源容错 + 按期号去重合并」的降级策略。预测侧结论明确：官方（中国福彩、中国体彩、科普中国）与一篇 2026 年 ICCSA 论文都指出开奖独立随机、无可用预测信号，因此本站应把「预测」做成**娱乐性生成器**，而不是准确率营销（设计阶段定稿：保留娱乐性生成器定位，不做回测与预测归档，见 `../design/00-master-design.md`）。

## 一、值得参考的 8 个项目

| 仓库（URL） | ★ / 最后 push | 技术栈 | 数据来源 | 统计/图表能力 | 预测算法（具体） | Web UI | 许可证 |
|---|---|---|---|---|---|---|---|
| [sinyu1012/Double-Color-Ball-AI](https://github.com/sinyu1012/Double-Color-Ball-AI) | 173 / 2026-11-07 | 纯静态 HTML+CSS+JS（无框架）+ Python 生成脚本 | 500.com 爬虫，Actions 每日 22:00 抓取 | 「图表分析 / 历史回溯 / 命中回填」，展示本期策略说明 | 调 4 个 LLM（GPT-5、Claude 4.5、Gemini 2.5、DeepSeek R1）按「热号追随 / 冷号逆向 / 平衡 / 周期 / 综合」5 策略各出 5 注 | 有，静态站部署于 Vercel，声明「完全响应式，支持移动端」 | 未标注（未验证） |
| [KittenCN/predict_Lottery_ticket](https://github.com/KittenCN/predict_Lottery_ticket) | 277 / 2025-10-11 | Python + TensorFlow（LSTM） | 500.com `datachart` 历史表 | 无图表，仅训练日志/评估指标 | 双层 LSTM/RNN 序列建模输出号码（另有 LSTM+CRF 变体分支） | 无（CLI/脚本） | README 写 MIT，ecosyste.ms 识别 GPL-3.0（**矛盾，见下**） |
| [zxz0119/lottery-ai-simulator](https://github.com/zxz0119/lottery-ai-simulator) | 85 / 2026-10-02 | Python + 本地 Web 仪表盘 | 官方/公开源，按彩种单独更新 | 统计分析 + 每次推荐存档 + 开奖后自动回填命中等级/奖金 | 热号、冷号、遗漏、统计特征 + 机器学习候选生成 | 有（本地 Web） | MIT（提交内含 LICENSE） |
| [ai-zxl/open-lottery-ai](https://github.com/ai-zxl/open-lottery-ai) | 11 / 2026-10-23 | FastAPI + PyTorch Transformer + Vue3 + Element Plus + **ECharts** + MySQL + Celery/RabbitMQ + Redis | 自建抓取入库 | 仪表盘 / 数据管理（统计图表）/ 批量推断 / 回测写 `model_score` | `nn.TransformerEncoder` 双头多标签分类（99 维特征：基础 50 + 前段频率 33 + 后段频率 16），BCEWithLogitsLoss | 有（Vue3 后台，桌面向） | 未见 README 明示（未验证） |
| [wangdaodao/DoubleColorBall](https://github.com/wangdaodao/DoubleColorBall) | 9 / 2026-12-03 | GitHub Actions + JSON + GitHub Pages | 公开开奖源，开奖日（二/四/日）自动跑 + 次日补跑 | 仅存数据，字段含 `sum`（红球和值）便于直接算指标 | 无（纯数据仓库） | Pages 静态浏览 | 未标注 |
| [88899/gitmen-lottery](https://github.com/88899/gitmen-lottery) | 12 / 2026-01-29 | Python（FastAPI Web 服务）+ **Cloudflare Workers** 双版本 | 500.com 增量爬取 | 基础统计（README 未展开） | 频率 / 随机 / 均衡 / 冷热号 多策略，Telegram 推送 | Worker 提供 `/latest/ssq`、`/predict/dlt` 等 API | 未检测到（inspect.software 判定无 license） |
| [uriekang1211-bot/dsh-ssq-plugin](https://github.com/uriekang1211-bot/dsh-ssq-plugin) | 2 / 2026-08-21 | 单文件 HTML/JS（内嵌 JSON 快照）+ 独立移动版 + PWA（manifest+sw） | 官方 `findDrawNotice` → GitHub 镜像 → jsDelivr CDN 三源容错，内置最近 1000 期 | 「百期趋势」可视化图表 | 频率 + 近期衰减 + 遗漏回补 + EWMA 加权 → softmax，6 种预设权重 | 有，且**单列 `dist/index-mobile.html`**（底部导航、大触控、去掉导入导出） | MIT |
| [Lucasyao1985/lottery-skills](https://github.com/Lucasyao1985/lottery-skills) | 7 / 2026-08-09 | Python CLI（Claude/Agent skill 形态） | 500.com（作者注明 cwl.gov.cn 已被 WAF 拦 403） | 多窗口 10/20/30/50 期并行、6 个位置分位统计、蓝球独立模块、分歧号（短冷长热） | 评分式推荐 + 结构分 + **开奖后自动复盘**上期预测 | 无（文本/JSON 报告） | 未验证 |

**要点**
1. **最贴近本站形态的两个样本**：sinyu1012（静态前端 + Actions 数据/预测流水线 + 托管平台自动部署 + 明确免责声明）与 dsh-ssq-plugin（单文件 + 移动版 + PWA + 三源容错 + 内置快照）。**Sources:** [sinyu1012 README](https://github.com/sinyu1012/Double-Color-Ball-AI#-%E5%85%8D%E8%B4%A3%E5%A3%B0%E6%98%8E#1)、[dsh-ssq-plugin 说明](https://awesome-dsh-plugin.com/zh/p/uriekang1211-bot/dsh-ssq-plugin/)。**Support:** 直接证据。**Confidence:** high。
2. **数据模型范式**：wangdaodao 用 `data/<年份>.json` + `data/index.json`（年度汇总/总期数）+ `data/latest.json`（最新一期），单期字段 `code, date, week, red[6], blue, sum`，并保留 `updatedAt/count/latestIssue` 元信息；dsh 用「增量拉 200 期 → 按期号去重合并 → 截 1000 期 → 缺口则回退全量」。**Sources:** [DoubleColorBall](https://github.com/wangdaodao/DoubleColorBall#1)、[dsh-ssq-plugin](https://dsh.lewz.cn/uriekang1211-bot-dsh-ssq-plugin#1)。**Support:** 直接证据。**Confidence:** high。
3. **Cloudflare 部署已有先例**：gitmen-lottery 提供 `cloudflare-worker/` + `wrangler deploy` + `scripts/init.sh` 初始化数据的 Worker 版，暴露 `/latest/:code`、`/predict/:code` REST 端点。**Sources:** [gitmen-lottery](https://github.com/88899/gitmen-lottery#1)。**Support:** 直接证据（仅文档层面，未跑通）。**Confidence:** high。
4. **官方接口可用但需注意细节**：`https://www.cwl.gov.cn/cwl_admin/front/cwlkj/search/kjxx/findDrawNotice?name=ssq&issueCount=200` 可批量取数，但服务端校验 `Referer`，不带则返回空；500.com `datachart.500.com/ssq/history/newinc/history.php` 返回 **GBK/gb2312** 编码、需伪装 UA。**Sources:** [官方接口实测记录](https://blog.csdn.net/weixin_43578105/article/details/83624664)、[500.com 抓取](https://juejin.cn/post/7598181989968216091)。**Support:** 直接证据（第三方实测博客，非官方文档）。**Confidence:** medium。
5. **「预测」在各类项目里都是同一套统计加权**：频率 / 冷热 / 遗漏回补 / 近期衰减（EWMA、softmax），差异只在权重预设；深度学习分支（LSTM、Transformer）在工程复杂度上远超收益。**Sources:** [dsh-ssq-plugin](https://github.com/uriekang1211-bot/dsh-ssq-plugin#1)、[open-lottery-ai](https://github.com/ai-zxl/open-lottery-ai#2)。**Support:** 直接证据 + 研究者归纳。**Confidence:** high。

## 二、统计维度与图表形态（角度 2）

6. **主流走势图的维度清单已高度标准化**：基本走势、红球分布、红球振幅、蓝球分布、和值、质合、尾数、大小、012 路、AC 值、波色，以及按周二/四/日分列的「星期走势」；分区口径含 3/4/7/11 分区与蓝球 2 分区；标记重号、连号、边号（与上期差 1）、斜连。**Sources:** [百度百科·双色球走势图](https://baike.baidu.com/item/%E5%8F%8C%E8%89%B2%E7%90%83%E8%B5%B0%E5%8A%BF%E5%9B%BE/2529238)。**Support:** 直接证据（百科汇编，口径与多家彩票站一致）。**Confidence:** medium-high。
7. **指标定义可直接照抄**：和值、尾和、上期遗漏、平均遗漏、最大遗漏、「欲出机率 = 本期遗漏 ÷ 平均遗漏」；AC 值（算术复杂性）= 号码两两正差值去重个数 D(t) − (r−1)，双色球 r=6，取值 0–10。**Sources:** [百度百科·走势图](https://baike.baidu.com/item/%E5%8F%8C%E8%89%B2%E7%90%83%E8%B5%B0%E5%8A%BF%E5%9B%BE/2529238)、[AC 值计算示例（新浪）](http://sports.sina.com.cn/s/2007-04-11/02371145350s.shtml)、[百度百科·AC 值](https://baike.baidu.com/item/ac%E5%80%BC/4146320)。**Support:** 直接证据（三源一致）。**Confidence:** high。
8. **图表选型**：中文项目里 **ECharts 是事实标准**（open-lottery-ai 的 Vue3 前台直接写明 ECharts）；商业侧另有「遗漏 K 线」形态（把遗漏值按蜡烛图呈现）。走势图主体不是常规图表，而是**「期号为行 × 号码为列」的网格表格 + 遗漏数字回填 + 连线**，折线/柱状只服务于和值、跨度、频率、冷热等聚合指标。**Sources:** [open-lottery-ai](https://github.com/ai-zxl/open-lottery-ai#1)、[精彩数字 App（遗漏K线）](https://apps.apple.com/cn/app/id6473301785)、[走势图百科](https://baike.baidu.com/item/%E5%8F%8C%E8%89%B2%E7%90%83%E8%B5%B0%E5%8A%BF%E5%9B%BE/2529238)。**Support:** 直接证据（ECharts、K 线）+ 研究者推断（网格为主视图的判断）。**Confidence:** medium。
9. **移动端做法（来自样本，非通用规范）**：① 单独出移动构建（dsh：底部导航、放大触控目标、砍掉导入/导出）；② PWA 化（manifest + service worker，可离线）；③ 全站响应式（sinyu1012 自述「完全响应式」）；④ 期数范围选择器（30/50/100/300/全周期）而非一次渲染全量；⑤ 号码网格横向滚动 + 首列冻结、图例/标记开关。其中 ⑤ 属**研究者推断**（各项目 README 未逐条描述），实施前需自测。**Sources:** [dsh 移动版说明](https://dsh.lewz.cn/uriekang1211-bot-dsh-ssq-plugin#1)、[sinyu1012](https://github.com/sinyu1012/Double-Color-Ball-AI#1)。**Support:** 混合（①–④ 直接证据，⑤ 推断）。**Confidence:** medium。
10. **三区比口径需自行声明**：常见为 1–11 / 12–22 / 23–33（每区 11 个号），但百科同时存在 3/4/7/11 分区口径，产品上必须写清采用哪种，否则用户对照其它站点会觉得"数据不对"。**Sources:** [走势图百科](https://baike.baidu.com/item/%E5%8F%8C%E8%89%B2%E7%90%83%E8%B5%B0%E5%8A%BF%E5%9B%BE/2529238)。**Support:** 直接证据（多口径并存）+ 研究者建议。**Confidence:** medium。

## 三、预测逻辑的「诚实设计」（角度 3）

11. **官方口径（最权威、可直接引用）**：中国福彩「理性购彩五知晓」第二条——「**中奖号码没有规律可循。彩票的中奖号码随机产生，无法预测。所谓的"预测软件""缩水软件"没有科学依据**」；同文给出双色球一等奖概率 ≈ 1/1772 万。**Sources:** [中国福彩网 2024-01-03](https://www.cwl.gov.cn/html5/c/2024/01/03/564373.shtml)、[中国福彩网 2022-09-28](https://www.cwl.gov.cn/c/2022/09/28/516417.shtml)。**Support:** 直接证据（source_check 命中三处 cwl.gov.cn 原文并人工核对引文）。**Confidence:** high。
12. **针对「AI 预测」的官方打假**：中国福彩 2025-03-23 发文「所谓 AI 预测彩票号码，100% 是骗局」，理由是「每次开奖都是独立随机事件，往期数据与未来结果之间没有关系」；中国体彩同期声明「用 AI 选号和机选本质一样」。**Sources:** [光明网转载](https://m.gmw.cn/2025-03/24/content_1303998929.htm)、[海南福彩](https://m.hainancp.com/news/1988/)、[中国体彩声明报道](https://m.gmw.cn/2025-02/12/content_1303969058.htm)。**Support:** 直接证据。**Confidence:** high。
13. **科普与学术佐证**：科普中国·科学辟谣（于乃功审核）「彩票摇号开奖是独立的随机事件，根本没有规律可循」；ICCSA 2026 论文用罗马尼亚 6/49（30 年、2510 期）对比 **频率基线 / 马尔可夫 / MLP / 随机森林** 四模型，严格防泄漏切分，结论「命中率几乎相同，与随机猜测无统计学差异」。**Sources:** [科普中国辟谣](https://piyao.kepuchina.cn/rumor/rumordetail?id=VgoR)、[Springer 论文摘要](https://rd.springer.com/chapter/10.1007/978-3-032-30518-3_23)。**Support:** 直接证据。**Confidence:** high。
14. **中文站点免责声明的常见写法（可组合复用）**：项目级——「本网站展示的 AI 预测数据**仅供参考和研究使用，不构成任何购彩建议**。彩票开奖结果具有随机性，任何预测都无法保证中奖。请理性购彩，量力而行。」（sinyu1012）；「本系统**仅供娱乐和研究，不构成任何投注建议**。彩票有风险，投注需谨慎。」（Fuckssq-Web）；官方口号可原样引用：「多人少买、寓募于乐、量力而行、理性购彩」。**Sources:** [sinyu1012 免责声明](https://github.com/sinyu1012/Double-Color-Ball-AI#-%E5%85%8D%E8%B4%A3%E5%A3%B0%E6%98%8E#1)、[RusianHu/Fuckssq-Web](https://github.com/RusianHu/Fuckssq-Web#1)、[中国福彩网](https://www.cwl.gov.cn/html5/c/2024/01/03/564373.shtml)。**Support:** 直接证据。**Confidence:** high。
15. **不止"免责"，还要"防诈骗"语境**：民政部《中国社会报》2025-04 报道将「AI 预测彩票号码」直接定性为诈骗手法（有人被骗 9 万元）；站点若出现"预测"字样，建议同屏给出「无人可预测开奖号码」的说明，避免被理解为付费荐号。**Sources:** [民政部转载](https://www.mca.gov.cn/n2623/n2684/n2703/c1662004999980004424/content.html)。**Support:** 直接证据。**Confidence:** high。

## 四、反例警示：哪些"预测算法"是伪科学 / 过拟合（角度 4）

16. **LSTM/Transformer 直接预测号码**：把开奖序列当可学习序列，本质是在最大熵数据上拟合噪声；上述论文显示 MLP/RF 与随机无差异，LSTM 类项目（KittenCN ★277、open-lottery-ai）也从不公布"相对随机基线的 uplift"。**Sources:** [Springer 论文](https://rd.springer.com/chapter/10.1007/978-3-032-30518-3_23)、[KittenCN](https://github.com/KittenCN/predict_Lottery_ticket#1)。**Support:** 直接证据（论文）+ 研究者推断（对项目缺回测的观察）。**Confidence:** high。
17. **频率加权选号 / 冷号"必补"**：分别是「热手谬误」与「赌徒谬误」。官方明确否证"追冷号/热号提高中奖率"；任何"出现越多越该选"的权重都在奖励过去、而非预测未来。**Sources:** [中国福彩网五知晓](https://www.cwl.gov.cn/html5/c/2024/01/03/564373.shtml)、[东莞福彩·购彩误区](http://www.dgflcp.com/dgflcp/zxdt/202603/7378360674184ab2972af1e850db76cc.shtml)。**Support:** 直接证据。**Confidence:** high。
18. **"缩水/过滤提高命中率"与 AC 值门槛论**：官方称缩水软件无科学依据；而"AC 值落在 5–9 区间命中率更高"属于把**组合分布性质**误读为**单注概率优势**（AC 值只改变"这注号码在全部组合中的稀有度"，不改变该注中奖概率）——**研究者推理**。官方未逐条反驳 AC 值，但其结论与本推理一致。**Sources:** [中国福彩网](https://www.cwl.gov.cn/html5/c/2024/01/03/564373.shtml)、[AC 值门槛说法（江西福彩转载）](http://mp.weixin.qq.com/s?__biz=MzA5OTgwMDI3NQ==&mid=401836247&idx=1&sn=79ec975df4a0da469fe9b027160e37b9&scene=6#rd)。**Support:** 直接证据（双方原文）+ 研究者推理（机理）。**Confidence:** medium。
19. **回测造出的假优势**：只看 best-of-N、只统计末等奖命中、训练/测试不隔离、用当期结果反推当期特征，都能造出"命中率 60%+"。可信做法：固定预测归档 → 开奖后回填 → 与**理论期望**比较（如红球 6 球命中个数的期望）。**Sources:** [Springer 论文](https://rd.springer.com/chapter/10.1007/978-3-032-30518-3_23)、[lottery-ai-simulator（回填机制）](https://github.com/zxz0119/lottery-ai-simulator)。**Support:** 直接证据（论文强调 leakage-free）+ 研究者建议。**Confidence:** medium-high。
20. **玄学 / 多模型堆叠**：把易经、八字、紫微、量子计算与深度学习混装（如 ma-pony/ssq-predictor、以及"20+ 种预测系统"类仓库）是叙事包装；同等权重下输出与随机不可区分，但会显著抬高用户对"准"的预期。**Sources:** [ma-pony/ssq-predictor](https://github.com/ma-pony/ssq-predictor#1)。**Support:** 直接证据（README 自述）+ 研究者判断。**Confidence:** high。
21. **合规红线**：不得出现"保证中奖/包中"、不得提供代购或投注入口——体彩中心声明未授权任何单位通过互联网销售彩票，相关投注损失不承担责任；福彩亦禁止向未成年人销售。**Sources:** [体彩中心声明（镜像）](https://api.js-lottery.com/wfzq/jc/sszx/cms/post-26174.html)、[中国福彩网](https://www.cwl.gov.cn/html5/c/2024/01/03/564373.shtml)。**Support:** 直接证据（原文为 2010 年声明，仍被引用；上线前建议核对现行法规）。**Confidence:** medium。

## 可借鉴清单

**数据模型**
- `draw = {issue, date, week, red:[6], blue, sum}`；分年文件 + `index.json`（年份/期数/末期）+ `latest.json`（最新一期），见 [DoubleColorBall](https://github.com/wangdaodao/DoubleColorBall#1)。
- 元信息必带 `source`、`isReal`、`lastUpdated`、`totalRecords`、`dateRange`（参考 [lottery_data.json 结构](https://github.com/wjt0321/lottery-predictor#2)）——这是"数据是否最新"的可信凭据。
- 更新策略：增量拉最近 N 期 → 按期号去重合并 → 缺口检测则全量重建；内置离线快照兜底（[dsh-ssq-plugin](https://dsh.lewz.cn/uriekang1211-bot-dsh-ssq-plugin#1)）。
- 预测归档表 `forecast{target_issue, model_id, numbers[], created_at, hit_level, checked_at}`，开奖后自动回填（[open-lottery-ai `*_forecast` / `model_score`](https://github.com/ai-zxl/open-lottery-ai#2)、[lottery-ai-simulator](https://github.com/zxz0119/lottery-ai-simulator)）。
- 抓取时点：开奖日（二/四/日）21:15 后 10–30 分钟，并设次日补跑（[DoubleColorBall](https://github.com/wangdaodao/DoubleColorBall#1)）。

**统计维度**
- 频率 / 冷热（按窗口）/ 当前遗漏 / 平均遗漏 / 最大遗漏 / 欲出机率。
- 和值、跨度（最大−最小）、AC 值、奇偶比、大小比（1–16 / 17–33）、质合比、012 路、尾数和、连号/重号/邻号、三区比（注明口径）。
- 位置（分位）统计：6 个红球位各自独立统计；多窗口 10/20/30/50 期并行并给出"分歧号"（[lottery-skills](https://raw.githubusercontent.com/Lucasyao1985/lottery-skills/main/ssq/SKILL.md#1)）。

**图表**
- 主视图＝号码网格（行=期号倒序、列=01–33 / 01–16、遗漏数字回填、可选连线与连号高亮）；聚合指标用 ECharts：折线（和值/跨度 + 均值带）、柱状（频率）、热力（号码×期数）、堆叠条/环形（奇偶比、大小比、三区比）。
- 移动端：期数选择器（30/50/100/全）替代全量渲染；横向滚动 + 首列冻结；图例/标记开关；可选 PWA（manifest + sw）与底部 tab（[dsh 移动版](https://dsh.lewz.cn/uriekang1211-bot-dsh-ssq-plugin#1)）。

**预测**
- 定位为「随机 / 加权娱乐选号 + 结构约束过滤（和值区间、奇偶比、AC 区间、避免全连号）」，并同屏显示「理论概率与随机基线」。
- 强制"预测 → 归档 → 开奖回填 → 长期命中率 vs 理论期望"闭环；把"四基线复现（频率/马尔可夫/MLP/RF）"做成教学页，直接引用论文结论（[Springer](https://rd.springer.com/chapter/10.1007/978-3-032-30518-3_23)）。
- 用 Cloudflare Cron Triggers（`scheduled()` handler）跑定时抓取/生成，静态站读 KV/D1 或 JSON（[Cloudflare 文档](https://developers.cloudflare.com/workers/configuration/cron-triggers/)）。

**免责声明**
- 三层布点：首屏固定提示条 + 「关于/免责」页 + 每张预测卡脚注；措辞复用「仅供参考和研究使用，不构成任何购彩建议…请理性购彩，量力而行」。
- 必含要素：数据来源与更新时间、以官方公告为准、无人可预测开奖结果、不提供代购/投注、未成年人禁止购彩、反诈提示（引用 [中国福彩](https://www.cwl.gov.cn/html5/c/2024/01/03/564373.shtml) 与 [民政部](https://www.mca.gov.cn/n2623/n2684/n2703/c1662004999980004424/content.html) 原文更有说服力）。

## 应避免的坑

- **别把「预测」写成卖点**：官方已把"AI 预测彩票"定性为骗局/诈骗话术，营销化表述会同时招致舆论与合规风险（[中国福彩](https://m.gmw.cn/2025-03/24/content_1303998929.htm)）。
- **别展示"命中率 60%"这类无基线数字**：没有与随机期望对比的命中率毫无意义，且极易被截图当虚假宣传。
- **别让 LSTM/Transformer 成为主路径**：算力/依赖成本高、结果不可验证；若要保留，标注为"方法演示"并同步展示其与随机无差异。
- **别把 AC 值、和值区间当作"提高中奖率"的工具**：只能作为组合结构描述/选号偏好，不能宣称概率优势。
- **别高频抓取商业站点**：500.com 有编码与 UA 限制，`cwl.gov.cn` 需 `Referer`；应本地缓存 + 每日 1–2 次 + 失败回退快照。
- **别在 Cloudflare 请求路径里同步抓外部站点**：用 Cron/Queue 预取写入 KV/D1，页面只读缓存，否则冷启动 + 上游超时会直接拖垮 TTFB。
- **移动端别直接塞 33 列大表**：不设期数上限、字号 <12px、嵌套横向滚动会与页面手势冲突。
- **别只写"仅供娱乐"四个字**：缺"不构成投注建议 / 数据以官方为准 / 更新时间"的免责在中文语境下等于没有。

## 矛盾与未验证

- **许可证矛盾**：KittenCN/predict_Lottery_ticket 的 README 写 MIT，而 ecosyste.ms 识别为 `gpl-3.0`（其 LICENSE 文件 2023-03 创建）。二次使用前须直接读 `LICENSE`。
- **数据源可用性说法冲突**：lottery-skills 作者称 `cwl.gov.cn` 被 WAF 拦 403 不可用；dsh-ssq-plugin 却把官方接口作为首选源，并称浏览器可直连。差异可能在请求头（`Referer`）与运行环境，需实测。
- **star 数口径**：ecosyste.ms 对 KittenCN 的同步停在 2024-05（记 116★），ungh.cc 现读 277★；relatedrepos 另出现「AI彩票号码预测 ☆1,106」条目但抓取时丢失仓库名，**无法确认对应仓库**，未采用。
- **未验证**：sinyu1012、wangdaodao、gitmen-lottery、lottery-skills 的许可证（未见 LICENSE 或未读取）；各项目"在线演示"是否仍可访问未逐一验证。
- **source_check 局限**：对中国福彩"无法预测"一说的校验返回 `status: unclear (0.30)`，原因是自动语义判定不可用；已人工核对三处 cwl.gov.cn 原文，引文一致。

## Sources

- **Kept**：[中国福彩网·理性购彩五知晓](https://www.cwl.gov.cn/html5/c/2024/01/03/564373.shtml)（官方否定可预测性，最权威）；[Springer/ICCSA 2026 论文](https://rd.springer.com/chapter/10.1007/978-3-032-30518-3_23)（四模型≈随机，唯一严谨学术对照）；[科普中国辟谣](https://piyao.kepuchina.cn/rumor/rumordetail?id=VgoR)（专家署名科普）；[民政部/中国社会报](https://www.mca.gov.cn/n2623/n2684/n2703/c1662004999980004424/content.html)（诈骗定性）；[sinyu1012](https://github.com/sinyu1012/Double-Color-Ball-AI)（最贴近本站形态 + 免责范本）；[wangdaodao/DoubleColorBall](https://github.com/wangdaodao/DoubleColorBall)（数据模型范本）；[dsh-ssq-plugin](https://github.com/uriekang1211-bot/dsh-ssq-plugin)（移动端/PWA/多源容错）；[open-lottery-ai](https://github.com/ai-zxl/open-lottery-ai)（ECharts + 回测评分工程化）；[Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)（定时更新官方文档）；[走势图百科](https://baike.baidu.com/item/%E5%8F%8C%E8%89%B2%E7%90%83%E8%B5%B0%E5%8A%BF%E5%9B%BE/2529238)（指标口径汇编）。
- **Rejected/deprioritized**：[Liang-yc/ssq](https://github.com/Liang-yc/ssq)（★293 但 2021 后停更）；[BEWINDOWEB/lotterygrabber](https://github.com/BEWINDOWEB/lotterygrabber)（★51，2023 停更，仅爬虫）；[ma-pony/ssq-predictor](https://github.com/ma-pony/ssq-predictor)（易经/八字玄学，仅作反例引用）；AI-Lottery-Predictor 类"3D 可视化 + 量子算法"仓库（营销话术重、星数低、无法验证）；CSDN/头条"AI 预测中奖"营销文（SEO 内容农场）。

## Next steps

1. 实测官方 `findDrawNotice`（带/不带 `Referer`、`issueCount=200/1000`）与 500.com 解析，确定 Cloudflare Worker 内可行的抓取路径与频率。
2. 直接读取候选仓库的 `LICENSE` 文件，确认可复用范围（尤其 KittenCN、sinyu1012）。
3. 用 2510 期量级的真实数据复现"频率/马尔可夫/MLP/RF 四基线 vs 随机期望"，产出可放进站点的对照图（最有力的"诚实设计"素材）。

```acceptance-report
{
  "criteriaSatisfied": [
    {
      "id": "criterion-1",
      "status": "satisfied",
      "evidence": "交付 docs/research/20-reference-projects.md（约 110 行 Markdown）：8 个仓库的完整字段表（URL/★/push/技术栈/数据源/图表/预测/UI/许可）、角度 2/3/4 的分组发现（21 条，逐条标注 Support 与 Confidence）、可借鉴清单（数据模型/统计维度/图表/预测/免责声明）、应避免的坑、矛盾与未验证、来源取舍、下一步。"
    }
  ],
  "changedFiles": [
    "docs/research/20-reference-projects.md"
  ],
  "testsAddedOrUpdated": [],
  "commandsRun": [
    {
      "command": "web_search (14 queries, multi-angle, includeContent=true)",
      "result": "passed",
      "summary": "覆盖 GitHub 项目发现、走势图指标、AC 值定义、官方声明、学术论文、Cloudflare 部署与免责写法"
    },
    {
      "command": "fetch_content (ungh.cc / ecosyste.ms / relatedrepos / springer / cloudflare docs / apps.apple.com)",
      "result": "passed",
      "summary": "取得 11 个仓库实时 star 与 pushedAt、论文原始摘要、Cron Triggers 原文"
    },
    {
      "command": "source_check on 官方\"无法预测\"表述",
      "result": "passed",
      "summary": "命中 3 处 cwl.gov.cn 原文；自动语义判定不可用（status unclear, 0.30），已人工核对引文"
    }
  ],
  "validationOutput": [
    "source_check 返回 3 条 cwl.gov.cn 段落含\"彩票的中奖号码随机产生，无法预测。所谓的'预测软件''缩水软件'没有科学依据\"，与文档引用一致",
    "Springer 摘要原文：\"All models show almost identical hit rates, without any statistically significant difference compared to chance.\"",
    "ungh.cc 实时元数据：sinyu1012 173★/2026-11-07；KittenCN 277★/2025-10-11；Liang-yc/ssq 293★/2021-06-01；zxz0119 85★/2026-10-02；ai-zxl 11★/2026-10-23；wangdaodao 9★/2026-12-03；88899 12★/2026-01-29；dsh-ssq-plugin 2★/2026-08-21；lottery-skills 7★/2026-08-09；Fuckssq-Web 9★/2026-01-09"
  ],
  "residualRisks": [
    "github.com/api.github.com/raw.githubusercontent.com 在本机被解析到 127.0.0.1，无法读取仓库页面与 LICENSE 原文；star/push 依赖 ungh.cc、ecosyste.ms、inspect.software 等镜像，可能与真实值有偏差",
    "KittenCN 许可证存在 MIT（README）与 GPL-3.0（ecosyste.ms 识别）冲突，未取得一手 LICENSE 文本",
    "sinyu1012 / wangdaodao / gitmen-lottery / lottery-skills 的许可证与在线演示可用性未验证",
    "移动端交互细节（横向滚动、首列冻结等）为研究者推断，非任何单一来源的直接陈述",
    "采集日期由最新 pushedAt(2026-12-03) 反推，未能从独立时间源确认当天日期"
  ],
  "noStagedFiles": true,
  "diffSummary": "新增调研文档 docs/research/20-reference-projects.md；未修改任何代码文件",
  "reviewFindings": [
    "no blockers：所有仓库与说法均附 URL；易变事实标注采集时间与量级；推断处显式标注为研究者推断"
  ],
  "manualNotes": "按任务要求只写输出文件、未改仓库代码。重点结论：(1) 双色球生态整体星数低（多为个位至三百），sinyu1012（静态站 + Actions + 免责范本）与 dsh-ssq-plugin（单文件 + 移动版 + PWA + 三源容错）最贴近目标形态；(2) 数据模型抄 wangdaodao/DoubleColorBall（分年 JSON + index/latest + 次日补跑）；(3) Cloudflare 侧用 Cron Triggers 预取 + 静态读缓存，gitmen-lottery 有 Worker 版先例；(4) 预测应做成\"归档 + 回填 + 对比随机期望\"的娱乐生成器，中国福彩/体彩/科普中国与 ICCSA 2026 论文可直接引用。"
}
```
