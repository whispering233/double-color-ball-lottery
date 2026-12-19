# 任务卡片（本批次）

规则：卡片完成并验证通过后立即删除，并修复其它卡片中指向它的依赖引用。编号只在本批次有效。

并行约束：`改动范围` 无交集且依赖全部完成才可并行。`data/draws.json` 的变化不随本批次任务提交。

## T12 部署与更新链路

- **目标**：push 到 `main` 自动发布到 GitHub Pages；本地数据更新链路可跑通。
- **改动范围**：`.github/workflows/**`（`release.yml` 除外）。不改 `src/`。
- **依赖**：无
- **验收**：
  1. 仓库公开且 Pages 已启用；一次 push 后四个视图路由（`/`、`/history`、`/stats`、`/about`）与 `/predict` 跳转页可访问。
  2. `deploy.yml` 注入 `BASE_PATH=/<repo>/`，构建产物与本地一致。
  3. 手动触发 `fetch-data` 一次并记录结果：成功则保留（不启用 schedule），失败则写明原因并不启用。
- **回滚**：`git revert <sha>`；Pages 部署可在仓库设置中回退到上一版本
- **参考**：`docs/design/build.md`
