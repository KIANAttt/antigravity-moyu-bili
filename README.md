# antigravity-moyu-bili (Build Logs)

> 伪装成 **Build Logs** 的 Antigravity 侧边栏 B 站摸鱼插件（基于 MCP Apps 协议）。  
> *Stealth Bilibili viewer plugin for Antigravity IDE, disguised as a dark monospace Build Logs monitor in the side pane.*

当你工位背对或侧对门口、直接打开 B 站网页亮白底 + 鲜艳封面太过显眼时，可以把播放器直接融进 **Antigravity 右侧边栏（`aux_pane`）**，继承编辑器暗色主题与等宽字体，支持无图纯文字列表、画面降饱和/压暗、纯音频假日志、一键老板键与扫码登录个人账号。

---

## 核心特性

- **开发日志风纯暗界面**：自动继承 Antigravity 宿主主题变量，无任何 B 站品牌色与亮白背景。
- **无图纯文本选片**：搜索结果、动态、稍后再看、收藏夹与历史记录全部渲染为紧凑的日志行（`[01] 12:34 UP主 :: 标题`），**默认不展示任何视频封面**。
- **隐身显示调优（`[cfg]`）**：
  - 实时调节画面**透明度**、**亮度**、**饱和度（默认 25%，可拉至 0% 纯黑白）**、**播放器高度**。
  - **鼠标移出自动暗化（`auto-dim leave`）**：指针离开侧边栏区域时画面自动变暗至几乎不可见。
- **纯音频假日志模式（`[audio]` / `A` 键）**：隐藏视频画面、保留音频播放，并在播放器区域显示滚动的 `vite / tsc / vitest` 假构建日志。
- **毫秒级老板键**：按 `Esc`、`` ` ``、点击 `[ESC]` 或双击顶栏空白处，立即**暂停 + 静音**并切换为全屏增量编译与测试日志输出；再次按 `Esc` 或点击 `resume` 恢复（保持暂停，防止突然出声）。
- **B 站完整能力**：
  - 游客直接关键词搜索，或粘贴 `BV号` / `av号` / `bilibili.com` 链接 / `b23.tv` 短链直达播放（支持多 P 选集与本地断点续播）。
  - **UP 主频道主页（`CHAN`）与连播**：点击任意视频的 UP 主名字、或搜索 `space.bilibili.com/UID` / `uid:123456`，即可打开 UP 主全部投稿列表（支持按最新/最多播放/最多收藏排序与频道内搜索），支持 **`[▶ play all]` 从头连播** 与 **`next` 自动连播下一条**。
  - **官方 CC / AI 外挂字幕（`C` 键 / `SUBS`）**：自动拉取 B 站官方 CC 与 AI 字幕（零本地算力、秒加载），支持三种显示模式随时切换：
    1. `subtitle bar`（默认）：播放器下方独立高对比高亮换行字幕条（默认 15px，带 `-`/`+` 快捷字号微调按钮），不挡小画面，纯音频模式也可见；
    2. `video overlay`：传统画面底部半透明叠字；
    3. `SUBS` 完整字幕流标签：按时间戳列出全集台词，高亮跟随并支持点击任意一句跳转进度。
  - **跨端云同步历史（`HIST`）与切会话自动恢复**：登录后可在 `HIST` 切换 **云端历史（`cloud`）** 与 **本地历史（`local`）**，支持拉取网页端/手机 App 观看记录与跨端断点续播；播放与暂停时自动将进度回传到 B 站云端（可通过 `[cfg]` 的 `sync-cloud` 开关切为仅本地）。切换 Antigravity 会话后重新打开 Build Logs 时，会自动把上次看到的视频与字幕恢复到原位置（保持暂停防突然出声，按 `Space` 继续，点标题右侧 `×` 可关闭）。
  - **独立音量控制与记忆**：控制栏内置静音键（`vol 35%` / `muted`）与独立音量滑块（支持 `M` 键静音、`↑`/`↓` 键或滚轮微调），音量偏好本地持久化（默认低音量 `35%`）。
  - 手机扫码登录（灰阶低反光二维码），解锁 **动态视频（`FEED`）**、**稍后再看（`QUEUE`）**、**收藏夹（`SAVED`）** 与 **1080P DASH 音画同步**。
  - 内置本地 `127.0.0.1` HTTP Range 流代理（自动附加 `Referer` 与备用 CDN 回退），并保留官方 `iframe` 备用切换按钮。
- **对话联动**：内附 `build-logs` Skill，可直接让 Agent 在侧边栏打开、搜索或播放指定视频。

---

## 环境要求

- **Node.js** `>= 20`（已在 Node 24 上验证）
- **Antigravity**（支持 MCP Apps `ui://` 资源与 `aux_pane` 侧边栏入口）

---

## 安装与使用

### 方式一：一键构建并安装到 Antigravity（推荐）

```bash
git clone https://github.com/KIANAttt/antigravity-moyu-bili.git
cd antigravity-moyu-bili
npm install
npm run install-plugin
```

`install-plugin` 会构建单文件前端 `dist/app.html` 与服务端 `dist/server.mjs`，并将其安装到 `~/.gemini/config/plugins/build-logs/`。

### 方式二：直接在插件目录手动构建

```bash
git clone https://github.com/KIANAttt/antigravity-moyu-bili.git ~/.gemini/config/plugins/build-logs
cd ~/.gemini/config/plugins/build-logs
npm install
npm run build
```

### 打开方式

1. **侧边栏直接打开（最隐蔽）**：在 Antigravity 右侧边栏右上角 **`+`** 菜单中选择 **Build Logs**。
2. **对话触发**：直接对 Agent 说：
   - `打开 Build Logs`
   - `在 Build Logs 里搜索一下 xxx`
   - `用 Build Logs 打开 BVxxxxxxxxxx`

---

## 快捷键速查

| 快捷键 / 操作 | 功能 |
| :--- | :--- |
| `Esc` / `` ` `` / 双击顶栏 | 切换老板键假日志界面（立即暂停并静音） |
| `A` | 切换纯音频模式（隐藏画面，显示构建日志流） |
| `C` | 切换外挂字幕模式（日志条 / 画面叠字 / 关闭） |
| `M` | 静音 / 取消静音 |
| `Space` | 播放 / 暂停 |
| `←` / `→` | 快退 / 快进 5 秒 |
| `↑` / `↓` / 画面区滚轮 | 微调音量 ±5% |

---

## 项目结构

```text
antigravity-moyu-bili/
├── plugin.json               # Antigravity 插件清单
├── mcp_config.json           # MCP Server (stdio) 启动配置
├── assets/logo.svg           # 插件图标
├── skills/build-logs/        # 对话触发 Skill
├── src/
│   ├── server.mjs            # MCP Server、ui:// 资源与工具注册
│   ├── bili.mjs              # B 站 WBI 签名、搜索、扫码登录与个人列表 API
│   ├── proxy.mjs             # 本地 127.0.0.1 HTTP Range 媒体流代理
│   ├── storage.mjs           # 登录态、隐身配置与历史记录本地持久化
│   └── ui/
│       ├── app.ts            # MCP App 单文件交互逻辑
│       └── styles.css        # 暗色等宽日志样式
└── scripts/
    ├── build.mjs             # esbuild 单文件打包脚本
    ├── verify.mjs            # MCP 协议 + 实网流代理自动化验证
    └── install-plugin.mjs    # 一键构建与安装脚本
```

---

## 隐私与安全说明

- 扫码登录后的 Cookie、个人隐身设置与播放历史**仅存储在本地 Antigravity 插件数据目录（`${PLUGIN_DATA}`）**，不会上传到任何第三方服务器。
- 本地媒体流代理仅绑定在 `127.0.0.1` 随机端口，并通过随机 Session Token 校验与严格 CSP 白名单隔离访问。

---

## 免责声明

本项目仅作为 Antigravity MCP Apps（`aux_pane` + `ui://` 资源 + 本地流代理）技术学习与个人低干扰观看工具使用。项目不绕过任何平台付费或 DRM 保护机制，所有视频内容版权归原 UP 主及 Bilibili 平台所有。

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
