/* Сторінка: тексти зупинок, вага, квитки, швидкість часу й гортання. Планети малює space.js, стан гортання бере звідси */
const page = { calm: matchMedia('(prefers-reduced-motion: reduce)').matches, goal: 0, covered: false, speed: 0, measure: null };
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const num = (n, d = 0) => n.toLocaleString('uk-UA', { maximumFractionDigits: d });

  /* ===== Розмітка зупинок і бічного меню ===== */
  $('[data-stops]').innerHTML = BODIES.map((b) => `<section class="stop" id="${b.id}" data-stop aria-labelledby="${b.id}-h"><div class="stop__in"><div class="stop__t"><h2 id="${b.id}-h">${b.name}</h2><p>${b.text}</p><dl class="facts">${b.facts.map((f) => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('')}</dl></div></div></section>`).join('');
  $('[data-rail]').innerHTML = BODIES.map((b) => `<a href="#${b.id}" aria-label="${b.name}"><span aria-hidden="true">${b.name}</span><i></i></a>`).join('');
  const railLinks = $$('[data-rail] a');
  railLinks.forEach((a, i) => a.style.setProperty('--c', BODIES[i].rail));

  /* ===== Вага ===== */
  const planets = BODIES.filter((b) => b.g);
  $('[data-kgs]').innerHTML = planets.filter((b) => b.id !== 'earth').map((b) => `<li><i></i><span>${b.name}</span><b data-g="${b.g}"></b></li>`).join('');
  $$('[data-kgs] li').forEach((li, i) => li.style.setProperty('--c', planets.filter((b) => b.id !== 'earth')[i].rail));
  const kg = $('[data-kg]');
  const weigh = () => {
    $('[data-kg-out]').textContent = `${kg.value} кг`;
    $$('[data-g]').forEach((el) => { el.textContent = `${num(kg.value * el.dataset.g / 9.8)} кг`; });
  };
  kg.addEventListener('input', weigh); weigh();

  /* ===== Квитки (концепт: нічого не надсилає) ===== */
  $('[data-shows]').insertAdjacentHTML('beforeend', SHOWS.map((s, i) => `<label class="show"><input type="radio" name="show" value="${i}"${i === 1 ? ' checked' : ''}><time>${s.time}</time><b>${s.name}</b><span>${s.price} ₴</span><small>${s.note}</small></label>`).join(''));
  const book = $('[data-book]');
  let qty = 2;
  const sum = () => {
    const s = SHOWS[book.elements.show.value];
    $('[data-sum-name]').textContent = `${s.name}, ${s.time}`;
    $('[data-qty]').textContent = qty;
    $('[data-total]').textContent = `${num(s.price * qty)} ₴`;
    $('[data-ok]').textContent = '';
  };
  book.addEventListener('change', sum);
  $$('[data-q]').forEach((b) => b.addEventListener('click', () => { qty = Math.min(10, Math.max(1, qty + Number(b.dataset.q))); sum(); }));
  book.addEventListener('submit', (e) => { e.preventDefault(); $('[data-ok]').textContent = 'Це концепт, тож квиток не справжній. На вашому сайті тут буде бронювання.'; });
  sum();

  /* ===== Своя назва ===== */
  const names = $$('[data-name]').map((el) => [el, el.textContent]);
  $('[data-try]').addEventListener('input', (e) => names.forEach(([el, d]) => { el.textContent = e.target.value.trim() || d; }));

  /* ===== Швидкість часу ===== */
  const speedEl = $('[data-speed]');
  const setSpeed = () => {
    const v = Number(speedEl.value);
    page.speed = v / 3;
    $('[data-speed-out]').textContent = v === 0 ? 'пауза' : v === 3 ? 'звичайна' : `×${num(v / 3, 1)}`;
  };
  if (page.calm) speedEl.value = 0;
  speedEl.addEventListener('input', setSpeed); setSpeed();

  /* ===== Прокрутка → позиція польоту ===== */
  const stops = $$('[data-stop]');
  const after = $('#vaga');
  const top = $('[data-top]'), rail = $('[data-rail]');
  const texts = stops.map((s) => [$('.stop__in', s) || s, $('.stop__t, .hero__in', s)]);
  let tops = [], current = -1;
  const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
  const readScroll = () => {
    const y = scrollY;
    let i = 0;
    while (i < stops.length - 1 && y >= tops[i + 1]) i++;
    const next = i + 1 < tops.length ? tops[i + 1] : Infinity;
    const f = next === Infinity ? 0 : (y - tops[i]) / (next - tops[i]);
    page.goal = i + (i === 0 ? smooth(f) : smooth((f - .3) / .7));
    for (let k = Math.max(0, i - 1); k <= Math.min(stops.length - 1, i + 1); k++) {  // текст, що їде вгору, розчиняється перед шапкою
      const [box, t] = texts[k], b = box.getBoundingClientRect().top, from = Math.max(20, t.getBoundingClientRect().top - b - 150);
      t.style.opacity = 1 - Math.min(1, Math.max(0, (-b - from) / 110));
    }
    page.covered = after.getBoundingClientRect().top <= 0;
    top.classList.toggle('solid', after.getBoundingClientRect().top <= 72);
    const cur = Math.round(page.goal) - 1;
    rail.classList.toggle('off', cur < 0 || after.getBoundingClientRect().top < innerHeight * .6);
    if (cur !== current) {
      current = cur;
      railLinks.forEach((a, k) => (k === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    }
  };
  const measure = page.measure = () => { tops = stops.map((s) => s.getBoundingClientRect().top + scrollY); readScroll(); };
  addEventListener('scroll', readScroll, { passive: true });
  addEventListener('resize', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
  measure();
})();
