# Cyberpunk rooms — style reference

The idea: this is a cyberpunk society. Every bug's room is a tiny apartment and workspace inside a megastructure.
Draw each room like a **cutaway** (dollhouse cross-section, side view, 8-bit pixels). Draw nothing cozy or generic.

## The look (from his reference images)
- **Round porthole windows.** Big circular or arched windows with thick metal ring frames and cross bars. Behind them: rain, fog and far neon city lights.
- **Two levels in one room.** Lofts and mezzanines with a metal ladder or steep stairs. The bed is up in the loft and the work desk sits underneath it.
- **Desk battle-stations.** 2–4 monitors with glowing cyan/green UI, keyboards, coffee cups and cables pouring off the desk to the floor.
- **Light.** One harsh fluorescent tube on the ceiling, plus colored neon strips in magenta/pink, teal/cyan and amber/yellow along edges, shelves and the loft rail. Light pools show on the floor. Everything else is deep shadow.
- **Palette.** Dark steel and charcoal walls. Warm yellow/amber accents (one hot window or a yellow wall panel). Teal monitor glow. Pink/purple neon.
- **Clutter and grime.** Exposed pipes, ducts, vents, cable bundles, crates, a hanging laundry line, stickers and posters, a small plant in a jar, a beat-up couch or beanbag, stains, scuffed floor plates.
- **Lived in, the bug's own way.** The Architect first asks each room's own AI what it wants there (RESIDENT WISHES). A family photo goes in only if that bug asked for one. Others may want a plant, a trophy, a poster or a pet, or nothing personal at all.

## By job
The loft and window layout stays the same. The props change:
- **Trader:** candle-chart wall screens, order-tape printer, P&L ticker.
- **Researcher:** data stacks, string board, magnifier lamp.
- **Checker:** inspection bench, stamps, red REJECTED bin.
- **Writer:** typewriter and paper drifts.
- **DJ:** decks and speaker stacks.
- **Builder / Architect:** blueprints, tool racks, models.
- **Watch / tunnel:** radar scope, patch bay.
- **Shell:** green CRT server closet.

## Rules
- Visual only: static/js. Keep every click target, label, door and bug path.
- Bake the static props once. Animate only small bits: monitor flicker, neon buzz, rain on the window, a slow fan.
- **Keep the title band clear.** The top ~16 px of every room (the name plate and status) stays empty: no props, screens or signs there. The name plate is redrawn on top each frame anyway.
