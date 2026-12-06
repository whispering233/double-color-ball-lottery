# 接口索引

本项目**无自有服务端 API**：站点为纯静态产物，运行时不发起任何跨域数据请求。

本目录只记录**被消费的外部接口契约**，供抓取脚本实现与排障对照。

| 编号 | 接口 | 用途 | 鉴权 | 备注 |
| :--- | :--- | :--- | :--- | :--- |
| EXT-1 | 中彩网开奖列表 `clienth5.do` | 全量历史主数据源 | 无 | 覆盖 2003001 起；`pageSize ≤ 21` |
| EXT-2 | 中国福彩官方 `findDrawNotice` | 2013+ 抽样校验、中奖地区与公告链接补充 | 无（普通 UA 即可） | 无 2013 年以前数据 |

## EXT-1 中彩网开奖列表

| 项 | 契约 |
| :--- | :--- |
| 方法/地址 | `GET https://m.zhcw.com/clienth5.do` |
| 必需参数 | `lottery=FC_SSQ`、`transactionType=300301`、`src`（站点固定串）、`pageNo`、`pageSize` |
| 分页 | `offset = (pageNo - 1) × pageSize`；`totalPage` 由请求的 `pageSize` 计算 |
| 硬限制 | `pageSize > 21` 时服务端只返回前 21 行，会产生**静默缺口**；因此固定使用 20 |
| 全量规模 | `pageSize=20` → `totalPage=177`，末页 17 行，合计 3537 期 |
| 协议 | HTTPS 可用；`HEAD` 返回空体，只能使用 `GET` |
| 防护 | 响应头 `Server: uewaf/4.0.4`（WAF 产品）；当前未触发，但需限速与重试上限 |
| 响应字段 | `dataList[].kjIssue` 期号、`kjdate` 日期、`kjznum` 6 红（空格分隔）、`kjtnum` 蓝球、`mlist[].mname` 中文金额文本、`bonus[].zname/znum/money` 奖级、`awardEndDesc` 兑奖截止 |
| 已知缺陷 | 2003–2004 部分期次的 `mlist[奖池累计]` 与 `bonus` 全为 0（占位），需按 `db/10-db-draws.md` 的缺失语义处理 |

## EXT-2 中国福彩官方开奖查询

| 项 | 契约 |
| :--- | :--- |
| 方法/地址 | `GET https://www.cwl.gov.cn/cwl_admin/front/cwlkj/search/kjxx/findDrawNotice` |
| 必需参数 | `name=ssq`、`pageNo`、`pageSize` |
| 可选参数 | `issueStart`、`issueEnd`、`dayStart`、`dayEnd`、`issueCount`、`week`、`systemType` |
| 覆盖 | 仅 `2013001` 起（共 2098 期）；`2012` 及更早任何区间参数均返回 `total: 0` |
| 体积 | `pageSize=1000` 可用，单次可取 1000 期 |
| 响应字段 | `code` 期号、`date`、`red`、`blue`、`sales`、`poolmoney`、`prizegrades[]`、`addmoney*`、`content`（中奖地区）、`detailsLink` |
| 用途 | 抽样比对 2013+ 号码与金额；补充中奖地区与公告链接（不进入主数据模型） |

## 失败处理约定

- 单接口连续失败 2 次即停止本轮抓取并报错退出，不做指数退避式的无限重试。
- 抓取失败时**不得写入或截断** `data/draws.json`；保留上一份可用数据。
