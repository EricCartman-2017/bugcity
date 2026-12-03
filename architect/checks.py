"""The Architect's behavior checks: small, read-only tests of how the city is actually behaving.

Each check gets `ctx` (plain dicts read from live state; never changed here) and returns a list of findings:
  {"id": str, "kind": "fix"|"logic"|"feature"|"life", "text": one plain sentence of evidence}
ctx keys:
  snap      latest page snapshot posted by the browser (view, music key/mode, busy counts, dancers, sleepers, homes...) or {}
  snap_age  seconds since that snapshot (None if never)
  bots      [{name, group, state, running, autostart, since}]  `since` = seconds the station has been in this state
  zones     {group: number of stations}
  hub       [{name, mode, idle_for}] Hub agent bugs (idle_for in seconds, may be None)
  errors    [{msg, src, count, last}] page errors
  clicks    {control: count}
  mism      {"music": n, "sky": n} how many snapshots in a row looked wrong (kept by the server)
  now       time.time()
Add a check by writing a function and putting it in CHECKS. A crashing check is skipped, never fatal.
"""


def music_working(ctx):
    s = ctx.get("snap") or {}
    if s.get("busy_here") and s.get("view") not in (None, "city") and s.get("md") == "idle" and ctx["mism"].get("music", 0) >= 3:
        return [{"id": "music-working", "kind": "fix",
                 "text": "In %s a station is working but the place's music is still in IDLE mode (%d snapshots in a row)." % (s.get("view"), ctx["mism"]["music"])}]
    return []


def sky_party(ctx):
    s = ctx.get("snap") or {}
    if s.get("view") == "SKY DECK" and s.get("dancers", 0) >= 2 and (s.get("key") != "sky" or s.get("md") == "idle") and ctx["mism"].get("sky", 0) >= 3:
        return [{"id": "sky-party", "kind": "fix",
                 "text": "%d bugs are dancing on the Sky Deck but the party mix is not playing (key %s, mode %s)." % (s.get("dancers"), s.get("key"), s.get("md"))}]
    return []


def stuck_bugs(ctx):
    out = []
    for b in ctx.get("bots", []):
        h = (b.get("since") or 0) / 3600.0
        if b.get("state") in ("alert", "dead") and h >= 2:
            out.append({"id": "stuck-" + b["name"], "kind": "fix", "text": "%s has been in %s for %.1f hours." % (b["name"], b["state"], h)})
        elif b.get("state") == "working" and h >= 4:
            out.append({"id": "longwork-" + b["name"], "kind": "logic", "text": "%s has shown 'working' for %.1f hours without a break (stuck?)." % (b["name"], h)})
        elif b.get("autostart") and not b.get("running") and h >= 6:
            out.append({"id": "asleep-" + b["name"], "kind": "logic", "text": "%s should autostart but has been stopped for %.1f hours." % (b["name"], h)})
    for a in ctx.get("hub", []):
        if a.get("idle_for") and a["idle_for"] >= 86400 * 3:
            out.append({"id": "hubidle-" + a["name"], "kind": "life", "text": "Hub bug %s has not worked for %d days." % (a["name"], a["idle_for"] // 86400)})
    return out[:4]


def empty_or_unreachable(ctx):
    out = []
    for g, n in (ctx.get("zones") or {}).items():
        if n == 0:
            out.append({"id": "empty-" + g, "kind": "logic", "text": "The building '%s' has no stations: an empty place." % g})
    unused = [k for k, v in (ctx.get("clicks") or {}).items() if v == 0]
    if len(unused) >= 8:
        out.append({"id": "unused-ctl", "kind": "logic", "text": "%d controls were never clicked (e.g. %s): maybe unreachable or not useful." % (len(unused), ", ".join(unused[:4]))})
    return out


def page_errors(ctx):
    rec = [e for e in ctx.get("errors", []) if ctx["now"] - e.get("last", 0) < 86400]
    if rec:
        e = max(rec, key=lambda x: x.get("count", 0))
        return [{"id": "page-errors", "kind": "fix", "text": "The page threw %d errors in a day; most often '%s' (%s)." % (sum(x.get("count", 0) for x in rec), e["msg"][:90], e.get("src", ""))}]
    return []


def sleeping_at_desks(ctx):
    s = ctx.get("snap") or {}
    if s.get("night") and s.get("homes", 0) and s.get("sleep_desk", 0):
        return [{"id": "sleep-desk", "kind": "life", "text": "%d bugs are sleeping at their desks at night although they have burrow homes." % s["sleep_desk"]}]
    if s.get("night") and not s.get("homes", 0) and s.get("sleep_desk", 0) >= 2:
        return [{"id": "no-homes", "kind": "life", "text": "%d bugs sleep at their desks at night: they have no homes." % s["sleep_desk"]}]
    return []


def lonely_city(ctx):
    s = ctx.get("snap") or {}
    if s.get("view") == "city" and s.get("visible_bugs", 9) <= 1 and not s.get("night"):
        return [{"id": "quiet-city", "kind": "life", "text": "Only %d bugs are out in the city by day: the streets feel empty." % s.get("visible_bugs", 0)}]
    return []


CHECKS = [music_working, sky_party, stuck_bugs, empty_or_unreachable, page_errors, sleeping_at_desks, lonely_city]


def run_all(ctx):
    out = []
    for fn in CHECKS:
        try:
            out += fn(ctx) or []
        except Exception:
            continue
    return out
