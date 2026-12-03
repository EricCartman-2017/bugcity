<h1 align="center">BUGCITY</h1>

<p align="center"><img src="assets/banner.gif" alt="BUGCITY 实机画面：LUMA 和广告牌" width="100%"></p>

<p align="center"><b>你的机器人从不睡觉。你的虫子会。</b></p>

<p align="center">
<a href="README.md">English</a> · <a href="README.zh-CN.md">中文</a> ·
<img src="https://img.shields.io/badge/runs-100%25%20local-21f0ff?style=flat-square" alt="完全本地运行">
<img src="https://img.shields.io/badge/AI-Claude%20%7C%20Gemini%20%7C%20ChatGPT-ff2bd6?style=flat-square" alt="Claude、Gemini 或 ChatGPT">
<img src="https://img.shields.io/badge/license-MIT-ffd166?style=flat-square" alt="MIT 许可证">
</p>

---

凌晨三点。你的爬虫在第四次重试，Discord 机器人刚刚甩出一串报错，某个定时任务正在悄悄挂掉。

在 **BUGCITY 虫城**里，你不用看日志，往窗外看就行。

你运行的每个机器人都会变成一座雨夜霓虹城市里的一台机器，由一只有名字、有造型、有脾气的虫子操作。机器人忙的时候，虫子在埋头敲打；报错时，房间闪红光；崩溃了，会立起一块墓碑。到了晚上，虫子们下班回“蜂巢”公寓睡觉，只有 AI 工头还醒着，盯着全城，随时重启坏掉的东西，并告诉你原因。全息偶像 LUMA 在天际线上空起舞，楼顶的广告牌向虫子们推销新外壳和能量饮料。

然后你打开熔炉，输入“在楼顶加一座天气塔”，城市就会自己把它建出来。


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

---

作者：[@EricCartman-2017](https://github.com/EricCartman-2017)。欢迎点星和提 issue。
