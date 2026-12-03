#!/bin/zsh
# Double-click to open the Bot Dungeon at http://127.0.0.1:7777
cd "$(dirname "$0")"
if [ ! -x .venv/bin/python ]; then
  echo "First run: setting up (about 20s)..."
  python3 -m venv .venv || { echo "python3 not found"; read; exit 1; }
fi
./.venv/bin/python -c 'import aiohttp' 2>/dev/null || ./.venv/bin/pip install -q aiohttp
if curl -s -o /dev/null http://127.0.0.1:7777/api/bots; then
  echo "Deck already running, opening it."; open http://127.0.0.1:7777; exit 0
fi
( sleep 1.5; open http://127.0.0.1:7777 ) &
./.venv/bin/python server.py
