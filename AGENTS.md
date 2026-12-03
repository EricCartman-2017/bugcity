# Setting up BUGCITY (instructions for an AI assistant)

You are helping someone install and run BUGCITY on their own computer. Do the steps yourself in their terminal,
explain each in one plain sentence, and only stop for things they must do by hand (signing in to an AI account).

## Requirements
- macOS or Linux (it uses real terminals via pty; Windows: use WSL).
- Python 3.9+ and git. On macOS, `xcode-select --install` if git/python3 are missing.
- At least ONE AI command-line tool, signed in with the person's own account:
  - Claude Code:  `curl -fsSL https://claude.ai/install.sh | bash`, then run `claude` and type `/login`
  - Gemini CLI (free tier):  `npm install -g @google/gemini-cli`, then run `gemini` and sign in with Google
  - Codex CLI (ChatGPT):  `npm install -g @openai/codex`, then `codex login`
  Node.js is needed for Gemini/Codex (`brew install node` on macOS). Ask which one they have; install just that one.

## Install
1. `git clone https://github.com/EricCartman-2017/bugcity bugcity && cd bugcity`
2. `python3 -m venv .venv && ./.venv/bin/pip install aiohttp`
3. `cp .env.example .env` (leave values blank unless the person gives you a key; let them paste it in themselves).
4. Pick models in bots.json → "models" to match the AI they have:
   - Claude:  {"autopilot": "claude:haiku", "foreman": "claude:sonnet", "builder": "claude:sonnet"}
   - Gemini only:  {"autopilot": "gemini:gemini-2.5-flash", "foreman": "gemini:gemini-2.5-flash"}
   - ChatGPT only:  {"autopilot": "codex", "foreman": "codex"}
   Gemini/ChatGPT run read-only for the autopilot. The Builder (the app editing itself) needs Claude Code or Codex.
   If they don't have Claude, change the "@claude" stations in bots.json to `"cmd": "gemini"` or `"cmd": "codex"`.

## Run
- `./.venv/bin/python server.py` then open http://127.0.0.1:7777  (macOS: double-click "Start BotDeck.command").
- Port in use? `BOTDECK_PORT=7788 ./.venv/bin/python server.py`.
- Check it's up: `curl -s http://127.0.0.1:7777/api/bots | head -c 300`.

## Make it theirs
- Add a bot: a new entry in bots.json with a cmd and cwd, then "Reload config" in the app (or ask the Builder).
- Replace the "Example Bot" with their own script.
- Edit architect/owner_mind.md to describe how they want their city to look and behave.

## Don't
- Don't commit .env or anything listed in .gitignore.
- Follow the hard rules in CLAUDE.md (no orders, no credentials, no deleting files).
