<div align="center">

<img src="./docs/images/hero-banner.jpg" alt="Build Logs — Stealth Bilibili MCP App for Antigravity" width="100%" />

<br />
<br />

# `>_` Build Logs (`antigravity-moyu-bili`)

**伪装成编译日志的 Antigravity 侧边栏 B 站摸鱼 & AI 辅助看视频插件**  
*A stealth Bilibili viewer disguised as a dark monospace Build Logs monitor inside Antigravity's side pane — featuring one-click AI transcript summaries, multi-skin live boss logs, and two-way cloud sync.*

<p>
  <a href="https://github.com/KIANAttt/antigravity-moyu-bili/releases/tag/v0.2.0"><img src="https://img.shields.io/badge/version-v0.2.0-569c77?style=flat-square" alt="Version v0.2.0" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-4f5b66?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Antigravity-MCP%20App%20(ui%3A%2F%2F)-2b3137?style=flat-square" alt="Antigravity MCP App" />
  <img src="https://img.shields.io/badge/Node.js-%3E%3D20-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 20" />
  <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-24292e?style=flat-square" alt="Cross Platform" />
</p>

<p>
  <a href="#-界面预览">界面预览</a> ·
  <a href="#-核心亮点">核心亮点</a> ·
  <a href="#-30-秒快速安装">快速安装</a> ·
  <a href="#-快捷键速查">快捷键</a> ·
  <a href="#-技术架构">技术架构</a> ·
  <a href="#-roadmap">Roadmap</a>
</p>

</div>

<details>
<summary><b>English Overview (Click to expand)</b></summary>

**Build Logs** (`antigravity-moyu-bili`) is a low-profile **Antigravity MCP App** (`aux_pane`) that turns Bilibili browsing into a dark, monospace developer log viewer inside your IDE side pane:

- **Zero Visual Tell**: Inherits Antigravity host theme tokens, renders all video feeds, search results, and comments as plain-text log lines with **zero thumbnails or avatars**, and lets you tune opacity, brightness, saturation (`25%` default), and auto-dim on mouse leave.
- **One-Click AI Transcript Summary (`[sum]`)**: Sends official Bilibili CC/AI subtitles directly to the Antigravity chat via `app.sendMessage()` for instant timestamped takeaways.
- **Live Multi-Skin Boss Mode (`Esc` / `` ` ``)**: Pauses & mutes instantly while streaming live-timestamped logs across 3 hot-swappable skins (`1:build`, `2:k8s`, `3:git`).
- **Full Bilibili Workflow**: Recommended feed (`REC`), keyword/BV/URL/short-link search (`SEARCH`), uploader channel pages & auto-next (`CHAN`), official CC/AI subtitles (`SUBS` + high-contrast wrapped bar), monochrome comments (`CMTS`), QR login (`FEED` / `QUEUE` / `SAVED` / 1080P DASH), two-way cloud watch history (`HIST`), and paused cross-conversation auto-resume.

</details>

---

## 💡 为什么做这个插件？

如果你的工位**背对或侧对门口**，在网页端打开 B 站往往会立刻暴露：

* ❌ **亮白底色 + 粉色特征 + 花哨大封面**，十米外余光一扫就能认出来；
* ❌ 网页端体积大、推荐卡片闪烁，切屏手忙脚乱还容易漏声音；
* ❌ 看到一半的长视频想快速抓重点，还得来回切窗口复制字幕。

**Build Logs** 直接把 B 站揉进你本来就在用的 **Antigravity 右侧边栏（`aux_pane`）**——纯暗色等宽字体、默认去图无封面、画面压暗降饱和，既能低调摸鱼听播客，也能一键把字幕丢给 AI 提炼重点。

---

## 🖼 界面预览

### 1. Antigravity 侧边栏完整形态 + 一键 `[sum]` AI 字幕总结
> 左侧主对话区接收 `[sum]` 发来的官方字幕并生成带时间戳重点总结；右侧边栏内嵌低饱和紧凑视频窗、高对比换行字幕条、独立音量控制与纯文本日志列表。

<p align="center">
  <img src="./docs/images/showcase-overview.png" alt="Antigravity Side Pane & AI Summary Showcase" width="100%" />
</p>

### 2. 动态老板键 + 3 套伪装皮肤（`Esc` / `` ` `` 秒切，按 `1` / `2` / `3` 切换）
> 按下老板键瞬间**暂停 + 静音**，并进入每 2.2 秒自动追加真实时间戳日志、带闪烁终端光标 `_` 的动态伪装屏，在 **Build Logs / K8s Pod Logs / Git Diff** 间秒切。

<p align="center">
  <img src="./docs/images/showcase-boss-skins.png" alt="Dynamic Boss Mode with 3 Skins" width="100%" />
</p>

### 3. 纯音频假日志 `[audio]` · 可跳转字幕流 `SUBS` · 隐身调优 `[cfg]` · 暗色热评 `CMTS`
> 切到纯音频模式后视频画面隐藏为动态编译心跳，搭配下方字幕条看文字听视频；评论区去掉所有头像与表情包，伪装成 GitHub Issue 讨论流。

<p align="center">
  <img src="./docs/images/showcase-stealth-modes.png" alt="Audio-Only Mode, Clickable Subtitles, Stealth Config, and Monochrome Comments" width="100%" />
</p>

---

## ✨ 核心亮点

| 维度 | 能力说明 |
| :--- | :--- |
| **🕵️ 极致伪装** | 自动继承 Antigravity 深色主题变量；所有列表与热评纯文本展示、**零封面零头像**；`[cfg]` 支持透明度、亮度、饱和度（默认 25%）、高度调节与**鼠标移出自动变暗（`auto-dim leave`）** |
| **🚨 动态老板键** | `Esc` / `` ` `` / 双击顶栏瞬间暂停静音，自动滚动真实时间戳日志 + 闪烁光标；老板模式下按 `1` / `2` / `3` 切换 **`Build Logs` / `K8s Pod Logs` / `Git Diff`** |
| **🤖 AI 字幕总结** | 控制栏点击 **`sum`**，自动提取官方 CC / AI 字幕时间轴发给 Antigravity 主对话框，3 秒总结核心要点与章节 |
| **📝 高可读字幕** | 零本地算力秒拉官方 CC/AI 字幕；支持 **独立高对比换行字幕条（默认 15px，带 `-`/`+` 快捷缩放）** / **画面内叠字** / **`SUBS` 全集点击跳转时间轴**（按 `C` 切换） |
| **📺 完整 B 站流** | 支持 **`REC` 首页推荐**、**`SEARCH` 关键词/BV/av/短链直达**、**`CHAN` UP 主频道主页与 `▶ play all` 连播**、**`CMTS` 热评与楼中楼**、一键 **`like`** 与 **`+q`** |
| **☁️ 跨端与续播** | 灰阶低反光二维码扫码登录解锁 **`FEED` 动态 / `QUEUE` 稍后再看 / `SAVED` 收藏夹 / 1080P DASH**；`HIST` 双向同步网页/手机端进度；**切换 Antigravity 会话再打开自动恢复上次位置（安全暂停）** |

---

## ⚡ 30 秒快速安装

> 前置条件：**Node.js >= 20** & **Antigravity**（支持 MCP Apps `ui://` 与 `aux_pane`）

### Windows (PowerShell)

```powershell
git clone https://github.com/KIANAttt/antigravity-moyu-bili.git; cd antigravity-moyu-bili; npm.cmd install; npm.cmd run install-plugin
```

### macOS / Linux

```bash
git clone https://github.com/KIANAttt/antigravity-moyu-bili.git && cd antigravity-moyu-bili && npm install && npm run install-plugin
```

`install-plugin` 会自动构建单文件前端 `dist/app.html` 与服务端 `dist/server.mjs`，并将其安装到 `~/.gemini/config/plugins/build-logs/`。

<details>
<summary>手动安装或开发者验证命令（点击展开）</summary>

```bash
# 手动克隆到 Antigravity 全局插件目录并构建
git clone https://github.com/KIANAttt/antigravity-moyu-bili.git ~/.gemini/config/plugins/build-logs
cd ~/.gemini/config/plugins/build-logs
npm install
npm run build

# 运行端到端验证（MCP 协议 + 实网搜索 + 本地 Range 流代理 + 频道/评论/续播校验）
npm run verify
```

</details>

### 打开方式

1. **侧边栏直接打开（最隐蔽）**：在 Antigravity 右侧边栏右上角 **`+`** 菜单中选择 **Build Logs**。
2. **对话联动打开**：在主对话框直接输入：
   * `打开 Build Logs`
   * `在 Build Logs 里搜一下 xxx`
   * `用 Build Logs 打开 BVxxxxxxxxxx`

---

## ⌨️ 快捷键速查

| 快捷键 / 操作 | 功能 |
| :--- | :--- |
| `Esc` / `` ` `` / 双击顶栏 | 切换动态老板键假日志界面（立即暂停并静音） |
| `1` / `2` / `3`（老板模式下） | 切换老板键皮肤：`Build Logs` / `K8s Pod Logs` / `Git Diff` |
| `A` | 切换纯音频模式（隐藏画面，显示构建日志流） |
| `C` | 切换外挂字幕模式（下方字幕条 / 画面叠字 / 关闭） |
| `M` | 静音 / 取消静音（默认低音量 `35%` 并本地记忆） |
| `Space` | 播放 / 暂停 |
| `←` / `→` | 快退 / 快进 5 秒 |
| `↑` / `↓` / 画面区滚轮 | 微调音量 ±5% |

---

## 🏗 技术架构

```mermaid
flowchart LR
    AGY["Antigravity Side Pane (aux_pane)<br/>Single-File MCP App UI"] <-->|JSON-RPC postMessage| HOST["Antigravity Host<br/>sendMessage / Theme / CSP"]
    AGY <-->|tools/call| MCP["build-logs-mcp (stdio)<br/>Bilibili WBI Client + Local Storage"]
    AGY -->|Range GET/HEAD| PROXY["127.0.0.1 HTTP Media Proxy<br/>Session Token + Referer + CDN Fallback"]
    MCP <-->|HTTPS APIs| BILI["Bilibili Web APIs<br/>Search / PlayURL / Space / Subtitles / Rcmd / Reply"]
    PROXY <-->|Stream Pipe| BILI
```

### 工程实现亮点

1. **单文件内嵌 MCP App（`ui://build-logs/app.html`）**：通过 `esbuild` 将 TypeScript 与 CSS 打包为单一自包含 HTML 文档，零外部脚本依赖，严格遵循宿主沙箱 CSP 策略。
2. **本地鉴权 HTTP Range 媒体代理**：仅监听 `127.0.0.1` 随机端口，附带 24 字节随机 Session Token 校验与 B 站 `Referer` 注入，原生支持 `206 Partial Content` 分片拖拽、备用 CDN 自动回退，以及 1080P DASH 音画双流同步。
3. **B 站 WBI 签名与游客容错**：内置 `finger/spi` 浏览器指纹获取与 WBI 动态密钥签名；游客态 UP 主频道接口自动在 `arc/search` 与 `recArchivesByKeywords` 间回退并刷新指纹防风控。

---

## 📂 项目结构

```text
antigravity-moyu-bili/
├── plugin.json                 # Antigravity 插件清单
├── mcp_config.json             # MCP Server (stdio) 启动配置
├── assets/logo.svg             # 插件图标
├── skills/build-logs/          # 对话触发 Skill
├── docs/images/                # README 封面与界面展示图
├── src/
│   ├── server.mjs              # MCP Server、ui:// 资源与 20+ 工具注册
│   ├── bili.mjs                # B 站 WBI 签名、推荐/搜索/频道/字幕/热评/云历史 API
│   ├── proxy.mjs               # 本地 127.0.0.1 HTTP Range 媒体流代理
│   ├── storage.mjs             # 登录态、隐身配置、历史与跨会话续播持久化
│   └── ui/
│       ├── app.ts              # MCP App 单文件交互逻辑
│       └── styles.css          # 暗色等宽日志样式
└── scripts/
    ├── build.mjs               # esbuild 单文件打包脚本
    ├── verify.mjs              # MCP 协议 + 实网 API + 代理流自动化验证
    └── install-plugin.mjs      # 跨平台一键构建与安装脚本
```

---

## 🗺 Roadmap

- [x] **`v0.1.0`** — Build Logs 纯暗界面、本地代理、扫码登录、UP 主频道、官方字幕、双向云历史、跨会话恢复
- [x] **`v0.2.0`** — 一键 AI 读字幕总结、动态多皮肤老板键、首页推荐流、暗色纯文字热评、点赞 / 稍后再看
- [ ] **`v0.3.0`** — 贴边独立极简悬浮窗（跨会话不断播）、更多伪装皮肤（Database REPL / Prometheus Metrics）、GitHub Releases 预构建免安装压缩包

> 💬 **想要新的老板键皮肤或功能？** 欢迎提 [Issue](https://github.com/KIANAttt/antigravity-moyu-bili/issues) 许愿；如果这个项目帮到了你，点个 **Star ⭐** 支持一下！

---

## 🔒 隐私与免责声明

- **本地数据隐私**：扫码登录后的 Cookie、个人隐身设置、播放历史与断点恢复状态**仅保存在本机 Antigravity 插件数据目录（`${PLUGIN_DATA}`）**，不会上传到任何第三方服务器。
- **免责声明**：本项目仅作为 Antigravity MCP Apps（`aux_pane` + `ui://` 资源 + 本地流代理）技术学习与个人低干扰观看工具使用。项目不绕过任何平台付费或 DRM 保护机制，所有视频内容版权归原 UP 主及 Bilibili 平台所有。

## 📄 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
