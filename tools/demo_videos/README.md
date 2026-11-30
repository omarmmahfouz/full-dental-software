# The tablet demo videos

Videos of the Cairo Implant Academy on a tablet, with a finger showing every tap and captions in English and Arabic.
They are made from the real system running on a throw-away sample copy, so they can be made again after each round
of changes. There are two (1920×1080, 30 frames a second, each under 5 minutes):

1. **The demo case** (`scenes.js`, about 4 minutes): one patient from the first phone call to the implant. Parts:
   `1-login`, `2-booking`, `3-reception`, `4-exam`, `5-surgery`, `6-checkout`, `7-academy`, `8-owner`.
2. **Finders and filters** (`finders.js`, about 5 minutes): every finder and every filter, as the head of CIA.
   Parts: `1-tabs`, `2-quick` (ready searches, status chips), `3-filters` (the six parts of the implant finder),
   `4-stats` (the numbers, by procedure, the prostheses, grouping by one key then a second), `5-send` (save a
   search, Excel, send the patients to the reception, and the secretary's *Calls today*), `6-plans` (the two plan
   finders), `7-restorative`, `8-complications`.

Each comes out as `full.mp4` (a title, the 8 parts, an end card) and one short video per part.

## What is needed
- The project's `.venv` (as for the trial).
- Node with Playwright and its Chromium (`npm i playwright` then `npx playwright install chromium`).
- Python with Pillow (with Arabic shaping, "raqm") and `fonttools` (`pip install pillow fonttools brotli`).
- `ffmpeg` on the PATH.

## Making them
Run from the project folder. Everything goes into `VIDEO_WORK` (default `/tmp/cia-video`), never into `data/`.
`VIDEO_TZ` must be a time zone where it is now about 10–11 in the morning, so the clinic's day looks real
(for example `Asia/Karachi` at 6 UTC, `Africa/Cairo` at 8 UTC).

```bash
export VIDEO_WORK=/tmp/cia-video VIDEO_TZ=Asia/Karachi
sh tools/demo_videos/reset.sh
```
```bash
(. tools/demo_videos/env.sh && .venv/bin/python manage.py runserver 127.0.0.1:8000 --noreload) &
```
```bash
node tools/demo_videos/scenes.js $VIDEO_WORK/rec
```
```bash
python3 tools/demo_videos/compose.py $VIDEO_WORK/rec $VIDEO_WORK/out
```
The finders video, on the same copy after `scenes.js` (its searches then find the demo patient's two implants):
```bash
node tools/demo_videos/finders.js $VIDEO_WORK/recf
```
```bash
STORY=finders python3 tools/demo_videos/compose.py $VIDEO_WORK/recf $VIDEO_WORK/outf
```

- `reset.sh` makes a fresh sample copy (the sample data, a strong password for every login so no warning
  banner shows, the hints off). Stop the server before running it again.
- `scenes.js` records the 8 parts in order (about 5 minutes). The parts pass the new patient to each other, so to
  record one part again, reset the copy and record them all.
- `compose.py` puts the screens in a tablet frame, draws the finger and the captions, adds a soft click on each
  tap and cuts the short videos (about 4 minutes). `PREVIEW="6,40,95"` writes those moments as pictures instead.

## Changing the story
- The steps and the captions are in `scenes.js` and `finders.js` (each caption is
  `await s.caption("English", "عربي")` and stays at least 4 seconds, longer for a long one; `await s.read()` keeps the
  screen still until the caption on it has been read). `s.tap(...)`, `s.type(...)`, `s.choose(...)`, `s.pick(...)`
  (several lines of a list) and `s.bring(...)` show the finger; `nav: true` on a tap that opens another page.
- The chapter names (English and Arabic), the title and the end cards are in `compose.py` (`STORIES`); a long
  caption gets smaller letters by itself.
- A page that changed its buttons or words may stop a part: the error names the button it waited for.

## Limits
- There is no voice: the captions carry the story (a voice can be added over `full.mp4` in any video editor).
- The tablet is a browser at a tablet's size (1180×820, touch on), not a real tablet; the screen is recorded as the
  browser draws it, so the on-screen keyboard and the lists that open from a box (the phone's own pickers) do not
  appear: the value simply changes.
- WhatsApp is not opened in the videos (it would open the real WhatsApp).
