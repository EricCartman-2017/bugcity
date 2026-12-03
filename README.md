<h1 align="center">BUGCITY</h1>

<p align="center"><img src="assets/banner.gif" alt="BUGCITY running: the real city with LUMA and the billboards" width="100%"></p>

<p align="center"><b>Your bots never sleep. Your bugs do.</b></p>

<p align="center">
<a href="README.md">English</a> · <a href="README.zh-CN.md">中文</a> ·
<img src="https://img.shields.io/badge/runs-100%25%20local-21f0ff?style=flat-square" alt="runs 100% local">
<img src="https://img.shields.io/badge/AI-Claude%20%7C%20Gemini%20%7C%20ChatGPT-ff2bd6?style=flat-square" alt="Claude, Gemini or ChatGPT">
<img src="https://img.shields.io/badge/license-MIT-ffd166?style=flat-square" alt="MIT license">
</p>

---

It's 3 AM. Your scraper is on its fourth retry, your Discord bot just threw a stack trace, and somewhere a cron job is quietly dying.

In **BUGCITY**, you don't read logs. You look out the window.

Every bot you run becomes a machine in a rain-soaked neon city, worked by a bug with its own name, look and attitude. When a bot is busy, its bug hammers away. When it errors, the room flashes red. When it crashes, there's a gravestone. At night the bugs clock out and go home to their apartments in the Hive, and an AI Foreman stays up, watching, ready to restart what broke and tell you why. Above it all, LUMA, the city's hologram idol, dances over the skyline while the billboards sell bugs new shells and energy drinks.

Then you open the Forge, type *"add a weather tower on the roof"*, and the city builds it for you.

Runs only on your own computer (http://127.0.0.1:7777). Bring your own AI: Claude Code, Gemini CLI or ChatGPT's Codex CLI,
signed in with your own account.

## Quick start (let your AI do it)
Open Claude Code, Gemini CLI or Codex in an empty folder and say:

> Clone https://github.com/EricCartman-2017/bugcity and set it up for me by following its AGENTS.md.

## Manual start
```bash
git clone https://github.com/EricCartman-2017/bugcity bugcity && cd bugcity
python3 -m venv .venv && ./.venv/bin/pip install aiohttp
cp .env.example .env
./.venv/bin/python server.py      # then open http://127.0.0.1:7777
```
You also need at least one AI CLI installed and signed in (see AGENTS.md). Without Claude Code, the app switches
the Foreman and autopilot to Gemini or Codex automatically.

## What's inside
- **Stations** — each entry in `bots.json` is a terminal running a command. Click a room to open its live terminal.
- **Foreman** — chat with an AI that can start, stop and inspect your stations.
- **Autopilot** — per station: off, advise (diagnoses errors, read-only) or fix (Claude can edit and restart).
- **Hub** — helper agents (Researcher, Checker, Writer, DJ, Architect) with daily call limits.
- **Builder / the Forge** — describe a feature; an AI edits the app, checks it, and rolls back if it breaks. Every build can be undone. Needs Claude Code or Codex.
- **Music, weather, day/night, the Hive** — the city lives on its own.

## Add your own bot
```json
{"name": "mybot", "label": "My Bot", "cwd": "~/code/mybot", "cmd": "python3 bot.py", "autostart": true, "autopilot": "advise"}
```
Add it to `bots` in `bots.json`, then click **Reload config**.

## Safety
The app listens on 127.0.0.1 only. AI agents inside it are told never to place trades, touch credentials or delete files
(see CLAUDE.md), and Claude Code sessions it starts have broker order tools blocked. Your `.env` is never committed.

---

Made by [@EricCartman-2017](https://github.com/EricCartman-2017). Stars and issues welcome.
