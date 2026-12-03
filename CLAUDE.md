# BUGCITY — context for any AI running inside this app

BUGCITY (a.k.a. BUGWORKS / Bot Dungeon) is a local dashboard that runs your bots and AI terminals and draws them
as a pixel-art cyberpunk city of bugs: each bot is a machine, the workers are bugs, they go home to the Hive at night.
It runs only on the owner's own computer at http://127.0.0.1:7777. The owner signs in to their own AI tools
(Claude Code, Gemini CLI or Codex CLI); this app never stores their logins.

New to this folder and asked to install or run it? Follow AGENTS.md.

## Files
- server.py — the engine (Python 3.9+, stdlib + aiohttp only). Runs stations in real terminals (pty), the Foreman chat,
  autopilot, Hub agents, Builder, music, city state.
- index.html + static/js/*.js + static/css — the city UI (plain scripts, shared globals, loaded in order from index.html).
- bots.json — the stations. Fields: name, label, color, group, floor, cwd ("@app" = this folder), cmd ("@claude" = a Claude
  Code terminal, blank = a plain shell), autostart, status_file, actions [{label, run, confirm}], autopilot (off|advise|fix),
  autopilot_check_min, note, kind (bot|builder). "models" picks the AI per job: provider:model, providers claude | gemini | codex.
- hub/agents/*.md — the Hub's helper agents (Researcher, Checker, Writer, DJ, Architect).
- architect/owner_mind.md — the owner's taste; the Architect follows it when it proposes city upgrades.
- coach/rules.md — optional trading-idea rules for the Coach (paper ideas only).
- .env — the owner's keys (never committed, never printed).

## Engine API (local only, http://127.0.0.1:7777)
GET  /api/bots                              all stations (state, last lines, autopilot verdicts)
POST /api/bots/<name>/start|stop|restart    control a station
POST /api/broadcast  {"bots":[..],"text":..} type into station terminals
POST /api/bots/<name>/ask {"question":..}   make the autopilot inspect a station
POST /api/build {"request": ...}            hand an app-feature request to the Builder (snapshots first, auto-rollback, undo)

## Hard rules
- Never place, modify or cancel any order (real or paper) through any broker tool, script or API.
- Never read out, log, move or change API keys, passwords, tokens or other credentials; never delete files.
- Never type passwords or payment details anywhere; ask the owner to do that part.
- Prefer small, reversible changes and say exactly what you changed.
