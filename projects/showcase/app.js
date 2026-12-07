'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const uah = n => n.toLocaleString('uk-UA') + ' грн';

/* ===== Toast ===== */
const toastEl = $('[data-toast]');
let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 3200);
}

/* ===== Theme ===== */
const root = document.documentElement;
function paintTheme() {
  const dark = root.dataset.theme === 'dark';
  $('[data-theme-label]').textContent = dark ? 'Світла тема' : 'Темна тема';
  $$('.switch[data-theme-toggle]').forEach(b => b.setAttribute('aria-checked', String(dark)));
  $('meta[name="theme-color"]').content = dark ? '#121318' : '#F3EFE7';
}
$$('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('demo-theme', root.dataset.theme); } catch (e) {}
  paintTheme();
}));
paintTheme();

/* ===== Reveal on scroll ===== */
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
}, { rootMargin: '0px 0px -8% 0px' });
$$('.reveal').forEach(el => io.observe(el));

/* ===== Live stats (real numbers from this visit) ===== */
function countUp(el, to, decimals) {
  const suffix = el.dataset.suffix || '';
  const fmt = v => v.toLocaleString('uk-UA', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
  if (reduced) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 1100;
  const step = now => {
    const p = Math.min(1, (now - t0) / dur);
    el.textContent = fmt(to * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function readStats() {
  const nav = performance.getEntriesByType('navigation')[0];
  const loadMs = nav && nav.loadEventEnd > 0 ? nav.loadEventEnd : performance.now();
  const bytes = [nav, ...performance.getEntriesByType('resource')]
    .reduce((s, e) => s + (e ? (e.transferSize || e.encodedBodySize || 0) : 0), 0);
  return {
    load: [loadMs / 1000, 2],
    weight: [Math.max(1, Math.round(bytes / 1024)), 0],
    libs: [0, 0],
    width: [window.innerWidth, 0],
  };
}
const statsEl = $('.stats');
const statsIO = new IntersectionObserver(([e]) => {
  if (!e.isIntersecting) return;
  statsIO.disconnect();
  const stats = readStats();
  $$('[data-count]', statsEl).forEach(el => { const [v, d] = stats[el.dataset.count]; countUp(el, v, d); });
});
if (document.readyState === 'complete') statsIO.observe(statsEl);
else addEventListener('load', () => setTimeout(() => statsIO.observe(statsEl), 0));

/* ===== Hero dots that follow the cursor ===== */
(function dots() {
  const c = $('.hero__dots');
  const ctx = c.getContext('2d');
  const hero = c.parentElement;
  let w, h, dpr, pts = [], mx = -999, my = -999, raf = 0;
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = hero.clientWidth; h = hero.clientHeight;
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pts = [];
    const gap = w < 600 ? 26 : 32;
    for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) pts.push(x, y);
    draw();
  }
  function draw() {
    raf = 0;
    ctx.clearRect(0, 0, w, h);
    const ink = getComputedStyle(root).getPropertyValue('--line').trim();
    const acc = getComputedStyle(root).getPropertyValue('--accent').trim();
    for (let i = 0; i < pts.length; i += 2) {
      const x = pts[i], y = pts[i + 1];
      const d = Math.hypot(x - mx, y - my);
      const k = Math.max(0, 1 - d / 160);
      ctx.fillStyle = k > 0.05 ? acc : ink;
      ctx.globalAlpha = k > 0.05 ? 0.25 + k * 0.75 : 1;
      ctx.beginPath();
      ctx.arc(x + (x - mx) * k * 0.15, y + (y - my) * k * 0.15, 1.6 + k * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const req = () => { if (!raf) raf = requestAnimationFrame(draw); };
  if (!reduced) {
    hero.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; req(); });
    hero.addEventListener('pointerleave', () => { mx = my = -999; req(); });
  }
  new ResizeObserver(size).observe(hero);
  new MutationObserver(req).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
})();

/* ===== Booking ===== */
(function booking() {
  const daysEl = $('[data-days]'), slotsEl = $('[data-slots]');
  const summary = $('[data-book-summary]'), confirmBtn = $('[data-book-confirm]');
  const fmtWd = new Intl.DateTimeFormat('uk-UA', { weekday: 'short' });
  const fmtLong = new Intl.DateTimeFormat('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' });
  const hours = [10, 11, 12, 13, 14, 15, 16, 17, 18];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 10 }, (_, i) => new Date(today.getTime() + i * 864e5));
  let day = null, hour = null;

  // Same "busy" slots on every visit, so the demo looks like a real calendar.
  const busy = (d, hr) => ((d.getDate() * 7 + hr * 13) % 5 === 0) || d.getDay() === 0;

  function radio(container, btn) {
    $$('.chip', container).forEach(b => b.setAttribute('aria-checked', String(b === btn)));
  }
  function renderSlots() {
    slotsEl.replaceChildren(...hours.map(hr => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
      b.textContent = hr + ':00';
      const past = day.getTime() === today.getTime() && hr <= new Date().getHours();
      b.disabled = busy(day, hr) || past;
      b.addEventListener('click', () => { hour = hr; radio(slotsEl, b); update(); });
      return b;
    }));
  }
  function update() {
    if (!day) return;
    const d = fmtLong.format(day);
    summary.innerHTML = hour == null ? `<b>${d}</b> — оберіть час` : `<b>${d}, ${hour}:00</b>`;
    confirmBtn.disabled = hour == null;
  }
  daysEl.replaceChildren(...days.map((d, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
    b.innerHTML = `${d.getDate()}<small>${i === 0 ? 'сьогодні' : fmtWd.format(d)}</small>`;
    if (d.getDay() === 0) { b.disabled = true; b.title = 'Вихідний'; }
    b.addEventListener('click', () => { day = d; hour = null; radio(daysEl, b); renderSlots(); update(); });
    return b;
  }));
  confirmBtn.addEventListener('click', () => {
    toast(`Готово! Чекаємо вас ${fmtLong.format(day)} о ${hour}:00. (Це демо)`);
    $$('.chip', slotsEl).forEach(b => { if (b.getAttribute('aria-checked') === 'true') { b.disabled = true; b.setAttribute('aria-checked', 'false'); } });
    hour = null; update();
  });
})();

/* ===== Cart ===== */
(function cart() {
  const items = [
    { name: 'Капучино', note: '250 мл', price: 65 },
    { name: 'Флет-вайт', note: '200 мл', price: 75 },
    { name: 'Круасан з мигдалем', note: 'свіжий, з печі', price: 70 },
    { name: 'Чизкейк', note: 'Нью-Йорк', price: 95 },
  ];
  const qty = items.map(() => 0);
  const menu = $('[data-menu]'), totalEl = $('[data-cart-total]'), orderBtn = $('[data-cart-order]');
  const total = () => items.reduce((s, it, i) => s + it.price * qty[i], 0);
  function render() {
    totalEl.textContent = uah(total());
    totalEl.classList.remove('bump'); void totalEl.offsetWidth; totalEl.classList.add('bump');
    orderBtn.disabled = total() === 0;
  }
  menu.replaceChildren(...items.map((it, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="menu__name">${it.name}<small>${it.note} · ${uah(it.price)}</small></span>
      <span class="qty"><button type="button" aria-label="Менше: ${it.name}" disabled>−</button><output aria-live="polite">0</output><button type="button" aria-label="Більше: ${it.name}">+</button></span>`;
    const [minus, plus] = $$('button', li), out = $('output', li);
    const set = v => { qty[i] = Math.max(0, Math.min(9, v)); out.textContent = qty[i]; minus.disabled = qty[i] === 0; plus.disabled = qty[i] === 9; render(); };
    minus.addEventListener('click', () => set(qty[i] - 1));
    plus.addEventListener('click', () => set(qty[i] + 1));
    li._reset = () => set(0);
    return li;
  }));
  orderBtn.addEventListener('click', () => {
    toast(`Замовлення на ${uah(total())} прийнято. (Це демо)`);
    $$('li', menu).forEach(li => li._reset());
  });
  totalEl.textContent = uah(0);
})();

/* ===== Form with live validation and phone mask ===== */
(function form() {
  const f = $('[data-form]');
  const name = f.elements.name, phone = f.elements.phone;
  function maskPhone(v) {
    let d = v.replace(/\D/g, '');
    if (d.startsWith('380')) d = d.slice(3); else if (d.startsWith('0')) d = d.slice(1);
    d = d.slice(0, 9);
    if (!d) return '';
    let s = '+380 (' + d.slice(0, 2);
    if (d.length > 2) s += ') ' + d.slice(2, 5);
    if (d.length > 5) s += '-' + d.slice(5, 7);
    if (d.length > 7) s += '-' + d.slice(7, 9);
    return s;
  }
  const rules = {
    name: v => v.trim().length >= 2 ? '' : 'Вкажіть ім’я — хоча б 2 літери',
    phone: v => v.replace(/\D/g, '').length === 12 ? '' : 'Ще трохи — потрібно 9 цифр після +380',
  };
  function check(input, show) {
    const msg = rules[input.name](input.value);
    const field = input.closest('.field');
    field.classList.toggle('is-ok', !msg);
    field.classList.toggle('is-bad', !!msg && show);
    $('[data-err]', field).textContent = msg && show ? msg : (msg ? '' : 'Чудово');
    return !msg;
  }
  let prevDigits = '';
  phone.addEventListener('input', e => {
    let v = phone.value;
    // Backspace over a mask symbol like ")" or "-" should still remove a digit.
    if (e.inputType && e.inputType.startsWith('delete') && v.replace(/\D/g, '') === prevDigits) v = prevDigits.slice(0, -1);
    phone.value = maskPhone(v);
    prevDigits = phone.value.replace(/\D/g, '');
    check(phone, phone.value.length > 0 && phone.dataset.touched === '1'); });
  name.addEventListener('input', () => check(name, name.dataset.touched === '1'));
  [name, phone].forEach(i => i.addEventListener('blur', () => { if (i.value) { i.dataset.touched = '1'; check(i, true); } }));
  f.addEventListener('submit', e => {
    e.preventDefault();
    [name, phone].forEach(i => (i.dataset.touched = '1'));
    const ok = [check(name, true), check(phone, true)].every(Boolean);
    if (!ok) { (f.querySelector('.is-bad input') || name).focus(); return; }
    toast(`Дякую, ${name.value.trim()}! Передзвоню на ${phone.value}. (Це демо)`);
    f.reset();
    $$('.field', f).forEach(fl => { fl.classList.remove('is-ok', 'is-bad'); $('[data-err]', fl).textContent = ''; });
    [name, phone].forEach(i => delete i.dataset.touched);
  });
})();

/* ===== Before / after slider ===== */
(function beforeAfter() {
  const ba = $('[data-ba]'), range = $('.ba__range', ba);
  range.addEventListener('input', () => ba.style.setProperty('--pos', range.value + '%'));
})();
