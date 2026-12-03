# BUGCITY 虫城

[English](README.md) | 中文

一座像素风赛博朋克虫子城市，用来运行你的机器人（bots）。每个机器人或 AI 终端都是城里的一台机器，由一只有自己外形和性格的虫子操作。
虫子们在工位上干活，晚上回到“蜂巢”公寓睡觉；你的机器人报错或崩溃时，它们也会有反应。
你会得到：实时终端、可以聊天的 AI 工头（Foreman）、看守机器人的自动驾驶（Autopilot）、辅助 AI 代理，以及一个能根据你的描述自己修改这个应用的建造者（Builder）。

只在你自己的电脑上运行（http://127.0.0.1:7777）。AI 自备：Claude Code、Gemini CLI 或 ChatGPT 的 Codex CLI，用你自己的账号登录。

## 快速开始（让你的 AI 来装）
在一个空文件夹里打开 Claude Code、Gemini CLI 或 Codex，然后说：

> 克隆 https://github.com/EricCartman-2017/bugcity ，并按照里面的 AGENTS.md 帮我装好。

## 手动安装
```bash
git clone https://github.com/EricCartman-2017/bugcity bugcity && cd bugcity
python3 -m venv .venv && ./.venv/bin/pip install aiohttp
cp .env.example .env
./.venv/bin/python server.py      # 然后打开 http://127.0.0.1:7777
```
你还需要至少装好并登录一个 AI 命令行工具（见 AGENTS.md）。如果没有 Claude Code，应用会自动把工头和自动驾驶切换到 Gemini 或 Codex。

## 里面有什么
- **工位（Stations）**：`bots.json` 里的每一项都是一个运行命令的终端。点击房间即可打开它的实时终端。
- **工头（Foreman）**：和 AI 聊天，它可以启动、停止、检查你的工位。
- **自动驾驶（Autopilot）**：每个工位可设为 off（关）、advise（诊断错误，只读）或 fix（Claude 可以修改并重启）。
- **中枢（Hub）**：辅助代理（研究员、检查员、写手、DJ、建筑师），有每日调用上限。
- **建造者 / 熔炉（Builder / Forge）**：描述一个功能，AI 就会修改应用、检查，出错自动回滚，每次修改都能撤销。需要 Claude Code 或 Codex。
- **音乐、天气、昼夜、蜂巢**：这座城市会自己运转。

## 添加你自己的机器人
```json
{"name": "mybot", "label": "My Bot", "cwd": "~/code/mybot", "cmd": "python3 bot.py", "autostart": true, "autopilot": "advise"}
```
把它加到 `bots.json` 的 `bots` 里，然后点 **Reload config**。

## 系统要求
macOS 或 Linux（Windows 请用 WSL），Python 3.9+，git。

## 安全
应用只监听 127.0.0.1。里面的 AI 代理被规定不得下单交易、不得碰任何密钥或凭证、不得删除文件（见 CLAUDE.md），它启动的 Claude Code 会话也屏蔽了券商下单工具。你的 `.env` 永远不会被提交。

## 许可证
MIT
