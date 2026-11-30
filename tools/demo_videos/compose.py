"""Put the recorded tablet screens into finished videos (1920x1080, 30 fps).

    python tools/demo_videos/compose.py REC_DIR OUT_DIR

REC_DIR holds what scenes.js recorded (one folder per chapter, one per segment, each with frames/ and
events.json). The screen sits in a tablet frame on the right; the captions (English, then Arabic), the
chapter and the progress are on the left; each tap shows a finger dot and a ripple, with a soft click.
Writes OUT_DIR/full.mp4 (title, every chapter, end) and OUT_DIR/<chapter>.mp4 for each chapter.
STORY=demo (scenes.js, the default) or STORY=finders (finders.js) picks the chapter names and the title cards.
"""
import bisect
import json
import math
import os
import struct
import subprocess
import sys
import wave
from functools import lru_cache

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
FONTS = os.path.join(os.environ.get("VIDEO_WORK", "/tmp/cia-video"), "fonts")
INTER = "/usr/share/fonts/opentype/inter"
FPS = 30
W, H = 1920, 1080
SW, SH = 1180, 820                      # the tablet's screen (CSS pixels = frame pixels)
BEZEL = 24
BX, BY = W - (SW + 2 * BEZEL) - 52, (H - (SH + 2 * BEZEL)) // 2
SX, SY = BX + BEZEL, BY + BEZEL
PX, PW = 64, BX - 64 - 44               # the panel on the left
FADE = 0.3                              # caption and screen cross-fades

LIME = (176, 207, 99)
SOFT = (214, 232, 178)
WHITE = (255, 255, 255)
MUTED = (160, 176, 150)

STORIES = {
    "demo": {
        "chapters": [
            ("1-login", "Log in by touch", "الدخول باللمس"),
            ("2-booking", "The first call and the booking", "أول مكالمة والحجز"),
            ("3-reception", "The reception board", "شاشة الاستقبال"),
            ("4-exam", "The dentist: examination, chart and plan", "الطبيب: الكشف والشارت والخطة"),
            ("5-surgery", "Implant surgery, prescription, instructions", "العملية والروشتة والتعليمات"),
            ("6-checkout", "The bill, the checkout, the payment", "الفاتورة والخروج والدفع"),
            ("7-academy", "The academy: grades, candidates, installments", "الأكاديمية: التقييم والدارسين والأقساط"),
            ("8-owner", "The owner", "المدير"),
        ],
        "subtitle": "The dental system on a tablet",
        "title": ("The dental system on a tablet: a demo case, from the first call to the implant",
                  "النظام على التابلت: حالة تجريبية من أول مكالمة لحد الزرعة"),
        "end": ("Reception · Dentists · Surgery · Academy · Owner — all by touch",
                "الاستقبال · الأطباء · العمليات · الأكاديمية · المدير — كله باللمس"),
    },
    "finders": {
        "chapters": [
            ("1-tabs", "The five finders", "صفحات البحث الخمسة"),
            ("2-quick", "Implant cases: ready searches", "حالات الزرع: بحث جاهز"),
            ("3-filters", "Every filter, part by part", "كل الفلاتر، جزء جزء"),
            ("4-stats", "Statistics and grouping", "الإحصائيات والتجميع"),
            ("5-send", "Save, Excel, send to the reception", "الحفظ، إكسل، والإرسال للاستقبال"),
            ("6-plans", "The treatment plan finders", "بحث خطط العلاج"),
            ("7-restorative", "Restorative cases and statistics", "حالات التركيبات وإحصائياتها"),
            ("8-complications", "Implant complications", "مضاعفات الزرع"),
        ],
        "subtitle": "Finders and filters",
        "title": ("Finders and filters: every case, every number, in a few taps",
                  "البحث والفلاتر: كل حالة وكل رقم في كام ضغطة"),
        "end": ("Plans · Implant cases · Restorative cases · Complications · Excel · Calls",
                "الخطط · حالات الزرع · التركيبات · المضاعفات · إكسل · المكالمات"),
    },
}
STORY = STORIES[os.environ.get("STORY", "demo")]
CHAPTERS = STORY["chapters"]


def ensure_fonts():
    """Cairo from static/vendor, its Arabic and Latin halves joined (the Arabic half has no ':' or '.')."""
    os.makedirs(FONTS, exist_ok=True)
    for weight in (600, 700):
        out = os.path.join(FONTS, f"cairo-{weight}.ttf")
        if os.path.exists(out):
            continue
        from fontTools.merge import Merger
        from fontTools.ttLib import TTFont

        parts = []
        for script in ("arabic", "latin"):
            f = TTFont(os.path.join(REPO, f"static/vendor/cairo/files/cairo-{script}-{weight}-normal.woff2"))
            f.flavor = None
            parts.append(os.path.join(FONTS, f"cairo-{script}-{weight}.ttf"))
            f.save(parts[-1])
        Merger().merge(parts).save(out)


@lru_cache(maxsize=None)
def font(name, size):
    paths = {
        "inter": "Inter-Regular.otf", "inter-medium": "Inter-Medium.otf",
        "inter-semibold": "Inter-SemiBold.otf", "inter-bold": "Inter-Bold.otf",
    }
    if name in paths and os.path.exists(os.path.join(INTER, paths[name])):
        return ImageFont.truetype(os.path.join(INTER, paths[name]), size)
    weight = 700 if name.endswith("bold") else 600  # no Inter: Cairo writes the English too
    return ImageFont.truetype(os.path.join(FONTS, f"cairo-{weight}.ttf"), size, layout_engine=ImageFont.Layout.RAQM)


def wrap(draw, text, fnt, width, **kw):
    words, lines, line = text.split(), [], ""
    for word in words:
        trial = (line + " " + word).strip()
        if draw.textlength(trial, font=fnt, **kw) <= width or not line:
            line = trial
        else:
            lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines


# ---------------------------------------------------------------- the still parts
def background():
    small = Image.new("RGB", (192, 108))
    top, bottom = (35, 49, 24), (12, 18, 9)
    px = small.load()
    for y in range(108):
        k = y / 108
        for x in range(192):
            d = math.hypot((x - 192 * 0.3) / 192, (y - 108 * 0.35) / 108)
            g = max(0.0, 1 - d * 1.4)
            px[x, y] = tuple(int(top[i] * (1 - k) + bottom[i] * k + 18 * g) for i in range(3))
    img = small.resize((W, H), Image.BICUBIC)
    draw = ImageDraw.Draw(img)
    # the tablet: a shadow, the body, a thin edge and the camera
    shadow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle((BX + 10, BY + 22, BX + SW + 2 * BEZEL + 10, BY + SH + 2 * BEZEL + 22),
                                             radius=48, fill=170)
    shadow = shadow.filter(ImageFilter.GaussianBlur(26))
    img.paste((0, 0, 0), (0, 0), shadow)
    draw.rounded_rectangle((BX, BY, BX + SW + 2 * BEZEL, BY + SH + 2 * BEZEL), radius=46, fill=(16, 17, 16),
                           outline=(58, 62, 56), width=2)
    draw.ellipse((BX + BEZEL + SW // 2 - 5, BY + 8, BX + BEZEL + SW // 2 + 5, BY + 18), fill=(38, 42, 40))
    # the panel's head: the logo and the name
    logo = Image.open(os.path.join(REPO, "static/img/cia-logo.png")).convert("RGBA")
    logo = logo.resize((int(logo.width * 150 / logo.height * 0.62), int(150 * 0.62)), Image.LANCZOS)
    card = Image.new("RGBA", (logo.width + 36, logo.height + 28), (0, 0, 0, 0))
    ImageDraw.Draw(card).rounded_rectangle((0, 0, card.width - 1, card.height - 1), radius=18, fill=(255, 255, 255, 245))
    card.alpha_composite(logo, (18, 14))
    img.paste(card, (PX, 92), card)
    draw.text((PX, 92 + card.height + 22), "Cairo Implant Academy", font=font("inter-bold", 34), fill=WHITE)
    draw.text((PX, 92 + card.height + 66), STORY["subtitle"], font=font("inter-medium", 22), fill=MUTED)
    draw.text((PX, H - 62), "Sample data — not real patients", font=font("inter", 17), fill=(120, 134, 112))
    return img


SCREEN_MASK = Image.new("L", (SW, SH), 0)
ImageDraw.Draw(SCREEN_MASK).rounded_rectangle((0, 0, SW - 1, SH - 1), radius=22, fill=255)

CHAPTER_TOP = 360


def chapter_label(i):
    """The chapter's number and name, and the progress bar at the bottom of the panel."""
    img = Image.new("RGBA", (PW, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    _, en, ar = CHAPTERS[i]
    d.text((0, CHAPTER_TOP), f"{i + 1:02d} / {len(CHAPTERS):02d}", font=font("inter-semibold", 20), fill=MUTED)
    y = CHAPTER_TOP + 30
    for line in wrap(d, en, font("inter-bold", 30), PW):
        d.text((0, y), line, font=font("inter-bold", 30), fill=LIME)
        y += 38
    d.text((PW, y + 4), ar, font=font("cairo-bold", 25), fill=LIME, anchor="ra", direction="rtl", language="ar")
    d.rounded_rectangle((0, y + 60, 56, y + 63), radius=2, fill=(108, 130, 66))
    # progress
    gap, n = 8, len(CHAPTERS)
    seg = (PW - gap * (n - 1)) / n
    for k in range(n):
        x = int(k * (seg + gap))
        color = LIME if k == i else ((108, 130, 66) if k < i else (52, 64, 44))
        d.rounded_rectangle((x, H - 112, int(x + seg), H - 104), radius=4, fill=color)
    return img, y + 88


@lru_cache(maxsize=64)
def caption_image(en, ar, top):
    room = H - top - 140
    img = Image.new("RGBA", (PW, room), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for scale in (1.0, 0.9, 0.82, 0.75):  # a long caption gets smaller letters so it never reaches the bar
        f_en, f_ar = font("inter-semibold", round(34 * scale)), font("cairo", round(30 * scale))
        en_lines = wrap(d, en, f_en, PW)
        ar_lines = wrap(d, ar, f_ar, PW, direction="rtl", language="ar")
        step_en, step_ar = round(44 * scale), round(50 * scale)
        if len(en_lines) * step_en + 16 + len(ar_lines) * step_ar <= room:
            break
    y = 0
    for line in en_lines:
        d.text((0, y), line, font=f_en, fill=WHITE)
        y += step_en
    y += 16
    for line in ar_lines:
        d.text((PW, y), line, font=f_ar, fill=SOFT, anchor="ra", direction="rtl", language="ar")
        y += step_ar
    return img


def with_alpha(img, k):
    if k >= 1:
        return img
    out = img.copy()
    out.putalpha(img.getchannel("A").point(lambda a: int(a * k)))
    return out


def card(lines, sub=None):
    """A full-screen title card."""
    img = Image.new("RGB", (W, H), (14, 20, 10))
    d = ImageDraw.Draw(img)
    logo = Image.open(os.path.join(REPO, "static/img/cia-logo.png")).convert("RGBA")
    logo = logo.resize((int(logo.width * 170 / logo.height), 170), Image.LANCZOS)
    box = Image.new("RGBA", (logo.width + 60, logo.height + 44), (0, 0, 0, 0))
    ImageDraw.Draw(box).rounded_rectangle((0, 0, box.width - 1, box.height - 1), radius=26, fill=(255, 255, 255, 250))
    box.alpha_composite(logo, (30, 22))
    img.paste(box, ((W - box.width) // 2, 200), box)
    y = 200 + box.height + 60
    for text, fnt, color in lines:
        if fnt.startswith("cairo"):
            d.text((W // 2, y), text, font=font(fnt, 40), fill=color, anchor="ma", direction="rtl", language="ar")
            y += 70
        else:
            size = 56 if fnt == "inter-bold" else 32
            d.text((W // 2, y), text, font=font(fnt, size), fill=color, anchor="ma")
            y += size + 28
    if sub:
        d.text((W // 2, H - 90), sub, font=font("inter", 22), fill=(130, 146, 120), anchor="ma")
    return img


# ---------------------------------------------------------------- the recorded parts
class Clip:
    def __init__(self, folder, chapter):
        data = json.load(open(os.path.join(folder, "events.json")))
        self.folder, self.chapter = folder, chapter
        self.frames = data["frames"]
        self.times = [f["t"] for f in self.frames]
        ev = data["events"]
        self.t0 = next(e["t"] for e in ev if e["type"] == "start")
        self.duration = next(e["t"] for e in ev if e["type"] == "end") - self.t0
        self.events = [dict(e, t=e["t"] - self.t0) for e in ev]
        self.captions = [(e["t"], e["en"], e["ar"]) for e in self.events if e["type"] == "caption"]

    def frame_file(self, tau):
        k = max(0, bisect.bisect_right(self.times, self.t0 + tau) - 1)
        return os.path.join(self.folder, "frames", self.frames[k]["file"])

    def caption_at(self, tau):
        """(the caption shown, the one before it, how far the change has gone 0..1)"""
        now, before, k = None, None, 1.0
        for i, (t, en, ar) in enumerate(self.captions):
            if t <= tau + 0.05:
                before, now = now, (en, ar)
                k = min(1.0, (tau - t) / FADE)
        return now, before, k


@lru_cache(maxsize=8)
def load_screen(path):
    return Image.open(path).convert("RGB")


def draw_touch(canvas, clip, tau):
    """The finger: it comes (finger), presses (tap: a ripple), or drags (swipe)."""
    layer = None

    def dot(x, y, r, alpha, ring=None):
        nonlocal layer
        if layer is None:
            layer = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        if ring:
            rr, ra = ring
            d.ellipse((x - rr - 2, y - rr - 2, x + rr + 2, y + rr + 2), outline=(30, 45, 20, int(120 * ra)), width=2)
            d.ellipse((x - rr, y - rr, x + rr, y + rr), outline=(255, 255, 255, int(230 * ra)), width=4)
        if alpha > 0:
            d.ellipse((x - r - 4, y - r - 4, x + r + 4, y + r + 4), outline=(20, 30, 15, int(90 * alpha)), width=2)
            d.ellipse((x - r, y - r, x + r, y + r), fill=(40, 48, 36, int(95 * alpha)),
                      outline=(255, 255, 255, int(235 * alpha)), width=3)

    evs = clip.events
    for i, e in enumerate(evs):
        if e["type"] == "finger" and e["t"] <= tau < e["t"] + 0.45:
            k = (tau - e["t"]) / 0.38
            dot(e["x"], e["y"], 24 + 10 * max(0.0, 1 - k), min(1.0, k * 1.6))
        elif e["type"] == "tap" and e["t"] <= tau < e["t"] + 0.6:
            k = (tau - e["t"]) / 0.6
            alpha = 1.0 if k < 0.3 else max(0.0, 1 - (k - 0.3) / 0.7)
            dot(e["x"], e["y"], 20, alpha, ring=(20 + 40 * k, max(0.0, 1 - k)))
        elif e["type"] == "swipe" and e["t"] - 0.15 <= tau < e["t"] + e["dur"] + 0.25:
            k = min(1.0, max(0.0, (tau - e["t"]) / e["dur"]))
            ease = k * k * (3 - 2 * k)
            x = e["x1"] + (e["x2"] - e["x1"]) * ease
            y = e["y1"] + (e["y2"] - e["y1"]) * ease
            fade = min(1.0, (tau - e["t"] + 0.15) / 0.15, (e["t"] + e["dur"] + 0.25 - tau) / 0.25)
            for j in range(1, 6):  # a short trail
                kj = max(0.0, k - j * 0.05)
                ej = kj * kj * (3 - 2 * kj)
                tx = e["x1"] + (e["x2"] - e["x1"]) * ej
                ty = e["y1"] + (e["y2"] - e["y1"]) * ej
                dot(tx, ty, 20 - j * 2, fade * 0.25 * (1 - j / 6))
            dot(x, y, 22, fade)
    if layer is not None:
        canvas.paste(layer, (SX, SY), layer)


# ---------------------------------------------------------------- the timeline
def build(rec):
    """[(kind, payload, duration, chapter index)]"""
    items = [("card", "title", 3.5, None)]
    for i, (key, _, _) in enumerate(CHAPTERS):
        folder = os.path.join(rec, key)
        if not os.path.isdir(folder):
            continue
        for seg in sorted(os.listdir(folder)):
            clip = Clip(os.path.join(folder, seg), i)
            items.append(("clip", clip, clip.duration, i))
    items.append(("card", "end", 4.0, None))
    return items


def render(rec, out):
    os.makedirs(out, exist_ok=True)
    ensure_fonts()
    items = build(rec)
    bg = background()
    cards = {
        "title": card([
            ("Cairo Implant Academy", "inter-bold", WHITE),
            (STORY["title"][0], "inter-medium", SOFT),
            (STORY["title"][1], "cairo", LIME),
        ], "Sample data — not real patients"),
        "end": card([
            ("Cairo Implant Academy", "inter-bold", WHITE),
            (STORY["end"][0], "inter-medium", SOFT),
            (STORY["end"][1], "cairo", LIME),
        ], "Runs on the clinic's own server: no cloud, works without internet"),
    }
    labels = {i: chapter_label(i) for i in range(len(CHAPTERS))}
    total = sum(it[2] for it in items)
    nframes = int(total * FPS)
    print(f"{len(items)} parts, {total:.1f} s, {nframes} frames")

    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "19",
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", os.path.join(out, "video-only.mp4")]
    preview = [float(x) for x in os.environ.get("PREVIEW", "").split(",") if x]
    if preview:
        class Sink:
            def __init__(self):
                self.n = 0
                self.stdin = self
            def write(self, data):
                t = self.n / FPS
                if any(abs(t - p) < 0.5 / FPS for p in preview):
                    Image.frombytes("RGB", (W, H), data).save(os.path.join(out, f"preview-{t:07.2f}.png"))
                self.n += 1
            def close(self):
                pass
            def wait(self):
                pass
        ff = Sink()
        nframes = int((max(preview) + 0.1) * FPS)
    else:
        ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    starts, acc = [], 0.0
    for it in items:
        starts.append(acc)
        acc += it[2]
    marks = []          # (chapter index, start, end) in the full video
    taps = []           # click times
    for it, st in zip(items, starts):
        if it[0] == "clip":
            taps += [st + e["t"] for e in it[1].events if e["type"] == "tap"]
            if marks and marks[-1][0] == it[3]:
                marks[-1][2] = st + it[2]
            else:  # a chapter alone starts after the cross-fade from the chapter before
                after_clip = len(marks) > 0
                marks.append([it[3], st + (FADE if after_clip else 0), st + it[2]])

    prev_screen = None
    idx = 0
    for n in range(nframes):
        T = n / FPS
        while idx + 1 < len(items) and T >= starts[idx + 1]:
            if items[idx][0] == "clip":
                prev_screen = load_screen(items[idx][1].frame_file(items[idx][2]))
            idx += 1
        kind, payload, dur, chap = items[idx]
        tau = T - starts[idx]
        if kind == "card":
            frame = cards[payload]
            k = min(1.0, tau / 0.5, (dur - tau) / 0.5)
            if k < 1:
                frame = Image.blend(Image.new("RGB", (W, H), (0, 0, 0)), frame, max(0.0, k))
            ff.stdin.write(frame.tobytes())
            continue
        clip = payload
        frame = bg.copy()
        screen = load_screen(clip.frame_file(tau))
        if tau < FADE and prev_screen is not None:
            screen = Image.blend(prev_screen, screen, tau / FADE)
        frame.paste(screen, (SX, SY), SCREEN_MASK)
        draw_touch(frame, clip, tau)
        label, top = labels[chap]
        new_chapter = idx == 0 or items[idx - 1][0] != "clip" or items[idx - 1][3] != chap
        lk = min(1.0, tau / 0.5) if new_chapter else 1.0
        frame.paste(label, (PX, 0), with_alpha(label, lk) if lk < 1 else label)
        now, before, k = clip.caption_at(tau)
        if now:
            cap = caption_image(now[0], now[1], top)
            if k < 1 and before:
                old = caption_image(before[0], before[1], top)
                a = with_alpha(old, max(0.0, 1 - k * 2))
                frame.paste(a, (PX, top), a)
            c = with_alpha(cap, k)
            frame.paste(c, (PX, top + int((1 - k) * 12)), c)
        ff.stdin.write(frame.tobytes())
        if n % 300 == 0:
            print(f"  {T:6.1f} s", flush=True)
    ff.stdin.close()
    ff.wait()
    if preview:
        return

    # the clicks
    rate = 44100
    samples = [0.0] * int(total * rate + rate)
    click = [math.sin(2 * math.pi * 1700 * i / rate) * math.exp(-i / (rate * 0.006)) * 0.22 for i in range(int(rate * 0.03))]
    for t in taps:
        s = int(t * rate)
        for i, v in enumerate(click):
            if s + i < len(samples):
                samples[s + i] += v
    with wave.open(os.path.join(out, "clicks.wav"), "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v)) * 32000)) for v in samples))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(out, "video-only.mp4"), "-i",
                    os.path.join(out, "clicks.wav"), "-c:v", "copy", "-c:a", "aac", "-b:a", "96k", "-shortest",
                    "-movflags", "+faststart", os.path.join(out, "full.mp4")], check=True)
    json.dump([[CHAPTERS[c][0], s, e] for c, s, e in marks], open(os.path.join(out, "chapters.json"), "w"))
    print("full.mp4", f"{total:.1f} s")
    for key, s, e in [[CHAPTERS[c][0], s, e] for c, s, e in marks]:
        d = e - s
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{s:.3f}", "-i", os.path.join(out, "full.mp4"),
                        "-t", f"{d:.3f}", "-vf", f"fade=t=in:st=0:d=0.4,fade=t=out:st={d - 0.5:.3f}:d=0.5",
                        "-af", f"afade=t=out:st={d - 0.5:.3f}:d=0.5", "-c:v", "libx264", "-preset", "medium",
                        "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart",
                        os.path.join(out, f"{key}.mp4")], check=True)
        print(f"{key}.mp4", f"{d:.1f} s")


if __name__ == "__main__":
    render(sys.argv[1], sys.argv[2])
