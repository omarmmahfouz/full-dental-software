// The recording side of the demo videos: a tablet-sized browser whose screen is recorded frame by frame
// (Chrome's screencast), while every tap, swipe and caption is written down with its time. compose.py
// then puts the frames in a tablet frame, draws the finger and writes the captions beside it.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const BASE = process.env.VIDEO_BASE || 'http://127.0.0.1:8000';
const PASSWORD = process.env.VIDEO_PASSWORD || 'Tablet#Cia2026';
const TZ = process.env.VIDEO_TZ || 'Asia/Karachi';
const VIEW = { width: 1180, height: 820 };       // an 11-inch tablet in landscape (under 1200 px: the bottom bar)
const DSF = 1;                                   // the screencast sends frames at the page's own size

const now = () => Date.now() / 1000;
const sleep = ms => new Promise(r => setTimeout(r, ms));

class Segment {
  // readCap: the longest a caption waits to be read (s); the long, detailed captions of finders.js need more.
  constructor(dir, { readCap = 5.8 } = {}) {
    this.dir = dir;
    this.readCap = readCap;
    this.events = [];
    this.frames = [];
  }

  async open(user, place = 'CIA', { login = true } = {}) {
    this.browser = await chromium.launch();
    this.ctx = await this.browser.newContext({
      viewport: VIEW, deviceScaleFactor: DSF, hasTouch: true, isMobile: false,
      timezoneId: TZ, locale: 'en-GB',
    });
    this.page = await this.ctx.newPage();
    this.page.setDefaultTimeout(20000);
    if (login) await this.login(user, place);
  }

  async login(user, place = 'CIA') {
    const p = this.page;
    await p.goto(`${BASE}/login/?place=${place}`);
    await p.fill('#id_username', user);
    await p.fill('#id_password', PASSWORD);
    await Promise.all([p.waitForNavigation(), p.click('form button.btn-primary')]);
  }

  async start(url) {
    if (url) await this.goto(url, { quiet: true });
    fs.mkdirSync(path.join(this.dir, 'frames'), { recursive: true });
    this.cdp = await this.ctx.newCDPSession(this.page);
    let n = 0;
    this.cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
      const name = `f${String(n++).padStart(6, '0')}.jpg`;
      fs.writeFileSync(path.join(this.dir, 'frames', name), Buffer.from(data, 'base64'));
      this.frames.push({ t: metadata.timestamp, file: name });
      try { await this.cdp.send('Page.screencastFrameAck', { sessionId }); } catch (e) { /* closing */ }
    });
    await this.cdp.send('Page.startScreencast', {
      format: 'jpeg', quality: 90, maxWidth: VIEW.width, maxHeight: VIEW.height, everyNthFrame: 1,
    });
    // A still page sends no frames: nudge it so the first frame is there at once.
    await this.page.evaluate(() => { document.body.style.outline = '0 solid transparent'; });
    await sleep(400);
    this.t0 = now();
    this.mark('start');
  }

  mark(type, data = {}) { this.events.push({ t: now(), type, ...data }); }

  // A caption stays at least long enough to read it in both languages.
  async caption(en, ar) {
    await this.read();
    this.mark('caption', { en, ar });
    this.capAt = now();
    this.capMin = Math.min(this.readCap, Math.max(4.2, 1.6 + en.length * 0.045));
  }

  async read() {
    if (!this.capAt) return;
    const left = this.capAt + this.capMin - now();
    if (left > 0) await sleep(left * 1000);
  }

  async hold(seconds) { await sleep(seconds * 1000); }

  async goto(url, { quiet = false } = {}) {
    await this.page.goto(BASE + url);
    await this.page.waitForLoadState('networkidle').catch(() => {});
    if (!quiet) this.mark('cut');
  }

  // Scroll the page smoothly so that the element is in the middle third, showing a finger swipe.
  async bring(locator, { block = 'center', force = false } = {}) {
    const p = this.page;
    const el = locator.first();
    await el.waitFor({ state: 'attached' });
    const info = await el.evaluate((e, block) => {
      const r = e.getBoundingClientRect();
      const vh = window.innerHeight, bottomBar = 90, topBar = 80;
      // in a bar that stays on the screen (the bottom bar, the top bar, the menu, a form's Save row): no scroll
      for (let a = e; a && a !== document.body; a = a.parentElement) {
        const pos = getComputedStyle(a).position;
        if (pos === 'fixed' || pos === 'sticky') {
          return a.classList.contains('modal') ? { inModal: true } : { visible: true, fixed: true };
        }
      }
      // the element's own scroller: a modal body or the page
      let s = e.parentElement;
      while (s && s !== document.body) {
        const st = getComputedStyle(s);
        if (/(auto|scroll)/.test(st.overflowY) && s.scrollHeight > s.clientHeight + 4) break;
        s = s.parentElement;
      }
      const inModal = s && s !== document.body;
      const visible = r.top >= topBar && r.bottom <= vh - bottomBar;
      let target;
      if (block === 'top') target = window.scrollY + r.top - topBar - 20;
      else target = window.scrollY + r.top - (vh - r.height) / 2;
      return { visible, inModal, target: Math.max(0, target), y: window.scrollY };
    }, block);
    if (info.fixed) return;
    if (info.inModal) { await el.scrollIntoViewIfNeeded(); return; }
    if (info.visible && !force) return;
    await this.scrollTo(info.target);
  }

  async scrollTo(y, ms = 700) {
    const p = this.page;
    const from = await p.evaluate(() => window.scrollY);
    const max = await p.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    const to = Math.max(0, Math.min(y, max));
    if (Math.abs(to - from) < 4) return;
    const up = to > from;  // the content moves up: the finger moves up
    const dist = Math.min(Math.abs(to - from), 420);
    const x = VIEW.width * 0.62;
    const y1 = up ? 600 : 250, y2 = up ? y1 - dist * 0.8 : y1 + dist * 0.8;
    this.mark('swipe', { x1: x, y1, x2: x, y2, dur: ms / 1000 });
    await p.evaluate(([to, ms]) => new Promise(done => {
      const start = window.scrollY, t0 = performance.now();
      const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      (function step(t) {
        const k = Math.min(1, (t - t0) / ms);
        window.scrollTo(0, start + (to - start) * ease(k));
        if (k < 1) requestAnimationFrame(step); else done();
      })(t0);
    }), [to, ms]);
    await sleep(150);
  }

  async scrollBy(dy, ms) {
    const y = await this.page.evaluate(() => window.scrollY);
    await this.scrollTo(y + dy, ms);
  }

  // A tap: the finger comes, presses, and the page reacts. nav: the tap opens another page.
  async tap(locator, { nav = false, after = 350, bring = true } = {}) {
    const el = locator.first();
    if (bring) await this.bring(el);
    await el.waitFor({ state: 'visible' });
    const box = await el.boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    this.mark('finger', { x, y });
    await sleep(380);
    this.mark('tap', { x, y });
    if (nav) {
      await Promise.all([this.page.waitForNavigation(), el.tap()]);
      await this.page.waitForLoadState('networkidle').catch(() => {});
    } else {
      await el.tap();
    }
    await sleep(after);
  }

  async type(locator, text, { delay = 45, clear = false } = {}) {
    await this.tap(locator, { after: 150 });
    if (clear) await locator.first().fill('');
    await locator.first().pressSequentially(text, { delay });
    await sleep(200);
  }

  async choose(locator, value) {
    await this.tap(locator, { after: 250 });
    const v = typeof value === 'object' ? value : { value: String(value) };
    await locator.first().selectOption(v);
    await locator.first().dispatchEvent('change');
    await sleep(350);
  }

  // A list that shows several lines (a multiple choice): the finger taps each option chosen.
  async pick(select, values) {
    const el = select.first();
    await this.bring(el);
    for (const value of values) {
      const option = el.locator(`option[value="${value}"]`);
      await option.evaluate(o => o.scrollIntoView({ block: 'nearest' }));
      let box = await option.boundingBox();
      if (!box || !box.height) box = await el.boundingBox();
      const x = box.x + Math.min(box.width / 2, 120), y = box.y + box.height / 2;
      this.mark('finger', { x, y });
      await sleep(380);
      this.mark('tap', { x, y });
      await option.evaluate(o => { o.selected = true; o.parentElement.dispatchEvent(new Event('change', { bubbles: true })); });
      await sleep(450);
    }
  }

  async stop() {
    await this.read();
    this.mark('end');
    await sleep(300);
    if (this.cdp) await this.cdp.send('Page.stopScreencast').catch(() => {});
    await sleep(300);
    fs.writeFileSync(path.join(this.dir, 'events.json'), JSON.stringify({
      frames: this.frames, events: this.events, view: VIEW,
    }));
    await this.browser.close();
  }
}

module.exports = { Segment, BASE, sleep };
