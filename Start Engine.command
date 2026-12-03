#!/bin/zsh
# Starts the BUGWORKS engine in the background. The Bot Dungeon app runs this for you.
# If the engine won't come up (e.g. a Builder change broke it), it restores the last version that worked.
cd "$(dirname "$0")" || exit 1
up() { curl -s -m 1 -o /dev/null http://127.0.0.1:7777/api/bots; }
if up; then echo "Engine already running."; exit 0; fi
[ -x .venv/bin/python ] || python3 -m venv .venv
./.venv/bin/python -c 'import aiohttp' 2>/dev/null || ./.venv/bin/pip install -q aiohttp
launch() { nohup ./.venv/bin/python server.py >> botdeck.log 2>&1 & disown; }
launch
for i in {1..20}; do sleep 0.5; up && break; done
if ! up && [ -f .history/good/server.py ]; then
  echo "Engine did not start. Restoring the last version that worked…"
  mkdir -p .history/broken-$(date +%Y%m%d-%H%M%S)
  cp -p server.py index.html bots.json .history/broken-$(date +%Y%m%d-%H%M%S)/ 2>/dev/null
  cp -p .history/good/server.py .history/good/index.html .history/good/bots.json . 2>/dev/null
  launch
  for i in {1..20}; do sleep 0.5; up && break; done
  osascript -e 'display notification "A change broke the engine, so the last working version was restored." with title "BUGWORKS"'
fi
if up; then echo "BUGWORKS engine started in the background. You can close this window."; else echo "Engine failed to start. See botdeck.log"; fi
exit 0
