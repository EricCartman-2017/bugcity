#!/usr/bin/env python3
"""Bot Dungeon desktop window.

Starts the deck engine in the background (if it isn't already running) and shows
the dungeon in its own native Mac window, not a browser. Closing the window
leaves the engine and your bots running, so monitoring and notifications continue.
Use "Quit all" inside the window to shut everything down.
"""
import os, signal, subprocess, sys, time, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
PORT = int(os.environ.get("BOTDECK_PORT", "7777"))
URL = f"http://127.0.0.1:{PORT}"


def engine_up():
    try:
        urllib.request.urlopen(URL + "/api/bots", timeout=1)
        return True
    except Exception:
        return False


def start_engine():
    log = open(HERE / "botdeck.log", "ab")
    p = subprocess.Popen([sys.executable, str(HERE / "server.py")], cwd=HERE,
                         stdout=log, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL,
                         start_new_session=True)  # survives the window closing
    for _ in range(150):
        if engine_up():
            return True
        if p.poll() is not None:
            return False
        time.sleep(0.1)
    return engine_up()


def main():
    import webview
    if not engine_up() and not start_engine():
        subprocess.run(["osascript", "-e",
                        'display alert "Bot Dungeon could not start" message "Check botdeck.log in the botdeck folder."'])
        return
    webview.create_window("Bot Dungeon", URL, width=1440, height=900, min_size=(900, 600),
                          background_color="#0d0a14", text_select=True)
    webview.start()


if __name__ == "__main__":
    main()
