# My trading rules (Coach reads this file)
Paper ideas only. Not investment advice. Edit the numbers or delete a line to turn a rule off.
Line format:  - R<number> <key> = <value> -- what it means
Keys the Coach understands:
  max_risk_usd, paper_size, stop_required, no_opposite_same_session,
  max_trades_day, symbols, no_trades_before, no_trades_after (New York time, HH:MM),
  news_blackout_min, news_events, news_risk_min (see "News rules" below)

## Rules
- R1 max_risk_usd = 50 -- max risk per trade (entry minus stop, times paper size)
- R2 stop_required = yes -- every idea and every trade needs a stop
- R3 no_opposite_same_session = no -- calls AND puts allowed the same day
- R4 max_trades_day = 3 -- at most this many trades per day
- R5 symbols = SPY, QQQ -- only trade these (delete the line to allow anything)
- R6 no_trades_after = 15:55 -- trade until the market closes (last 5-min bar)
- R7 no_trades_before = 09:45 -- no new trades in the opening chop
- R8 paper_size = 10 -- the small size used in paper ideas (units/contracts)

## News rules
Edit or delete a line to change it. Scheduled events come from a free weekly calendar; add your own in news/events.txt ("2026-12-04 08:30 NFP", or "08:30 CPI" for today, New York time).
- R9 news_blackout_min = 10 -- no new paper entries within this many minutes before/after a high-impact scheduled event
- R10 news_events = CPI, FOMC, NFP -- which scheduled events count (delete the line to count every high-impact one)
- R11 news_risk_min = 15 -- a call made within this many minutes after a high-impact headline is tagged NEWS RISK (the Checker also reads this file and stamps each Leader call OK or CAUTION)

## Notes to self
Wait for the level to hold, do not chase.
