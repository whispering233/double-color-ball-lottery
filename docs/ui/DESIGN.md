# 赛博中华风 — 双色球预测站视觉规范

> 朱红与金压在霓虹青紫上：灯笼挂在赛博街道。

**Theme:** dark-only（全站仅深色，不跟随系统浅色）

赛博中华是两套语言的碰撞：朱红 `#d4553a` 与金黄 `#c9a227` 来自传统，霓虹蓝 `#00d4ff` 与霓虹紫 `#a020f0` 来自赛博，底是近黑 `#0a0a0a`。造型一律直角无圆角（仅球体与球槽作为物理对象保留圆形），霓虹发光不可省略，但必须与朱红金箔共存而不是取代。交互反馈带东方赛博特质：hover 时一道短促的扫描光带或云纹流光掠过，不用弹簧回弹、俏皮抖动或大幅缩放，控件过渡不超过 400 ms。

## Colors

| Name | Value | Token | Role |
| :--- | :--- | :--- | :--- |
| Vermilion | `#d4553a` | `--color-vermilion` | 主色：印章、主按钮、关键强调 |
| Gold | `#c9a227` | `--color-gold` | 第二主色：描边、金箔、分隔线、标签 |
| Near Black | `#0a0a0a` | `--color-near-black` | 页面底 |
| Text | `#f5f0e1` | `--color-text` | 正文与标题 |
| Muted Text | `rgba(245,240,225,0.62)` | `--color-text-muted` | 次要说明文本 |
| Neon Cyan | `#00d4ff` | `--color-neon-cyan` | 扫描光带、数据、链接、焦点环 |
| Neon Violet | `#a020f0` | `--color-neon-violet` | 层叠光晕与云纹流光（仅装饰） |
| Pale Violet | `#9f9aff` | `--color-pale-violet` | 高光与反光 |
| Ball Red | `#d4553a` | `--color-ball-red` | 红球球体（数字用近黑） |
| Ball Blue | `#00d4ff` | `--color-ball-blue` | 蓝球球体（数字用近黑） |
| Panel | `rgba(212,85,58,0.06)` | `--color-panel` | 格窗面板填充 |
| Gold Frame | `rgba(201,162,39,0.12)` | `--color-gold-frame` | 金框区块底 |
| Border | `rgba(201,162,39,0.45)` | `--color-border` | 1px 金线描边 |
| Border Strong | `rgba(201,162,39,0.7)` | `--color-border-strong` | 主按钮描边、激活态 |
| Divider | `rgba(201,162,39,0.15)` | `--color-divider` | 数据行分隔线 |

**对比度约定**（WCAG 2.1 相对亮度计算）：

- 近黑文字 on 朱红 ≈ 4.87:1，可用于按钮与红球数字；白色 on 朱红 ≈ 4.07:1，不用于正文。
- 金黄 on 近黑 ≈ 8.2:1；霓虹青 on 近黑 ≈ 11.2:1，用于数据与正文。
- 霓虹紫 on 近黑 ≈ 3.7:1，仅用于光晕、边框装饰、大字号，不用于正文。

## Typography

### 标题：衬线（系统回退，不加载网络字体）

- **Font stack:** `"Noto Serif SC", "Songti SC", SimSun, serif`
- **Weights:** 400, 600, 700
- **Sizes:** 16, 20, 26, 34, 46
- **Line height:** 1.2（display） / 1.35（headings） / 1.7（body）
- **Letter spacing:** 0.04em（display）

### 数据与标签：等宽

- **Font stack:** `ui-monospace, "JetBrains Mono", "Courier New", monospace`
- **Weights:** 400, 700
- **Sizes:** 11, 13, 15
- **Line height:** 1.4（display/headings） / 1.6（body）
- **Letter spacing:** 0.06em（数据）/ 0.2em（大写标签）

### Type Scale

| Role | Family | Weight | Size | Line Height | Letter Spacing | Token |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| display | Serif | 700 | 46px（移动端 34px） | 1.2 | 0.04em | `--text-display` |
| heading | Serif | 700 | 34px（移动端 26px） | 1.3 | — | `--text-heading` |
| subheading | Serif | 600 | 26px（移动端 20px） | 1.4 | — | `--text-subheading` |
| body-lg | Serif | 600 | 20px | 1.65 | — | `--text-body-lg` |
| body | Serif | 400–600 | 16px | 1.7 | — | `--text-body` |
| label | Mono | 400 | 13px | 1.4 | 0.2em | `--text-label` |
| data | Mono | 400/700 | 13–15px | 1.6 | 0.06em | `--text-data` |

## Spacing & Layout

- **Base unit:** 4px
- **Density:** comfortable
- **Spacing scale:** `--spacing-4` 4px、`--spacing-8` 8px、`--spacing-12` 12px、`--spacing-16` 16px、`--spacing-24` 24px、`--spacing-32` 32px、`--spacing-48` 48px、`--spacing-64` 64px
- **Border radius:** 卡片 / 按钮 / 输入框 / 标签一律 `0`；唯一例外是球体与球槽（圆形）。
- **Page max-width:** 1280px；容器内边距 16px；面板间距 12px；元素间距 16px；卡片内边距 24px（移动端可降至 16px）；章节间距 64px（移动端 32px）。
- **断点：** 移动优先；`≥ 900px` 预测主区两栏（舞台 + 结果），其余页面单列居中（最大 960px 阅读宽度）。
- **触控目标：** 最小 44×44px，相邻可点区域间距 ≥ 8px。

## Components

### Lattice Panel（格窗面板）

核心容器。朱红 6% 填充、零圆角、1px 金黄 45% 描边、内边距 24px；双色霓虹外发光（青 16px + 紫 40px）。四角各一个 12px 的金黄直角角标（窗棂收头）。hover 时 40px 宽、青色 25% 的斜向扫描光带从左掠到右（400ms linear），发光增强。用于预测舞台、结果卡片、图表面板与菜单面板。

### Vermilion Button（主行动按钮）

朱红填充、近黑文字、零圆角、1px 金黄 70% 描边；14px/700、字距 0.2em；padding 12px 28px；外发光 0 0 20px 朱红 40%。hover 描边升至 100% 并叠加 400ms 青色扫描光带、发光转青；active 下压至 0.98；`:focus-visible` 显示 2px 青色焦点环；禁用态降低不透明度并移除发光。用于「开始预测 / 重新摇卦」。

### Ghost Button（次要按钮）

透明底或近黑底、1px 金黄 45% 描边、霓虹青文字；高度 ≥ 44px；hover 出现青色扫描光带与描边增强；active 轻微下压。用于「跳过动画」「重试」等次要动作。

### Seal Stamp（印章标记）

32–40px 见方朱红方块、零圆角、内嵌 20px 近黑衬线单字、外带 0 0 12px 朱红 50% 发光；边缘用 1–2px 缺口做残缺感。用于章节标记、卦号或「已核」状态；同一屏最多两处。

### Neon Data Row（霓虹数据行）

等宽 13px、字距 0.06em；左侧标签金黄、右侧数值霓虹青并带 0 0 8px 青色 50% 文字发光；行高 32px；行间 1px 金黄 15% 分隔。数值必须是静态文本。

### Breadcrumb Disclosure（面包屑展开）

顶部 `<nav aria-label="面包屑">`：列表结构，首页链接「预测」、当前页名（仅此处标注一次 `aria-current="page"`）、以及独立的「更多 ▾」按钮；在 `/` 上只呈现单个「预测」（当前节点，`aria-current="page"`，链接到 `/`）。按钮 44×44px 命中区、带 `aria-expanded`；展开面板为格窗面板，列出 历史开奖、走势、统计、关于 四个链接，每项 ≥ 44px 高；菜单内当前页项只做视觉高亮，不重复 `aria-current`。Escape 与点击外部关闭，关闭后焦点回到按钮。移动端面板可为整宽下拉；桌面端为右上角浮层。禁止把按钮嵌套在链接里。

### Lottery Ball（号码球）

球体与球槽是物理对象，是全局零圆角规则的唯一例外。直径 36–44px（历史列表紧凑场景 28–32px）；红球用 `--color-ball-red`、蓝球用 `--color-ball-blue`，数字使用近黑文字；球体带内高光、2px 边缘环与轻微霓虹外发光；命中/未命中不单靠颜色，红蓝分组需要文字标签（「红球」「蓝球」）或 `aria-label`。结果揭示时逐球落入球槽，落定后保持静止。

### Prediction Ticket Row（预测注行）

格窗面板内一行：左侧注名（衬线）与序号（等宽金色），右侧 6 红 + 1 蓝号码球；第 5 注额外附卦象块（卦名「第 x 卦 · 卦名」+ 6 爻图形）。揭示中当前行描边转霓虹青并增强发光；落定后保持金线。移动端号码球可分两行（6 红一行、蓝球另起），不得横向溢出。

### Hexagram Glyph（六爻卦象）

6 条水平爻线自下而上排列（初爻在最下、上爻在最上）；阳爻为一整条，阴爻为两段并在中间留约 16% 缺口；线端平直（butt），零圆角；显示时用金黄或霓虹青描边并带一次发光脉冲。图形必须同时带有卦名与卦号文本，不能只靠图形传达。

### Bagua Dial & 64 Ring（后天八卦盘与 64 卦环）

- 外环 8 卦按后天八卦方位排布：离南、坎北、震东、兑西、巽东南、坤西南、乾西北、艮东北；页面采用上北下南（坎在上、离在下、震在右、兑在左），并以方位字标注避免歧义。
- 内环 64 卦按文王卦序 1–64 自顶部起顺时针均匀排布；环上仅放 64 个刻度/序号与 8 个卦名，不塞入 64 个卦名。
- 待机时静止；起卦时外环与内环加速旋转，第 5 注阶段减速并停在第 x 卦的刻度上，选中节点高亮放大。
- 八卦盘/64 卦环的任何方向与顺序信息在纯图形之外都要有文字/朗读等价物（例如结果区的「第 x 卦 · 卦名」与 6 爻 SVG 的 `aria-label`）。

### Lottery Machine（摇奖机）

街机化摇奖机：透明穹顶（机内球群用 Canvas 2D 绘制，33 红 + 16 蓝视觉球）、金属/霓虹底座与出球管、7 个球槽（6 红 + 1 蓝）；穹顶边缘可加跑马灯/霓虹灯带；起卦时整机轻微震动、球群翻涌，出球时球沿管道滑入球槽。Canvas 按设备像素比渲染，DPR 上限为 2，并随容器尺寸变化重设位图大小。Canvas 层标记 `aria-hidden="true"`，不作为任何唯一信息载体。

### CRT Scanline Overlay（可选）

仅包住摇奖机舞台或结果屏的局部叠层：低透明度水平扫描线（重复线性渐变）与极轻微亮度呼吸；不做全屏常驻扫描线，不做高频闪烁（每秒不超过 3 次）。

### Latest Draw Line（最新一期一行）

页面最下方一条紧凑展示：文本 `第 <issue> 期 · <date>` + 6 红 1 蓝紧凑球，窄屏时号码可折至第二行；整条区域是指向 `/history` 的链接；等宽标签、低视觉权重、1px 金线分隔。缺失资金字段不在该行展示。

## Surfaces & Elevation

| Level | Name | Value | Purpose |
| :--- | :--- | :--- | :--- |
| 0 | Near Black | `#0a0a0a` | 页面底 |
| 1 | Panel | `rgba(212,85,58,0.06)` | 面板（朱红调半透明） |
| 2 | Gold Frame | `rgba(201,162,39,0.12)` | 金框区块 |

- **Dual neon:** `0 0 16px rgba(0,212,255,0.45), 0 0 40px rgba(160,32,240,0.30)`
- **Gold rim:** `inset 0 0 0 1px rgba(201,162,39,0.60)`
- **Amplified:** `0 0 24px rgba(0,212,255,0.65), 0 0 64px rgba(160,32,240,0.45)`
- 发光只用伪元素或独立薄层实现，不随大块元素逐帧动画 `box-shadow`/`filter`；`will-change` 只加在少量关键元素并在动画结束后移除。

## Motion

- 控件过渡 180–300ms，扫描光带 400ms linear；禁止弹簧回弹、俏皮抖动、大幅缩放。
- 只动画 `transform` 与 `opacity`；避免 `left/top/width/height` 与逐帧改 CSS 变量。
- **预测动画分镜**（总时长约 5–7 秒）：
  1. 按下（0–0.4s）：按钮下压、扫描光带。
  2. 混球（0.4–2.2s）：球群翻涌、八卦盘/64 卦环加速、街机灯带亮起。
  3. 第 1–4 注（2.2–4.0s）：逐注揭示 6 红 1 蓝，注名点亮。
  4. 第 5 注（4.0–6.2s）：64 卦环减速定格第 x 卦，6 爻自下而上点亮，卦名与卦号显示，号码出球。
  5. 定格（6.2–6.6s）：光晕收敛，按钮变为「重新摇卦」。
- **降级：** 「跳过动画」立即落终态；`prefers-reduced-motion: reduce` 不播放动画，直接显示终态；页面隐藏或舞台离屏时暂停 Canvas 循环与 WAAPI 动画；同时在跑 `transform` 动画的元素控制在 20 个以内。
- 无音效。

## Accessibility

- `:focus-visible` 2px 霓虹青焦点环 + 2px 偏移；禁止全局 `outline: none`。
- 触控目标 ≥ 44×44px；相邻可点区域间距 ≥ 8px。
- 颜色不是唯一区分手段：红/蓝球必须有文字标签或 `aria-label`；缺失数据用「—」而不是 0。
- 预测结果始终是 DOM 文本；动画结束或跳过后通过 `role="status"` / `aria-live="polite"` 一次性播报 5 注摘要；Canvas 层 `aria-hidden="true"`。
- 键盘可完成：面包屑展开/关闭、窗口切换、开始/重新预测、跳过动画。
- 闪烁每秒不超过 3 次；自动循环动画超过 5 秒时须提供可用的暂停/停止控件（本项目为点击触发的一次性动画，默认不自动循环）。

## Do's and Don'ts

### Do

- 朱红与金黄配霓虹青紫；近黑底。
- 直角无圆角（球体/球槽除外）；造型锐利。
- 霓虹发光与金箔共存，但把发光控制在一到两层。
- hover/focus 用短促扫描光带或云纹流光。
- 控件过渡 ≤ 400ms；数据用等宽字体并带青色文字发光。
- 所有结果与卦象都有 DOM 文本等价物与焦点可达操作。

### Don't

- 不要使用明亮白色背景或浅色主题。
- 不要用柔和圆润的面板/按钮造型。
- 不要省略霓虹发光，也不要让发光盖过内容或逐帧大面积动画。
- 不要用弹簧回弹、俏皮抖动、大幅缩放或超过每秒 3 次的闪烁。
- 不要把最终号码只画在 Canvas 上，也不要依赖字体渲染卦象符号。
