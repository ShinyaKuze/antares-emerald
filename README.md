# Antares 安塔里斯 · 品牌官网 — 翡翠 × 熔岩版

依据《IDC网站建站方案需求表》及资料包制作的双语品牌官网，**独立翡翠配色版**（原版蓝色 `antares-site/` 保持不动）。前端为纯静态 HTML / CSS / JavaScript，后端为零依赖 Python 标准库服务；**运行时不依赖外网、Node.js 或第三方 CDN**。支持手机、Pad、PC 全尺寸浏览，提供 English / 繁體中文一键切换。**站内全部资源与链接使用相对路径**，可直接部署到 GitHub Pages 的项目子目录；在没有 Python API 的静态托管上，联系表单会自动切换为预填的邮件客户端（mailto）递交。

## 0. 配色版本：Emerald × Peacock × Lava

以 **60 / 30 / 10** 为视觉配比重新构建整套界面与素材：

| 角色 | 主色值 | 约占比 | 应用 |
|---|---|---:|---|
| 深翡翠 | `#0F524C` | 约 60% | 页面大底、Hero 基底、卡片 / 表单面板、页脚等大面积底色 |
| 孔雀绿 | `#1E7E74` | 约 30% | 玻璃液冷管束、渐变光晕、悬浮、边界与分层高光 |
| 熔岩橘 | `#FF5A1F` | ≤10% | 主 CTA、Contact、激活导航线、eyebrow 光点、热脉冲与图片高光余烬 |

- 中性色同步改为带绿意的暖白、灰绿、深墨绿；没有残留蓝色系色值（扫描 CSS / JS / HTML / SVG 确认 0）。
- 21 组内容图（8 产业 + 13 方案）由 1600px master 重新调色：按亮度归一化并映射到翡翠绿阶，只把每张图最热的局部高光做成少量熔岩橘余烬；重新导出 480 / 960 / 1600 三档 WebP（63 个文件）。
- 品牌 favicon、`theme-color` 与 metadata 同步更新。Hero 仍为纯 Canvas 2D 伪 3D 冷却液玻璃管路：光纤、光晕、背景、散点与脉冲全部改为翡翠 / 孔雀绿 / 少量橘丝，结构与柔化运动保持原版。
- 同目录的 `docs/QA-REPORT.md` 记录了颜色比例估算与本次全量验收结果。

![21 组内容图 — 翡翠 / 孔雀绿重调色与熔岩高光余烬](docs/screenshots/image-palette-emerald.webp)

![Antares 首页 — 桌面端](docs/screenshots/desktop-home.webp)

## 1. 立即运行

**Windows：** 双击项目根目录的 `start.bat`。脚本会检测 Python、启动本地服务并打开浏览器。

**macOS / Linux：**

```bash
sh start.sh
```

**手动启动（任意系统）：**

```bash
python server.py --open --port 8080
# 或指定其他端口
python server.py --open --port 8090
```

- 需要 Python 3.9 或更高版本；不需要安装任何 pip 包。
- 默认地址：<http://127.0.0.1:8080/>。
- 局域网用真实手机 / Pad 预览：`python server.py --host 0.0.0.0 --port 8080`，然后用电脑的局域网 IP 访问（Windows 首次运行可能需在防火墙中允许 Python）。
- 演示模式（询盘只返回成功、不落盘）：`python server.py --no-store`。
- 完整浏览请通过本地服务器或任意静态服务器访问。也可以用浏览器直接打开 `site/index.html` 做单页视觉预览（Canvas、样式与语言切换正常）；`file://` 下浏览器不会把目录链接解析为 `index.html`，所以跨页跳转和提交请走本地服务或 GitHub Pages。
- 若 8080 已被占用，请换端口或关闭占用程序；`start.bat` 会给出提示。

**最省事的两种上线方式**

1. **GitHub Pages：** 把整个 `antares-emerald` 文件夹推送到 GitHub 仓库（仓库名可任意，例如 `antares-website`），然后在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。`.github/workflows/pages.yml` 已配置好，推送 `main` 后会自动发布。项目站点地址形如 `https://<用户名>.github.io/<仓库名>/`，所有路由均在该子目录内正常工作。
2. **任意静态托管（Nginx / Cloudflare Pages / Netlify / 对象存储）：** 直接把 `site/` 目录作为网站根目录上传即可。无需 Node 构建步骤，也无需运行 Python；表单同样会给出预填好的邮件递交。

## 2. 页面与导航

| 导航 | 路由 | 内容 |
|---|---|---|
| 首页 | `/` | Hero、信任墙、解决方案、八大产业、联系 CTA、页脚 |
| Solutions | `/solutions/` | 两大解决方案总览 |
| → | `/solutions/hpc-data-center/` | 高效能运算数据中心方案：7 项核心能力、关联方案 |
| → | `/solutions/ai-infrastructure/` | 成长型 AI 基础设施：7 项核心能力、关联方案 |
| Industries | `/industries/` | 为什么是安塔里斯、产业总览 |
| → 8 个产业详情 | `/industries/cloud-services/` 等 | Services & Value / Why Us / Built on Antares / 下一产业 |
| Company | `/about/` | About Us、Our Team、Partnerships 三个板块 |
| → Our Team | `/about/team/` → `/about/#our-team` | 锚点跳转，保留独立可分享 URL |
| → Partnerships | `/about/partners/` → `/about/#partnerships` | 锚点跳转，保留独立可分享 URL |
| Contact | `/contact/` | 联络说明、询盘表单、FAQ、团队联络方式（本地/自建服务写入数据文件；静态托管转预填邮件） |
| Privacy Policy | `/privacy-policy/` | 完整隐私政策（双语） |
| 404 | 任意未知路径 | 品牌化 404 页面，带返回首页 / 联络入口 |

八大产业路由：`cloud-services`、`machine-learning`、`financial-services`、`physical-ai-robotics`、`retail-commerce`、`media-entertainment`、`healthcare`、`other-industries`。

导航行为：
- 桌面端三种下拉（Solutions / Industries / Company）为独立互斥面板；鼠标移出 150ms 后收回，切换菜单、滚动、点击外部、Esc 均立即关闭；Contact 按钮始终可点击，不会被未收回的面板遮挡。
- 手机 / 窄平板使用全屏抽屉与手风琴菜单，锁定背景滚动、支持 Esc、焦点管理；平板宽度下可点遮罩关闭。
- 页面内所有链接、CTA、页脚、关联内容、上一页/下一产业等均接入平滑切换；支持浏览器前进后退与带 hash 锚点直达。

## 3. 视觉与交互

- **Hero：纯 Canvas 2D 伪 3D「冷却液光流」。** 以手写的 3D 样条几何、透视投影、景深排序与玻璃高光 / 焦散，绘制一束由透明液冷毛细管汇聚成的柔和光带：单一的宽缓波峰经过长距离的自然过渡落入浅谷，不再有急促折返；17 根导管在两端自然收束，缓慢扭转。管内光脉冲与气泡在进出画布时平滑淡入淡出；整束光流以两条异相低频谐波轻微呼吸，相机缓慢环绕；鼠标视差采用约 0.3s 的低通缓动，滚动视差也加入平滑缓冲，不再生硬跳动。造型参考图 01 的玻璃导管层次与图 02 的光纤流质感；翡翠版将玻璃管束、背景与 ambient glow 全部改调为深翡翠 / 孔雀绿 / 薄荷光，另留一根熔岩橘导管与橘色热脉冲作为 10% 强调。包含 DPR 自适应、离屏暂停、IntersectionObserver 节能与 `prefers-reduced-motion` 静态首帧；无 WebGL、无第三方动画库。
  - 文件：`site/assets/js/hero-canvas.js`（纯 Canvas 2D，逐帧运行时绘制，不加载位图或视频）。
  - 手机端把光流作为顶部「艺术带」，深色渐变遮罩下方再排文案；Pad 与桌面为左右错位构图，避免标题被亮线干扰。导航/主标题/描述/CTA 保持原需求表顺序与内容。
- 其他页面使用统一深翡翠 / 孔雀绿 / 薄荷光的内页视觉、细网格、光晕、细分隔线与 `reveal` 入场动效；橘色只落在主 CTA、激活导航、eyebrow 小光点与关键箭头等焦点。
- **LOGO 信任墙。** 全宽度横向无限循环滚动，复制一份序列实现无缝衔接；手机 / Pad / PC 保持同样的结构；支持悬停暂停；减少动效偏好下改为可横向滑动的静态墙。图片来源为所提供 NVIDIA、AMD、ASUS、GIGABYTE、HPE、Intel SVG，仅采用文字母版，不添加未授权资质 / 市场份额表述。
- **内容图片。** 使用需求表对应素材（8 张产业 + 13 张解决方案图片），统一调为翡翠 / 孔雀绿，并从每张图的峰值高光提取约 1% 的「熔岩余烬」，输出 480 / 960 / 1600 三档 WebP（共 63 个图片文件），全部带中英 alt 与响应式 `srcset`。未保留来源图中不一致的配色主调，也未保留任何水印元素。
- **字体。** 本地自托管 Noto Sans SC（按 Unicode 范围分片的 woff2），繁中使用系统字体回退，离线可用，无 Google Fonts 请求。

| 桌面 (1440) | 手机 (390) |
|---|---|
| ![桌面首页 Hero](docs/screenshots/desktop-home.webp) | ![手机版首页](docs/screenshots/mobile-home.webp) |
| ![Solutions 总览](docs/screenshots/desktop-solutions.webp) | ![手机版 Solutions](docs/screenshots/mobile-solutions.webp) |
| ![Contact 页](docs/screenshots/desktop-contact.webp) | ![手机版首页（中文）](docs/screenshots/mobile-home-zh.webp) |

## 4. 语言、表单与隐私

- **English / 繁體中文：** 切换按钮即时替换所有可见文本、`html lang`、`document.title`、meta description、图片 `alt`、表单 label / placeholder / 选项 / 错误提示、成功文案、cookie 弹窗与 FAQ；选择写入 `localStorage`，跨页面保持；`?lang=zh` 可用于分享中文链接；移除参数 / 英文切换后恢复英文。切换不会重置正在填写的表单。
- **Contact 表单：** 必填校验（姓、名、公司、商务邮箱、需求方向、同意联络）、邮箱格式、字数限制、错误聚焦、双语错误、`?interest=…` 预选、提交期间防重复提交、成功态与“再送一封”重置；同时包含蜜罐字段与前端不弹出的友好错误处理。
- **后端 API（本地 / 自建服务器）：** `POST /api/contact` 校验后写入 `data/inquiries.jsonl`（每次一个 JSON 对象；含 `receivedAt` 与来源 IP/UA；不保存额外敏感字段，不记录密码 / 支付信息）。默认每人每 10 分钟 20 次请求限流；只接受 `application/json`，限制 32KB，非法请求返回结构化错误。**不会自动发送邮件**——默认是本机落盘；正式上线时请接入企业邮箱 / CRM，并配置 HTTPS 反向代理。演示和公开体验请加 `--no-store`。
- **静态托管时的表单：** GitHub Pages 没有 Python API。页面检测到 `*.github.io` 或 `file://` 后会跳过 POST，直接把已填的姓名、公司、邮箱、需求方向、GPU 平台与工作负载拼成邮件草稿，调用访客的邮件客户端发往资料指定邮箱 `hello@antares.cloud`；提交后会显示双语的 “Your email is ready to send.” 成功面板，保留「再次開啟郵件 / Reopen the email」与「再送出一則需求 / Send another inquiry」。在其它没有 API 的静态主机上，若 POST 返回 404 / 405 / 501 或网络不可达，也会自动落到同一封预填邮件。**此模式不会在服务器留存任何表单内容**，页面上不会谎称已收到询盘。
- **隐私 / Cookie：** 页脚可再次打开“Cookie 設定”；必要偏好只存本地语言与界面设置；“选用分析”默认关闭，目前未载入任何第三方统计 / 广告脚本；用户选择存入 `localStorage`。

## 5. 目录结构

```
antares-emerald/
├─ .github/workflows/pages.yml  # GitHub Pages 自动发布（只上传 site/）
├─ .gitignore
├─ start.bat / start.sh        # 一键本地预览
├─ server.py                   # 零依赖静态服务 + /api/contact + 404
├─ README.md
├─ site/                       # 可直接部署的构建产物
│  ├─ index.html, solutions/, industries/, about/, contact/, privacy-policy/
│  ├─ 404.html, robots.txt, .nojekyll
│  └─ assets/{css,js,fonts,img,brand}
├─ tools/                      # 内容与构建源文件（修改后重建用）
│  ├─ content_home.py          # 首页双语文案与结构数据
│  ├─ content.py               # 解决方案数据
│  ├─ content_pages.py         # 产业、公司、表单、FAQ、法律文案
│  ├─ build_site.py            # 生成全部页面
│  ├─ prepare_assets.py        # 原始素材的裁切 / 字体 / 基础图库（来自原版流程；翡翠版另跑下一步）
│  └─ recolor_images.py        # 翡翠版：亮度归一化 + 余烬高光 + 三档 WebP 重导出
├─ docs/
│  ├─ QA-REPORT.md             # 验收测试报告摘要
│  └─ screenshots/             # 主要页面预览
└─ qa/
   ├─ audit.mjs                # 145 项自动化验收脚本
   ├─ audit-report.json        # 最近一次机器可读报告
   ├─ pages.mjs                # 54 项静态子目录 / GitHub Pages 模拟验收
   ├─ pages-report.json        # 静态托管验收结果
   ├─ check-duplicates.mjs     # 同页重复文案检查
   ├─ smoke.mjs / fullshots.mjs# 可选的逐页截图巡览（需 Playwright）
   ├─ snap.mjs / hero-motion.mjs # Hero 多视口截图与动效 / reduced-motion 探测
   └─ package.json             # QA 可选依赖（仅 playwright-core）
```

`site/` 已是完整构建结果，部署时可整目录复制。`tools/` 与 `qa/` 为源文件与验收脚本，不影响运行。
`qa/node_modules/` 只用于复跑自动化，不会也不应提交到仓库；运行时没有任何 npm / pip 依赖。

## 6. 修改与重建

```bash
python tools/build_site.py      # 重新生成 HTML、404、短链重定向页；不改动手写 CSS/JS
python tools/prepare_assets.py  # 仅在替换 / 重处理 original-assets 图片时需要，依赖 Pillow
python tools/recolor_images.py  # 翡翠版图片再调色：从 1600px master 重导出 480 / 960 / 1600
```

- 文案：修改 `tools/content_home.py`、`tools/content.py`、`tools/content_pages.py` 后重建；若修改 CSS/JS，直接改 `site/assets/css/main.css`、`site/assets/js/site.js` 或 `hero-canvas.js`（构建脚本不会覆盖它们）。
- 链接：`tools/build_site.py` 生成页面时会把所有站内链接和资源地址写成相对地址（`../solutions/`、`assets/css/main.css`、`../assets/...`），因此可直接部署在 GitHub Pages 的项目子目录，不需要改 base URL。移动页面或域名时不需要重写。
- 图片：素材在 `site/assets/img/{solutions,industries}/`；重调色脚本为 `tools/recolor_images.py`，它会读取每个 `*-1600.webp` master、归一化亮度、映射翡翠色阶并在峰值高光处少量叠入 `#FF5A1F → #FFDFC8` 的熔岩余烬，再同时导出三档尺寸（当前 21 组，橙色像素约 0.9–1.4% / 图）。品牌 logo 与伙伴 SVG 在 `site/assets/brand/`。
- 本交付不含正式域名，因此未写死 canonical 与 sitemap；上线时按正式域名补 `rel=canonical`、`sitemap.xml`、Open Graph 图与 HTTPS 配置。

## 7. 验收状态

- **动态验收（本地 server + API）：145 / 145 通过。** 覆盖路由、内部链接与锚点、图片、mega menu、手机抽屉、双语切换、表单校验与 API、FAQ / Cookie、Canvas 动画、减少动效、响应式与安全响应头等。详见 `docs/QA-REPORT.md` 与 `qa/audit-report.json`。
- **静态托管验收（无 Python API，项目子目录）：54 / 54 通过。** 用 `python -m http.server` 在 `/antares-emerald/site/` 子路径模拟 GitHub Pages：18 条路由、29 个唯一内部目标、全部 hash 锚点、所有懒加载图片、无控制台/HTTP 错误、相对导航与返回、语言切换、静态询盘 → 预填邮件回退、`file://` 单页预览。详见 `qa/pages-report.json`。
- **视觉检查：** 1440×900 / 820×1180 / 390×844 三种视口、中英文代表页面整页截图检查，无横向滚动、无未加载图片、无控制台错误；同页重复长段落与重复标题检测为 0。完整截图巡览脚本保留在 `qa/`，复跑需先 `npm install`。
- **可选复跑 QA（需 Node.js 与 Chrome）：** 在 `qa/` 下运行 `npm install`。然后：

```powershell
# 1) 动态验收（另开终端，项目根目录）
python server.py --port 8091 --no-store
$env:BASE_URL="http://127.0.0.1:8091"
node qa/audit.mjs

# 2) 静态子目录验收（项目根目录的上一级另开静态服务器）
python -m http.server 8124 --bind 127.0.0.1
node qa/pages.mjs       # 默认 http://127.0.0.1:8124/antares-emerald/site
```

脚本默认使用 Windows 标准 Chrome 路径（`C:/Program Files/Google/Chrome/Application/chrome.exe`），其他系统请按本机路径修改 `executablePath`。若文件夹名不是 `antares-emerald`，给 `pages.mjs` 设置 `STATIC_URL`。
