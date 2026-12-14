# antigravity-moyu-bili (Build Logs v0.2)

> 伪装成 **Build Logs** 的 Antigravity 侧边栏 B 站摸鱼 & AI 辅助看视频插件（基于 MCP Apps 协议）。  
> *Stealth Bilibili viewer plugin for Antigravity IDE, disguised as a dark monospace Build Logs monitor in the side pane — featuring AI transcript summaries, multi-skin live boss logs, and two-way cloud sync.*

当你工位背对或侧对门口、直接打开 B 站网页亮白底 + 鲜艳封面太过显眼时，可以把播放器直接融进 **Antigravity 右侧边栏（`aux_pane`）**，继承编辑器暗色主题与等宽字体，支持无图纯文字推荐/搜索/热评、画面降饱和压暗、纯音频假日志、动态老板键、跨端云同步以及 **一键让 AI 总结当前视频字幕**。

---

## 核心特性

- **开发日志风纯暗界面**：自动继承 Antigravity 宿主主题变量，无任何 B 站品牌色与亮白背景。
- **一键 AI 读字幕总结（`[sum]`）**：一键将当前视频标题、UP 主与官方 CC/AI 字幕时间轴发往 Antigravity 主对话框，快速提炼核心结论与带时间戳重点章节（兼顾提效与伪装）。
- **动态老板键 + 3 套伪装皮肤（`Esc` / `` ` ``）**：
  - 一键**暂停 + 静音**并切换成持续滚动、带闪烁终端光标的实时伪装日志；
  - 支持按 `1` / `2` / `3`（或面板右上角按钮）实时切换 **Build Logs（编译测试）** / **K8s Pod Logs** / **Git Diff** 三套皮肤。
- **无图纯文本刷视频与看热评**：
  - **首页推荐流（`REC`）** + **关键词/BV/短链搜索（`SEARCH`）** + **暗色纯文字评论区（`CMTS`）**：支持热评/最新切换、楼中楼与点击作者进主页，全程无图无头像。
- **隐身显示调优（`[cfg]`）**：
  - 实时调节画面**透明度**、**亮度**、**饱和度（默认 25%，可拉至 0% 纯黑白）**、**播放器高度**。
  - **鼠标移出自动暗化（`auto-dim leave`）**：指针离开侧边栏区域时画面自动变暗至几乎不可见。
  - **纯音频假日志模式（`[audio]` / `A` 键）**：隐藏视频画面、保留音频播放，显示滚动构建日志。
- **UP 主频道主页（`CHAN`）与连播**：点击任意视频或评论里的作者名、或搜索 `space.bilibili.com/UID` / `uid:123456`，即可浏览 UP 主全部投稿（支持排序、筛选、`▶ play all` 与 `next` 自动连播）。
- **官方 CC / AI 外挂字幕（`C` 键 / `SUBS`）**：零本地算力秒加载，默认启用高对比换行字幕条（15px，右上角带 `-`/`+` 快捷字号调节），支持在 **下方字幕条 / 画面内叠字 / `SUBS` 完整时间轴** 间随时切换。
- **跨端云同步历史（`HIST`）与切会话自动恢复**：登录后支持双向同步网页端/手机 App 历史记录与断点（`[cfg]` 可关闭 `sync-cloud`）；切换 Antigravity 会话再打开时自动回挂上次播放进度并保持安全暂停，按 `Space` 继续。
- **快捷交互与独立音量**：控制栏自带 **`like`** / **`+q`**（稍后再看）、静音键（`vol 35%`）与独立音量滑块（`M` 静音、`↑`/`↓` 或滚轮微调）。

---

## 架构概览

```mermaid
flowchart LR
    AGY["Antigravity Side Pane (aux_pane)<br/>Single-File MCP App UI"] <-->|JSON-RPC postMessage| HOST["Antigravity Host<br/>sendMessage / Theme / CSP"]
    AGY <-->|tools/call| MCP["build-logs-mcp (stdio)<br/>Bilibili WBI Client + Local Storage"]
    AGY -->|Range GET/HEAD| PROXY["127.0.0.1 HTTP Media Proxy<br/>Session Token + Referer + CDN Fallback"]
    MCP <-->|HTTPS APIs| BILI["Bilibili Web APIs<br/>Search / PlayURL / Space / Subtitles / Rcmd / Reply"]
    PROXY <-->|Stream Pipe| BILI
```

---

## 安装与使用

### 一键克隆并安装到 Antigravity（推荐）

**Windows (PowerShell)：**
```powershell
git clone https://github.com/KIANAttt/antigravity-moyu-bili.git; cd antigravity-moyu-bili; npm.cmd install; npm.cmd run install-plugin
```

**macOS / Linux：**
```bash
git clone https://github.com/KIANAttt/antigravity-moyu-bili.git && cd antigravity-moyu-bili && npm install && npm run install-plugin
```

> 要求 **Node.js >= 20**。`install-plugin` 会自动构建单文件前端 `dist/app.html` 与服务端 `dist/server.mjs`，并安装到 `~/.gemini/config/plugins/build-logs/`。

### 打开方式

1. **侧边栏直接打开（最隐蔽）**：在 Antigravity 右侧边栏右上角 **`+`** 菜单中选择 **Build Logs**。
2. **对话触发**：直接对 Agent 说：
   - `打开 Build Logs`
   - `在 Build Logs 里搜一下 xxx`
   - `用 Build Logs 打开 BVxxxxxxxxxx`

---

## 快捷键速查

| 快捷键 / 操作 | 功能 |
| :--- | :--- |
| `Esc` / `` ` `` / 双击顶栏 | 切换动态老板键假日志界面（立即暂停并静音） |
| `1` / `2` / `3`（老板模式下） | 切换老板键皮肤：`Build Logs` / `K8s Pod Logs` / `Git Diff` |
| `A` | 切换纯音频模式（隐藏画面，显示构建日志流） |
| `C` | 切换外挂字幕模式（下方字幕条 / 画面叠字 / 关闭） |
| `M` | 静音 / 取消静音 |
| `Space` | 播放 / 暂停 |
| `←` / `→` | 快退 / 快进 5 秒 |
| `↑` / `↓` / 画面区滚轮 | 微调音量 ±5% |

---

## Roadmap

- [x] `v0.1.0` — Build Logs 纯暗界面、本地代理、扫码登录、UP 主频道、官方字幕、双向云历史、跨会话恢复
- [x] `v0.2.0` — 一键 AI 读字幕总结、动态多皮肤老板键、首页推荐流、暗色纯文字热评、点赞/稍后再看
- [ ] `v0.3.0` — 贴边独立极简悬浮窗（跨会话不断播）、更多伪装皮肤（Database REPL / Prometheus Metrics）、发布预构建 Release 包

---

## 隐私与安全说明

- 扫码登录后的 Cookie、个人隐身设置与播放历史**仅存储在本地 Antigravity 插件数据目录（`${PLUGIN_DATA}`）**，不会上传到任何第三方服务器。
- 本地媒体流代理仅绑定在 `127.0.0.1` 随机端口，并通过随机 Session Token 校验与严格 CSP 白名单隔离访问。

## 免责声明

本项目仅作为 Antigravity MCP Apps（`aux_pane` + `ui://` 资源 + 本地流代理）技术学习与个人低干扰观看工具使用。项目不绕过任何平台付费或 DRM 保护机制，所有视频内容版权归原 UP 主及 Bilibili 平台所有。

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
