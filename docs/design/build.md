# 运行、构建与部署

## 环境

| 项 | 要求 |
| :--- | :--- |
| Node.js | 24.x（当前开发环境 24.14.0） |
| 包管理 | pnpm（当前 12.4.2） |
| 系统 | 任意；数据抓取脚本需能直连中彩网（中国大陆网络或可绕行环境） |

## 本地命令

| 命令 | 作用 |
| :--- | :--- |
| `pnpm install` | 安装依赖 |
| `pnpm dev` | 本地开发服务器 |
| `pnpm build` | 产出静态站点到 `dist/` |
| `pnpm preview` | 预览构建产物 |
| `pnpm test` | 单元测试（指标、预测算法、卦象数据、动画计划） |
| `pnpm data:update` | 增量抓取（第 1 页，最近 20 期）并校验合并 |
| `pnpm data:rebuild` | 全量回填 177 页并校验合并 |

## 构建期变量

| 变量 | 作用 | 缺省 |
| :--- | :--- | :--- |
| `BASE_PATH` | 资源与内链前缀。GitHub Pages 项目站点为 `/<repo>/`，Cloudflare Pages 为 `/` | `/` |
| `SITE_URL` | 生成绝对 URL（sitemap、分享卡）用的站点根 | 空 |

要求：任何页面与资源引用都必须走该前缀；构建后不得出现硬编码的根路径或第三方 CDN 域名。

## 部署路线

### 当前：GitHub Pages

已启用，线上地址：<https://whispering233.github.io/double-color-ball-lottery/>。

| 项 | 约定 |
| :--- | :--- |
| 仓库可见性 | **必须公开**（GitHub Pages 免费版不支持私有仓库） |
| 产物 | `dist/` 通过 `actions/upload-pages-artifact` + `actions/deploy-pages` 发布 |
| `BASE_PATH` | `/${{ github.event.repository.name }}/` |
| 触发 | push 到 `main` 即构建发布；数据更新提交同样触发 |
| 域名 | 先用 `*.github.io/<repo>/`；自定义域名留待后续 |

### 远期：Cloudflare Pages

迁移只需改四项：`BASE_PATH=/`、`SITE_URL`、构建命令指向 `pnpm build`、输出目录 `dist`。代码与产物不变，因为设计上已排除 Functions、`_headers`、`_redirects`。

### 数据更新的两种外壳

| 外壳 | 状态 | 说明 |
| :--- | :--- | :--- |
| 本地脚本 | **主链路** | `pnpm data:update` → 校验 → 提交 `data/draws.json` → push 触发构建 |
| GitHub Actions `fetch-data` | 不可用（未启用 schedule） | 2026-12-19 手动 `workflow_dispatch` 验证失败：Actions runner 请求 `m.zhcw.com` 报 `fetch failed`（客户端 2 次重试后中止）；未启用 `schedule`，本地脚本为唯一数据更新链路 |

Actions 启用条件：手动 `workflow_dispatch` 运行成功且 diff 正常后，才允许开启 `schedule`。本次手动验证因境外 runner 无法访问中彩网而失败（见上表），未启用 `schedule`，本地脚本为唯一数据更新链路。

`fetch-data` 工作流契约（验证通过后才启用 `schedule`）：

| 项 | 约定 |
| :--- | :--- |
| 权限 | 仅 `contents: write`；不上传制品、不建 Release |
| 提交身份 | `github-actions[bot]`，提交信息固定为 `data: 更新开奖数据至 <lastIssue>` |
| 幂等 | 数据无变化则不提交、不触发构建；有变化时只提交数据事实源文件 |
| 并发 | `concurrency: fetch-data`，同一时间只允许一个实例 |
| 分支 | 直推 `main`；若该分支启用了必须评审的保护规则，则改用 PR 模式并在文档同步 |
| 已知风险 | 公开仓库 60 天无活动会自动禁用 `schedule`，需手动重新启用；本地脚本作为长期兜底不变 |

## 版本发布

1. 在 `CHANGELOG.md` 的 `## [Unreleased]` 下累积条目，本节结构：`### Highlights`（面向用户的 2–5 条）、`### Added`、`### Changed`、`### Fixed`、`### Removed`。
2. 准备发版时，把 `Unreleased` 内容整理为 `## [vX.Y.Z] - YYYY-MM-DD` 段，`Unreleased` 清空。**该日期必须等于实际推送日**：工作流按整行匹配标题（含日期），跨日时先改日期再打 tag。
3. 提交后打 tag：`git tag vX.Y.Z && git push origin vX.Y.Z`。
4. `.github/workflows/release.yml` 校验 tag 形态与 CHANGELOG 段落存在性，然后用 `hermannm/release-from-changelog` 以该段落作为 GitHub Release 正文。
5. 版本号从 **v0.0.1** 起，严格 semver；tag 与 CHANGELOG 段落标题必须逐字一致。

失败语义：tag 形态不对或 CHANGELOG 缺段，工作流直接失败并给出可读错误，不生成空 Release。

## 回滚

| 场景 | 做法 |
| :--- | :--- |
| 代码问题 | `git revert <sha>` 后 push，自动重新部署 |
| 数据问题 | 单独 revert 数据提交（`data/draws.json` 在 git 中，diff 可读） |
| 发布错误 | 删除 tag 与 Release，修正 CHANGELOG 后重打（版本号不复用） |
