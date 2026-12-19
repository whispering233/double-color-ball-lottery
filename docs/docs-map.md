# 设计文档地图

本文件只做索引，不放内容。文档描述设计，不复制实现，不耦合具体代码文件。

## 研究（调研结论，非设计）

| 文档 | 内容 |
| :--- | :--- |
| [research/10-data-sources.md](research/10-data-sources.md) | 双色球历史数据源可达性、覆盖范围、字段口径实测 |
| [research/20-reference-projects.md](research/20-reference-projects.md) | GitHub 参考项目、统计维度、预测诚实性、反例 |
| [research/30-cf-stack-and-charts.md](research/30-cf-stack-and-charts.md) | Cloudflare 更新链路额度、图表库对比、大陆访问事实 |

## 设计

| 文档 | 内容 |
| :--- | :--- |
| [design/00-master-design.md](design/00-master-design.md) | 产品定位、视图与导航、范围与非目标、总体验收 |
| [design/architecture.md](design/architecture.md) | 技术栈、模块职责、数据流、平台无关约束、体积预算 |
| [design/10-data-pipeline.md](design/10-data-pipeline.md) | 抓取、归一化、合并、校验、产物与失败策略 |
| [design/20-frontend.md](design/20-frontend.md) | 预测入口与其余视图、顶部导航菜单、预测动画、指标口径、移动端与可访问性 |
| [design/30-predictor.md](design/30-predictor.md) | 五注预测规则（4 注时段频率 + 1 注周易卦数）、卦名映射与随机性 |
| [design/build.md](design/build.md) | 本地开发、构建、部署（GitHub Pages 先行，Cloudflare 远期） |
| [design/test.md](design/test.md) | 指标/预测/卦象/动画计划单测、数据校验、性能预算、页面手测清单 |
| [design/backlog.md](design/backlog.md) | 候选开发项（不进当前排期） |
| [design/tasks.md](design/tasks.md) | 当前批次任务卡片 |

## UI

| 文档 | 内容 |
| :--- | :--- |
| [ui/DESIGN.md](ui/DESIGN.md) | 赛博中华风视觉规范：颜色、字体、间距、组件、动效与可访问性 |
| [ui/prototype/README.md](ui/prototype/README.md) | 低保真线框、预测动画分镜与状态机说明 |

## 数据模型

| 文档 | 内容 |
| :--- | :--- |
| [db/00-db-index.md](db/00-db-index.md) | 事实源声明、数据文件清单、全局字段约定 |
| [db/10-db-draws.md](db/10-db-draws.md) | 开奖记录模型、不变量、缺失语义 |

## 接口

| 文档 | 内容 |
| :--- | :--- |
| [api/00-api-index.md](api/00-api-index.md) | 本项目无自有服务端 API；外部数据接口契约 |

## 缺省说明

- `docs/design/config.md` 暂不建立：本项目无运行时配置，构建期变量记录在 `design/build.md`。
