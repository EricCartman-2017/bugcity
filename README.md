# BUGCITY

[English](README.md) | [中文](README.zh-CN.md)

A pixel-art cyberpunk city that runs your bots. Every bot or AI terminal is a machine in the city, worked by a bug
with its own look and personality. Bugs work their stations, go home to the Hive to sleep, and react when your
bots print errors or crash. You get live terminals, an AI Foreman you can chat with, autopilots that watch your bots,
helper agents, and a Builder that edits the app itself when you describe a feature.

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
