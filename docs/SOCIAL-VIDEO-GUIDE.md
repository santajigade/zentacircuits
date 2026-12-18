# Social video and LinkedIn post for each How It Works page

Owner's request, 18 Dec 2026: after each How It Works page goes live, make a social video of its animation in the
same style as the DC motor video, plus a LinkedIn post, every day. Model: docs/social/dc-motor.json.

## The video (house style)

1080x1350, 30 fps, about 51 s: the thumbnail as the first 0.4 s, 6 demos of 7.6 s each filmed from the real page,
then a 5 s end card, with an energetic royalty free electronic track made for the video (scripts/social/music.py).
Each demo has a numbered step badge, a two line headline with one highlighted word, a one line subtitle, the
ZentaCircuits brand row, the page URL and "Free · No signup" footer, and a visible cursor with click ripples that
operates the animation (moves, clicks, slider drags).

## How to make one

1. Write `docs/social/<slug>.json` (copy dc-motor.json for the shape):
   - `setup`: slider values to start from (`{ "set": "<data-k>", "value": n }`).
   - `thumb`: line1, line2 and the highlighted word (`grad`), 3 cards `[big word, small text]`.
   - `demos`: exactly 6, one idea each, in an order that tells the story (what it is, how it works inside, then what
     changes when you move each control, then one surprising fact). `h` = [line 1, line 2 start, highlighted word,
     line 2 end]; keep line 1 under 26 characters and line 2 under 22. `s` = one sentence under 58 characters.
   - `steps` per demo, times in seconds from the demo start (0 to 7.4): `move` to `{ "canvas": [fx, fy] }`
     (fractions of the animation canvas), `{ "sel": "<css selector>" }` or `{ "thumb": ["<slider key>", value] }`,
     with `dur`; `click` a selector; `drag` a slider `from` → `to` over `dur`. Every demo must visibly change
     something on screen, and every number a headline or subtitle states must match the page and its engine.
   - `end`: button text ("Open the <device> animation") and 3 benefits.
2. `npm run build` (the page must be live in dist), then `scripts/social/make-video.sh <slug>`. It films the page,
   makes the thumbnail and music and writes `/mnt/user-data/outputs/<slug>-how-it-works.mp4` and the thumbnail PNG.
   For a quick check first: `ONLY=test node scripts/social/film-hiw.mjs docs/social/<slug>.json /tmp/t` (after
   starting `npx astro preview --port 4340`).
3. Look at frames from every demo (about 3 s into each: frame 90, 318, 546, 774, 1002, 1230), the end card (1450)
   and the thumbnail: headline readable and not wrapping to a third line, cursor on the right control, the control's
   effect visible, nothing clipped. Fix the plan and re-run.

## LinkedIn post (owner's "Short and direct" format)

```
Just launched: <device> explained with a live animation you control.
No signup. No download.

1. <what you see inside>
2. <first control and its effect>
3. <second control and its effect>
4. <the surprising fact>

<one proof line: where the numbers come from>

Try it here: https://zentacircuits.com/how-it-works/<slug>/

<a closing question for engineers and students>

#Electronics #<Device> #EngineeringStudents #STEM
```

No emojis, no em or en dashes, humanized tone (humanize-writing skill), 4 hashtags, every number checked against the page.
