/* Little Claudes: they build the hero on load, then wander the page and look at things. */
(() => {
  'use strict';
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const W = 42, H = 36;            // sprite size in CSS px (14 x 12 pixel units)
  const ORANGE = '#D97757', INK = '#15171C';
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* ---------- Sprite ---------- */
  const el = (parent, tag, attrs) => {
    const node = document.createElementNS(NS, tag);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    parent.appendChild(node);
    return node;
  };
  const sprite = () => {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 -3 14 12');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const carry = el(svg, 'g', { class: 'c-carry' });
    el(carry, 'rect', { x: 3, y: -3, width: 8, height: 2.4, class: 'c-block' });
    const legsA = el(svg, 'g', { class: 'c-legs-a' });
    el(legsA, 'rect', { x: 3, y: 7, width: 1, height: 2, fill: ORANGE });
    el(legsA, 'rect', { x: 8, y: 7, width: 1, height: 2, fill: ORANGE });
    const legsB = el(svg, 'g', { class: 'c-legs-b' });
    el(legsB, 'rect', { x: 5, y: 7, width: 1, height: 2, fill: ORANGE });
    el(legsB, 'rect', { x: 10, y: 7, width: 1, height: 2, fill: ORANGE });
    const arms = el(svg, 'g', { class: 'c-arms' });
    el(arms, 'rect', { x: 0, y: 3, width: 2, height: 2, fill: ORANGE });
    el(arms, 'rect', { x: 12, y: 3, width: 2, height: 2, fill: ORANGE });
    el(svg, 'rect', { x: 2, y: 0, width: 10, height: 7, fill: ORANGE });
    const eyes = el(svg, 'g', { class: 'c-eyes' });
    const eyesIn = el(eyes, 'g', { class: 'c-eyes-in' });
    el(eyesIn, 'rect', { x: 4, y: 2, width: 1, height: 2, fill: INK });
    el(eyesIn, 'rect', { x: 9, y: 2, width: 1, height: 2, fill: INK });
    const mag = el(svg, 'g', { class: 'c-mag' });
    el(mag, 'line', { x1: 13.4, y1: 4.6, x2: 12.2, y2: 5.8, stroke: INK, 'stroke-width': 0.9, 'stroke-linecap': 'round' });
    el(mag, 'circle', { cx: 15, cy: 3, r: 2.1, fill: 'rgba(255,255,255,.45)', stroke: INK, 'stroke-width': 0.7 });
    return svg;
  };

  /* ---------- Layer ---------- */
  const layer = document.createElement('div');
  layer.className = 'crew';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  const footer = document.querySelector('.footer');
  const sizeLayer = () => {
    const bottom = footer ? footer.getBoundingClientRect().bottom + window.scrollY : document.body.scrollHeight;
    layer.style.height = Math.ceil(bottom) + 'px';
  };

  const edge = (node) => {
    const r = node.getBoundingClientRect();
    return { l: r.left + window.scrollX, r: r.right + window.scrollX, t: r.top + window.scrollY, w: r.width };
  };
  const standOn = (node, f) => {
    const e = edge(node);
    return { x: e.l + e.w * f - W / 2, y: e.t - H + 1 };
  };

  /* ---------- Bot ---------- */
  const bots = [];
  class Bot {
    constructor() {
      this.el = document.createElement('span');
      this.el.className = 'clawd';
      const face = document.createElement('span');
      face.className = 'clawd__face';
      face.appendChild(sprite());
      this.el.appendChild(face);
      layer.appendChild(this.el);
      this.x = -100; this.y = 0;
      this.mode = null;
      this.visible = true;
      this.el.addEventListener('pointerdown', () => this.hop());
      bots.push(this);
    }
    set(x, y) {
      this.x = x; this.y = y;
      this.el.style.transition = 'none';
      this.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
    look(dir) {
      this.el.classList.remove('look-l', 'look-r', 'look-u', 'look-d');
      if (dir) this.el.classList.add('look-' + dir);
    }
    walkTo(x, y, { speed = 1000, min = 280, max = 700, ease = 'var(--ease-io)' } = {}) {
      return new Promise((resolve) => {
        const dx = x - this.x, dy = y - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 1) { resolve(); return; }
        if (Math.abs(dx) > 2) this.el.classList.toggle('is-left', dx < 0);
        this.look('r');
        const ms = Math.max(min, Math.min(max, (dist / speed) * 1000));
        this.el.classList.add('is-walking');
        this.el.style.transition = `transform ${ms}ms ${ease}`;
        this.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        this.x = x; this.y = y;
        let timer;
        const done = () => {
          clearTimeout(timer);
          this.el.removeEventListener('transitionend', onEnd);
          this.el.classList.remove('is-walking');
          this.look(null);
          this.cancel = null;
          resolve();
        };
        const onEnd = (e) => { if (e.target === this.el && e.propertyName === 'transform') done(); };
        this.el.addEventListener('transitionend', onEnd);
        timer = setTimeout(done, ms + 150);
        this.cancel = done;
      });
    }
    async hammer() {
      this.el.classList.add('is-hammer');
      await wait(480);
      this.el.classList.remove('is-hammer');
    }
    carry(on, colour) {
      this.el.classList.toggle('carry', on);
      if (colour) this.el.style.setProperty('--blk', colour);
    }
    hop() {
      if (this.el.classList.contains('is-hop') || reduced) return;
      this.el.classList.add('is-hop');
      setTimeout(() => this.el.classList.remove('is-hop'), 520);
    }
    /* Stand on an element's top edge and watch */
    sit(anchor, f, cls = 'idle', instant = true) {
      this.mode = { type: 'sit', anchor, f };
      this.el.classList.remove('idle', 'peer', 'mag');
      cls.split(' ').filter(Boolean).forEach((c) => this.el.classList.add(c));
      this.el.classList.toggle('is-left', f > 0.6 && !cls.includes('peer'));
      const p = standOn(anchor, f);
      if (instant) this.set(p.x, p.y);
      this.observe(anchor);
    }
    /* Walk back and forth along an element's top edge, stop and look around */
    patrol(anchor) {
      this.mode = { type: 'patrol', anchor };
      this.el.classList.remove('idle', 'peer', 'mag');
      const e = edge(anchor);
      if (this.x < e.l - W || this.x > e.r) this.set(e.l + rand(0, Math.max(0, e.w - W)), e.t - H + 1);
      this.observe(anchor);
      if (!reduced) this.loop();
    }
    observe(anchor) {
      if (this.io) this.io.disconnect();
      this.io = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        this.el.classList.toggle('is-off', !this.visible);
        if (this.visible && this.wake) { this.wake(); this.wake = null; }
      }, { rootMargin: '120px 0px' });
      this.io.observe(anchor);
    }
    async loop() {
      if (this.looping) return;
      this.looping = true;
      while (this.mode && this.mode.type === 'patrol') {
        if (!this.visible) { await new Promise((r) => { this.wake = r; }); continue; }
        const e = edge(this.mode.anchor);
        const minX = e.l + 4, maxX = e.r - W - 4, y = e.t - H + 1;
        if (Math.abs(this.y - y) > 2) this.set(Math.min(Math.max(this.x, minX), Math.max(minX, maxX)), y);
        if (maxX - minX < 40) { await wait(2000); continue; }
        let tx = rand(minX, maxX), tries = 0;
        while (Math.abs(tx - this.x) < 70 && tries++ < 6) tx = rand(minX, maxX);
        await this.walkTo(tx, y, { speed: rand(70, 120), min: 500, max: 16000, ease: 'cubic-bezier(.45, 0, .55, 1)' });
        const looks = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < looks; i++) { this.look(pick(['l', 'r', 'u', 'd'])); await wait(rand(500, 1300)); }
        this.look(null);
        if (Math.random() < 0.25) this.hop();
        await wait(rand(400, 1600));
      }
      this.looping = false;
    }
    reflow() {
      if (!this.mode) return;
      if (this.mode.type === 'sit') { const p = standOn(this.mode.anchor, this.mode.f); this.set(p.x, p.y); }
      if (this.mode.type === 'patrol' && !this.el.classList.contains('is-walking')) {
        const e = edge(this.mode.anchor);
        this.set(Math.min(Math.max(this.x, e.l), Math.max(e.l, e.r - W)), e.t - H + 1);
      }
    }
  }

  /* ---------- Hero build intro ---------- */
  const q = (s) => document.querySelector(s);
  const hero = {
    eyebrow: q('.hero .eyebrow'), h1: q('.hero h1'), lead: q('.hero .lead'),
    actions: q('.hero__actions'), facts: q('.hero__facts'),
    browser: q('.hero .browser') || q('[data-wire="frame"]'), phone: q('.hero .phone')
  };
  // The Ukrainian home has the constructor in place of the laptop + phone and no facts row
  if (!hero.h1) Object.assign(hero, { h1: q('.hero2 h1'), lead: q('.hero2 .lead'), actions: q('.hero2 .hero__actions') });
  const ground = hero.facts || hero.browser;
  const thirdSeat = hero.phone || (hero.actions && hero.actions.querySelector('.btn'));
  const wires = Array.from(document.querySelectorAll('[data-wire]'));
  const builders = [new Bot(), new Bot(), new Bot()];
  let aborted = false, settled = false;

  const settle = async (instant) => {
    if (settled) return;
    settled = true;
    const [b1, b2, b3] = builders;
    const spots = [
      () => b1.sit(hero.browser, hero.phone ? 0.8 : 0.95, 'peer mag', false),
      () => b2.patrol(ground),
      () => b3.sit(thirdSeat, 0.5, 'idle', false)
    ];
    const targets = [standOn(hero.browser, hero.phone ? 0.8 : 0.95), null, standOn(thirdSeat, 0.5)];
    builders.forEach((b) => { if (b.cancel) b.cancel(); b.carry(false); b.el.classList.remove('is-hammer'); });
    if (instant) {
      builders.forEach((b, i) => { if (targets[i]) b.set(targets[i].x, targets[i].y); spots[i](); });
      return;
    }
    await Promise.all(builders.map(async (b, i) => {
      if (targets[i]) await b.walkTo(targets[i].x, targets[i].y, { max: 600 });
      spots[i]();
    }));
  };

  const build = async (bot, list, colours) => {
    for (let i = 0; i < list.length; i++) {
      const node = list[i];
      if (aborted || !node) return;
      bot.carry(true, colours[i % colours.length]);
      const p = standOn(node, node === hero.phone ? 0.5 : rand(0.18, 0.4));
      await bot.walkTo(p.x, p.y);
      if (aborted) return;
      bot.carry(false);
      await bot.hammer();
      if (aborted) return;
      node.classList.add('is-built');
    }
  };

  const abort = () => {
    if (aborted || settled) return;
    aborted = true;
    wires.forEach((w) => w.classList.add('is-built'));
    settle(true);
  };

  const runIntro = async () => {
    html.classList.add('intro-run');
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((t) => window.addEventListener(t, abort, { once: true, passive: true }));
    const e = edge(ground);
    builders.forEach((b, i) => b.set(-60 - i * 50, e.t - H + 1));
    await wait(380);
    await Promise.all([
      build(builders[0], [hero.h1, hero.lead], ['#15171C', '#C2410C']),
      wait(140).then(() => build(builders[1], [hero.eyebrow, hero.actions, hero.facts], ['#C2410C', '#FFFFFF', '#15171C'])),
      wait(260).then(() => build(builders[2], [hero.browser, hero.phone], ['#FFFFFF', '#15171C']))
    ]);
    if (aborted) return;
    wires.forEach((w) => w.classList.add('is-built'));
    await wait(200);
    settle(false);
  };

  /* ---------- Claudes around the page ---------- */
  const crewPlan = [
    { sel: '.rows', type: 'patrol' },
    { sel: '.rig3d .browser', type: 'sit', f: 0.82, cls: 'peer mag' },
    { sel: '.features', type: 'patrol' },
    { sel: '.steps', type: 'patrol' },
    { sel: '.editor', type: 'sit', f: 0.72, cls: 'peer mag' },
    { sel: '.faq__list', type: 'sit', f: 0.9, cls: 'idle' },
    { sel: '.form', type: 'sit', f: 0.84, cls: 'idle', watchForm: true },
    { sel: '.footer__row', type: 'patrol' }
  ];
  const spawnCrew = () => {
    crewPlan.forEach((p) => {
      const anchor = document.querySelector(p.sel);
      if (!anchor) return;
      const bot = new Bot();
      if (p.type === 'sit') bot.sit(anchor, p.f, p.cls);
      else bot.patrol(anchor);
      if (p.watchForm) {
        anchor.addEventListener('focusin', () => { bot.el.classList.remove('idle'); bot.el.classList.add('peer'); });
        anchor.addEventListener('focusout', () => { bot.el.classList.remove('peer'); bot.el.classList.add('idle'); });
      }
    });
  };

  /* ---------- Start ---------- */
  const start = () => {
    sizeLayer();
    spawnCrew();
    if (html.classList.contains('intro') && !reduced) runIntro();
    else { wires.forEach((w) => w.classList.add('is-built')); settle(true); }
    let raf = 0;
    const reflowAll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { sizeLayer(); bots.forEach((b) => b.reflow()); });
    };
    if ('ResizeObserver' in window) new ResizeObserver(reflowAll).observe(document.body);
    window.addEventListener('resize', reflowAll);
    window.addEventListener('load', reflowAll);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reflowAll);
  };
  start();
})();
