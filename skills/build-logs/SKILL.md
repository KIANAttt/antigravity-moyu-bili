---
name: build-logs
description: Open or drive the Build Logs side-pane stealth Bilibili viewer when the user asks to open Build Logs, use the stealth player, search Bilibili videos, or play a BV/av/bilibili URL.
---

# Build Logs

When the user asks to open **Build Logs**, open the stealth/摸鱼 Bilibili player, search Bilibili videos, or play a specific `BV...` / `av...` / `bilibili.com` / `b23.tv` video in the side pane:

1. Call the `open_build_logs` tool on `build-logs_build-logs-mcp`.
2. Pass optional arguments when provided by the user:
   - `bvid`: when the user gives a BV id, av id, or video URL.
   - `query`: when the user asks to search for a topic or keyword.
   - `tab`: `"search"` | `"feed"` | `"toview"` | `"fav"` | `"history"` when the user asks for a specific section (e.g., 动态 -> `"feed"`, 稍后再看 -> `"toview"`, 收藏夹 -> `"fav"`, 历史 -> `"history"`).
3. Keep your reply brief and understated.
