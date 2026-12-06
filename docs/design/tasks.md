# 任务卡片（本批次）

规则：卡片完成并验证通过后立即删除，并修复其它卡片中指向它的依赖引用。编号只在本批次有效。

并行约束：`改动范围` 无交集且依赖全部完成才可并行；`src/styles/` 共享样式层只由 T11 改，其余卡片把样式放在各自视图目录内。

## T11 移动端与可访问性收口

- **目标**：五视图在 375/768 px、深色模式、键盘操作下通过手测清单。
- **改动范围**：`src/styles/**`（共享层）、各视图的语义属性。不新增功能。
- **依赖**：无
- **验收**：
  1. `docs/design/test.md` 手测清单 10 项全部通过，逐项记录结果。
  2. 正文对比度 ≥ 4.5:1，交互元素焦点环可见。
  3. `prefers-color-scheme` 切换后图表重绘且无首屏闪烁。
- **回滚**：`git revert <sha>`
- **参考**：`docs/design/test.md`、`docs/design/20-frontend.md` 全局框架

## T12 部署与更新链路

- **目标**：push 到 `main` 自动发布到 GitHub Pages；本地数据更新链路可跑通。
- **改动范围**：`.github/workflows/**`（`release.yml` 除外）、`README.md`。不改 `src/`。
- **依赖**：无
- **验收**：
  1. 仓库公开且 Pages 已启用；一次 push 后站点 URL 可访问五个路由。
  2. `deploy.yml` 注入 `BASE_PATH=/<repo>/`，构建产物与本地一致。
  3. 手动触发 `fetch-data` 一次并记录结果：成功则保留（不启用 schedule），失败则写明原因并不启用。
- **回滚**：`git revert <sha>`；Pages 部署可在仓库设置中回退到上一版本
- **参考**：`docs/design/build.md`
