# Antares 品牌官网 · 验收报告 — 翡翠 × 熔岩版

- **验收日期：** 2026-12-23（原版首验 2026-12-18，翡翠版换色后全量重测）
- **验收对象：** `antares-emerald/site/`（独立翡翠版；原版蓝色 `antares-site/site/` 保持不动）
- **测试环境：** Windows / Google Chrome（Playwright-core，Chromium headless）/ Python 3（本地服务 + 无 API 的静态服务器）
- **测试视口：** 1440×900（桌面）、820×1180（Pad）、390×844（手机）；另做 320 / 360 / 1920 宽度哨兵检查
- **自动报告：** 动态验收 `qa/audit-report.json` / `qa/audit-output.txt`；静态子目录验收 `qa/pages-report.json` / `qa/pages-output.txt`
- **配色版本：** 深翡翠 `#0F524C`（约 60%） / 孔雀绿 `#1E7E74`（约 30%） / 熔岩橘 `#FF5A1F`（≤10%）

## 1. 最终结果

| 检查范围 | 通过 |
|---|---:|
| 1. 路由、HTTP 状态、页面基础（19 个 HTML 响应 + robots / health） | 38 |
| 2. 内部链接、锚点、ID、图片、alt（桌面 / EN） | 27 |
| 3. 桌面端 Mega Menu（悬停、交接、关闭、穿透点击） | 21 |
| 4. 手机抽屉菜单（焦点、手风琴、锁定滚动、Esc、遮罩、resize） | 14 |
| 5. EN ⇄ 繁體中文切换、持久化、动态内容、alt | 11 |
| 6. Contact 表单（预选、校验、双语错误、提交、重置、API） | 18 |
| 7. FAQ 手风琴 & Cookie 偏好 | 9 |
| 8. Hero Canvas 2D（非空、动画、减少动效、响应式） | 6 |
| 9. 减少动效下的页面过渡（无动画锁死） | 1 |
| 10. 静态子目录 / GitHub Pages 模拟、mailto 回退、file:// 预览 (`pages.mjs`) | 54 |
| **合计** | **199 / 199，0 失败**（145 动态 + 54 静态） |

补充检查：
- `qa/check-duplicates.mjs`：16 条内容路由 × EN / ZH，同页 ≥70 字重复段落与重复 H2/H3 = **0**（表单选项、导航、FAQ 模板不计入）。
- 全页截图巡览：1440 / 820 / 390 三档视口，中英文代表页面与全部内容路由；强制 reveal 后最终可见，`hidden=0`、无 Console Error。翡翠版本轮 63 张巡览见第 8 节（含 hero 行 span 的字体度量误报说明）。
- 三个断点下 `document.documentElement.scrollWidth - innerWidth = 0`（无横向滚动）。
- 本地外部请求检查：运行时只加载 `127.0.0.1` 的本地资源（CSS / JS / 字体 / WebP / SVG），无 CDN、无远程字体。
- 持久化实测：表单提交在 `--port 8092`（非 no-store）写入 `inquiries.jsonl`，返回 `{ok:true,id}`，文件回读字段一致。
- **翡翠版色域实测（新增）：** 1440×900 / 390×844 的首屏截图中，熔岩橘（色相 5–40°、饱和度 >0.42、明度 >0.42）占 **0.86–2.92%**，低于 10% 预算；其余彩色面积 91–96% 为翡翠 / 孔雀绿阶，3–6% 为白色文字与中性色。CSS / JS / HTML / SVG 全站扫描：蓝色系 hex 与 rgba 残留 **0**。
- **静态托管实测（第二轮新增）：** `qa/pages.mjs` 在 `http://127.0.0.1:8124/antares-emerald/site/` 子目录模拟 GitHub Pages 项目站点，54/54 通过。核验：18 条路由、29 个唯一内部链接目标、全部 hash 锚点、全部懒加载图片（自然滚动）、无控制台或 HTTP 错误、头部粘性导航 + 返回、mega menu → HPC 详情、语言切换。联系表单在静态服务器的 POST 返回 501 时不再报错死路，而是进入 mailto 成功态，且主题 / 正文包含真实填写字段；重置可用。`file://` 打开首页也可正确加载本地样式、字体、Canvas 并播放动画。
- **相对路径发布实测：** 所有 HTML 不再出现 `/assets` 这类根绝对路径；`site/` 包含 `.nojekyll`，可直接挂在仓库子目录。GitHub Pages 自动发布工作流位于 `.github/workflows/pages.yml`。

## 2. 对照用户验收清单

### （1）页面顺序与板块结构

| 页面 | 顺序与结构 | 与需求 / 资料对应 |
|---|---|---|
| 首页 | Hero → Logo 信任墙 → Solutions（2 卡）→ Industries（8 卡）→ 转化 CTA → Footer | 完全按需求表第 2 节顺序；Hero 使用资料指定文案；方案 / 产业使用第 3 节对应名称与文案 |
| Solutions 总览 | 总览 Hero → 两个解决方案卡片 → CTA → Footer | 两条路线名称与说明来自资料 |
| HPC Data Center 详情 | Hero（标题、副标题、简介、CTA）→ Capabilities 七张卡（01–07）→ 另一方案链接 → CTA | 七个标题：Advanced Cooling Architecture / High-Reliability Power Distribution / Backup Power and Continuity Assurance / High-Speed and Low-Latency Network Fabric / Redundancy and Fault Tolerance / Intelligent Monitoring and Operations / Layered Physical Security |
| AI Infrastructure 详情 | 同上七卡结构 | Continuous Adoption of State-of-the-Art AI Accelerators / Regulatory Compliance and AI Governance / Scalable Data Center Footprint / Security and Model and Asset Protection / Sustainability and Energy Efficiency / Enterprise-Grade Customer Support — 并补齐资料缺失的其余版块（详见第 4 节） |
| Industries 总览 | Hero → Why Antares 三列 → 八大产业卡片 → CTA | 资料要求「三列为什么 + 8 个产业概况」 |
| 产业详情（×8） | 满幅行业 Hero → Services & Value → Why Us → Built on Antares → Next Industry → CTA | 每页按对应文案与图片；关联方案复用同一对方案卡 |
| Company | About Hero → About Us → Our Team → Partnerships → CTA | 需求表的单页三个板块完整呈现；`/about/team/`、`/about/partners/` 打开后分别滚动到对应锚点 |
| Contact | Hero → 说明 + 表单（两栏）→ FAQ → 直接联系卡片 → Footer | 表单、FAQ 来自资料；联系邮箱为资料给定 |
| Privacy | Hero → 目录 + 13 节正文 → 联系卡片 | 资料完整隐私政策；标题、编号、顺序一致 |

### （2）流畅度、跳转与动画

- 全部 29 个唯一内部链接目标可正常访问（2xx）；菜单等关键链接经真实点击验证；所有页面 `title / lang / meta description` 对应正确。
- 站点内链接入渐变切换（约 170ms 离场、新页入场延迟揭幕）；`prefers-reduced-motion` 下关闭动画且恢复 `aria-busy`，不会卡死。
- 锚点链接（如 `/about/#our-team`）、独立可分享的 `/about/team/`、`/about/partners/` 均落点正确；测试了后退到首页后菜单状态不残留、语言在跨页后保持。
- 语言切换即时更新 UI、`html lang`、`title`、`meta`、alt、placeholder、select option、校验错误，不重置正在填写的表单；选择写 `localStorage` 跨页持久化。
- FAQ 使用原生 `details/summary`，表单控件为原生字段；审计覆盖了焦点进入错误字段、菜单 Esc 关闭与焦点回归。

### （3）Banner 导航 dropdown 合理性

- 桌面端三个面板（Solutions / Industries / Company）独立、同一时间只开一个；从触发器移到面板有 **150ms 安全延迟**；切换触发、滚动、点击外部、Esc、焦点离开均立即关闭；点击 Contact 前不会残留遮挡。
- 11 条菜单入口按实际页面与锚点配置；面板在 1440 下两栏布局，左右留白、底部 buffer 安全。
- 820px 以下（含 Pad 竖屏与手机）切换为抽屉菜单：触发区 ≥44px 触摸目标、背景滚动锁定、accordion `aria-expanded`、Esc 关闭、焦点回到菜单按钮、重新进入菜单状态合理。
- 单页自动化覆盖了 hover → 移入 panel → 切换菜单 → 移出延迟 → 点击 Contact 等关键路径；通过。

### （4）同页重复内容

- 自动检测 0 重复长段落 / 重复标题。首页行业简介与详情页首段是资料源文里本就对齐的同一概述（详情页进一步展开 Services、Why Us），属信息层级，不是重复版块。
- 视觉复核确认没有把表单 / CTA / 卡片组错误重复插入；页脚复用为全站组件。

### （5）EN / 繁體中文排版

- 1440 / 820 / 390 三档用全页截图人工复核；`overflow-x = 0`。
- 新 Hero 排版：1440 桌面英文 H1 固定为 3 行（`max-width: 1160px` + `clamp(…, 4.05vw, 4rem)`），不会孤字折行；390 / 820 下换用更高对比的深色遮罩，主视觉作为顶部艺术带，中文与英文各自分成自然行。翡翠版 accent 文字使用薄荷白 → 暖杏渐变 + drop-shadow，压过光管纹理仍可读。
- 已修复：手机页脚 4 列被后续媒体查询覆盖 → 追加 2 列覆盖，长单词（Partnerships / Entertainment / Services）不再被拆字换行。
- 已修复：手机 industry 详情“下一产业”箭头掉到下一行 → 改为两列 grid。
- 已修复：英文文案里的弯引号 `’` 在字体下出现异常宽间隙 → 源文案 / 构建中统一为直撇号 `'` 并重建。
- CSS `overflow-wrap: anywhere` 只作为最后兜底；所有标题 / 标签都有足够的响应式字号和行高。

## 3. 视觉审查中发现并修复的问题

| # | 发现（视口） | 根因 | 修复 |
|---|---|---|---|
| 1 | 手机页脚四列：Partnerships / Entertainment / Services 被逐词拆行 | 基础样式定义的 `footer-nav 2列` 在文件前部，被文件后部通用 `.footer-nav { grid-template-columns: repeat(4,…) }` 覆盖 | 在 CSS 末尾追加 760px 断点的 2 列规则；实际 DOM 列宽 164px，五项完整单行 |
| 2 | 产业详情 `Built on Antares` 两卡被挤压，描述 / 标签呈竖向一字一行（手机尤其严重） | `.related-card` 继承基础 `grid-column: span 2`，但 `related-grid` 只有 2 列 / 4 列 | `.related-grid .related-card { grid-column: auto }`；桌面并排 2 列，手机单列；标签改为 `min-width:180px; flex:1`，不再挤成 42px 宽竖条 |
| 3 | 手机 industry 详情下一产业箭头掉行 | label+name+icon 超宽 | 手机改 grid：label 跨 2 列、name 与 icon 同一行 |
| 4 | Cookie 偏好弹窗开关不可见（审查 screenshot 发现） | `.cookie-option input[type=checkbox]` 被 `.field .checkbox input` 的 1px 透明覆盖规则误伤 | 从隐藏选择器中移除 `.cookie-option`；保留原生 toggle，开启态为熔岩橘、关闭态为灰绿，`Strictly necessary` / `Optional analytics` 均可见且可点 |
| 5 | 第二轮：原圆柱 Hero 质感偏单薄；第一次接入光管后 H1 被折成 4 行、亮光压过文字，手机文字直接叠在亮管上 | 3D 造型需要升级；标题栏宽度、手机主视觉比例与遮罩未随新画面调整 | 重写 `hero-canvas.js` 为 3D 玻璃冷却导管光流；文案栏加宽并收字号成 3 行；桌面左侧加宽渐暗 veil；手机端缩窄并上移光流为艺术带、文案下推、top shade 保护导航；滚动提示移到左下避免亮管遮挡 |
| 6 | Header 语言切换在 390 / 820 与中文菜单贴挤 | toggle 内英文 track 宽度固定且中文字更长 | 加宽切换 track、窄屏精简英文 name、中文菜单胶囊固定触摸高度；320 宽隐藏 EN/ZH 文字只留滑动圆点 |
| 7 | 手机全页自动截图中解决方案图片为空 | `loading=lazy` 在快速程序滚动截图时尚未请求，并非用户可见 bug | 自然滚动复核：图片全部 `complete=true` 且正常显示；最终全页截图改为先等待加载 / 8 个路由均可离线渲染 |
| 8 | 第三轮：Hero 曲线折返偏密、观感偏硬；1280×720 等矮桌面视口中装饰性滚动提示压到主按钮 | 原样条在有限宽度内塞入三段急转；`.hero__scroll` 只按宽度断点隐藏 | 重构为单次宽缓起伏的 13 点样条 + 88 段重采样，两端收束并增加极低频呼吸摆动；缓动改为指数低通；短屏（高度 ≤820）隐藏滚动提示 |
| 9 | 第四轮（配色）：首次换色后 `.hero__line--accent` 变成整条浅色色带、Canvas 泛光偏白青 | 蓝版沿用 `background` 简写，覆盖渐变时同时重置了 `background-clip`；双重色相映射把 glow 推得过亮 | 改为 `background-image` 并显式重设 `-webkit-background-clip: text` / `background-clip: text`；手工重定三部 glow、softPath 与 base 到深翡翠 / 孔雀绿；桌面 / 手机 / 平板截图复验通过 |

## 4. 内容与素材处理说明

- 原资料 `9.2_Images_IDC_Websites` 共 21 张主题图：按文件名与需求表 8 产业 + 第 1 解决方案 7 项 + 第 2 解决方案 6 项一一对应（第 2 方案仅 6 张，缺“可扩展数据中心版图 / Scalable Data Center Footprint”）。该缺口使用所给「数据中心 / 服务器阵列」同主题图片做统一调色与裁切后补齐，并在该能力卡上使用。
- **配色处理链：** 原版蓝色版把原始多色图片统一调成深海军蓝 / 电离蓝 / 冰青色；**翡翠版**在独立副本里从 1600px master 再调色：亮度按 1%–99.8% 分位归一化 → 映射深翡翠 / 孔雀绿 → 从亮度最高 1.58% 的局部能量提取熔岩橘余烬（含柔和小光晕）并导出 480 / 960 / 1600 WebP 三档。每张图橘色像素占比约 **0.9–1.4%**，不会形成第二块大面积色场；输出共 21 组 / 63 个 WebP。原始图无水印文字；裁切与调色流程不叠加任何来源水印或 AI 标识，因为最终网站只使用重建后的 WebP。
- 品牌 Logo 与 6 家伙伴 Logo 采用所给 SVG 白色版本；未编造认证、客户案例、办公地址、电话或未给出的数据。资料未提供的团队人名 / 职衔采用“团队能力结构”表述而非虚假人物；所有缺失补充文案保持同样语气，并在原资料已有位处严格保留原文。
- 额外添加（资料未给、按需求表允许补充）：精确的 7 项能力卡序号、产业详情 `Built on Antares` 关联方案、上一 / 下一产业导览、Contact 表单及 FAQ、Cookie 弹窗、404。

## 5. 自动化覆盖细节摘要

- **表单（自动化）**：`?interest=healthcare` 预选；空提交 / 非法邮箱 / 未勾同意均被拦截并聚焦首个错误字段；错误信息可在错误显示时切到中文再切回；填写内容在切换语言后保留；合法提交显示成功态；“再送一封”重置为空表单并重新应用 URL 兴趣值；审计过程 Console Error = 0。
- **API（自动化）**：合法请求返回 `{ok:true,id}`；畸形 JSON → 400；非 JSON Content-Type → 415；缺必填字段 → 400 + `errors` map；非法方法 → 405，超 32KB → 413，超频 → 429（实现检查）。另有蜜罐字段静默成功不落盘；`--no-store` 仅返回演示成功。持久化写入实测见第 1 节。
- **安全响应头（HTTP 实测）**：`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`X-Frame-Options: DENY`、`Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`。
- **缓存**：HTML `no-cache`；`/assets/` 静态资源 `Cache-Control: public, max-age=3600`；不存在的路径返回自定义品牌 404（HTTP 404）。
- **Canvas**：backing bitmap 尺寸匹配；像素非空；连续两帧像素变化证明动画运行；减动效下停止循环；手机 Hero Canvas 在视口内且无溢出。
- **无障碍与导航语义**：所有 img 有 alt；无可见链接缺少可访问名称；无重复 id；所有内部 hash 锚点有目标；菜单触发器有 aria-expanded 状态；手机抽屉开启时焦点移入、Esc 关闭后回到菜单按钮；抽屉锁定背景滚动。

## 6. 第三轮 Hero 柔化复验

- **几何**：`site/assets/js/hero-canvas.js` 的脊柱从多次急转改为单次宽缓波峰 → 长过渡 → 浅谷（13 个控制点、`SEG=88`），17 根管束在两端渐收（`gather`），扭转幅度降低；阴影束流以两条异相低频谐波在垂直 / 深度方向轻微呼吸，周期约 20–35 秒，幅度仅个位数像素，不改变标题可读性。
- **运动**：指针视差从逐帧“硬跟手”改为 `1 − e^(−3.4·dt)` 指数低通（约 0.3s 时间常数）；滚动视差使用 `1 − e^(−6·dt)` 的独立缓动值；管内脉冲在行程两端加 `smooth` 淡入淡出（0–0.11 / 0.86–1），消除 u=1→0 的突现突灭；气泡也增加两端淡出；环境光晕和相机 yaw/pitch 仍持续微动。
- **验证**：重跑 `qa/audit.mjs` → **145 / 145 通过，0 failed**；`qa/check-duplicates.mjs` → **0**；`qa/pages.mjs`（子目录静态托管）→ **54 / 54 通过**；总计 **199 / 199**。Hero 在 1440×900 下连续动画采样 1.4s，平均帧间隔 **16.68ms**（≈60fps，最差帧间隔 16.8ms，headless Chrome 实测）；连续采样 canvas hash 不同；`prefers-reduced-motion` 下仍为静态首帧；无 Console Error。
- **多断点复核**：重拍并人工查看 1920×1080、1440×900、1280×720、820×1180、768×1024、390×844（EN / ZH）、360×800；英文桌面 H1 保持 3 行；820 / 768 / 390 / 360 的标题与主视觉不互相遮挡。1280×720 视口下，新增的 `max-height:820px` 规则隐藏滚动提示，避免其压住 “Discuss your workload” 主按钮。
- **文档**：`README.md` 的 Hero 说明与 `docs/screenshots/` 6 张预览图已按柔化版更新。

## 7. 验证边界（上线前请知悉）

1. **无正式域名与邮件服务**：`server.py` 模式下，联系表单默认只写入 `data/inquiries.jsonl`，不会自动发信；静态托管时则调用访客本地邮件客户端（预填 mailto，用户仍需自行点击发送）。上线时请接入企业邮箱 / CRM，配置 HTTPS，并在真实域名上补 canonical / sitemap。
2. **真实手机 / Pad 的视觉验证在响应式模拟视口完成**（390×844、820×1180、触摸与 DPR 仿真），未在实体 iOS / Android 设备上实测；Safari 的 `100svh` / `backdrop-filter` 均有回退。
3. 自动化 199 项（145 项动态 + 54 项静态子目录）针对最终构建，主要在桌面与 390px 手机 headless Chrome 中运行；另有桌面 / 手机 / Pad 分辨率静态截图巡览与人工视觉复核。
4. 图片为资料包素材的调色 / 裁切衍生版本，不含新生成 AI 水印；若后续替换为新素材，请重走 `tools/prepare_assets.py`，再对 1600 master 运行 `tools/recolor_images.py`，并重新运行 `qa/audit.mjs`。

## 8. 翡翠 × 孔雀绿 × 熔岩橘 配色版复验（2026-12-23）

- **版本隔离：** 新配色写入独立目录 `antares-emerald/`；原版 `antares-site/` 与 `antares-site.zip` 全程未改。两版共享内容结构、语言、导航与交互，仅视觉系统和素材调色不同。
- **色板落地：** `main.css` 的 token 已改为 `--bg:#0f524c`、`--bg-elev:#1e7e74`、`--lava:#ff5a1f`，并追加 `EMERALD EDITION — lava-orange accent layer`：把 90% 以上面积留给深翡翠底与孔雀绿渐变，橘色仅用于主 CTA、Contact、激活导航线、eyebrow 小光点、选中态、状态点和少量 hover；`::selection`、focus ring、表单聚焦也同步。favicon、全部页面的 `theme-color`、`scrollbar-color`、Hero fallback 同步换色。全站颜色扫描无蓝色系 hex / rgba 残留。
- **图片：** 21 组 × 3 档重新导出（`tools/recolor_images.py`）；`qa/ember-contact.jpg` 为调色后的 21 图审阅总表；`qa/img-before.jpg` 保留换色前对照。原始蓝 / 紫 / 红主调全部收进绿阶，峰值高光只留少量熔岩橘，细节与原素材构图一一对应。
- **Hero：** 仍为纯 Canvas 2D 伪造 3D 玻璃液冷光纤，几何与柔化运动保持上一轮（13 节点样条 / SEG=88 / 17 根导管 / 指数缓动）；色带改为深翡翠基底、孔雀绿 / 薄荷光玻璃纤维，一根熔岩橘导管与橘色脉冲；手工重定泛光与背景 veil。1440 英文仍为 3 行，390 为 5 行，中文 2 行，无孤字折行。9 个视口（1920×1080、1440×900、1280×720、820×1180、768×1024、390×844 EN/ZH、360×800）均复拍通过；h1 宽度、行数与 hero 高度断言全部 `ok`。
- **动效复测：** `hero-motion.mjs` 在 1440×900 连续采样 85 帧，平均帧间隔 **16.68ms**（约 60fps），最差 16.8ms；滚动视差 360ms 内平滑收敛；`prefers-reduced-motion` 下为静态首帧；连续帧 canvas hash 变化正常，无 Console Error。
- **自动复验：** `qa/audit.mjs` → **145/145 通过，0 failed**；`qa/pages.mjs`（静态子目录模拟 GitHub Pages）→ **54/54 通过**；`qa/check-duplicates.mjs` → **0**；合计 **199 / 199**。全页截图巡览覆盖 1440 / 820 / 390、EN / ZH 与全部 18 条路由（63 张），最终 metrics：0 console / page / request errors、0 未加载图片、0 隐藏 reveal、0 横向溢出。`qa/full-metrics.json` 中 `badHeights` 原先对 6 个 `.hero__line` 行内 SPAN 报“scrollHeight > clientHeight”，经核对为 line-height 1.04 的字体度量误报（`overflow:visible`、截图文字完整无裁切）；已在 `qa/fullshots.mjs` 的启发式中排除 hero 行 span，其余容器为 0。
- **文档与预览：** `README.md` 新增配色版本章节并改图说；`docs/screenshots/` 6 张预览图全部用翡翠版重新拍摄；配色总表为 `qa/ember-contact.jpg`。

