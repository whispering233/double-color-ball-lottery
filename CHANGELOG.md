# Changelog

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

## [v0.0.1] - 2026-12-06
### Highlights
- 完成双色球数据站与预测实验台的设计基线：数据源、更新链路、五个视图、预测与回测口径均已成文。
- 建立版本发布流程：推送 `v*` 标签即按 `CHANGELOG.md` 段落自动创建 GitHub Release。

### Added
- 调研三份：数据源可达性与覆盖范围、参考项目与预测诚实性、Cloudflare 更新链路与图表选型。
- 设计八份：总体设计、架构、数据管线、前端、预测器、构建部署、测试验收、候选清单。
- 数据模型两份：开奖记录字段与七条不变量、2003–2004 缺失语义；外部接口契约一份。
- 发布工作流：标签形态校验、`CHANGELOG.md` 缺段快速失败、检出凭据不落盘。
