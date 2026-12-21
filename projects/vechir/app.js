const root = document.documentElement, dim = document.getElementById('dim');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// диммер: одне число --v керує світлом на всій сторінці
function setV(v) {
  root.style.setProperty('--v', v);
  dim.value = Math.round(v * 100);
  dim.setAttribute('aria-valuetext', v < .1 ? 'День' : v > .9 ? 'Вечір' : `Вечір на ${dim.value} %`);
}
dim.addEventListener('input', () => { cancelAnimationFrame(run); setV(dim.value / 100); });

// дотик до самої лампи вмикає або вимикає її повністю
let run = 0;
document.querySelector('.hero .shot').addEventListener('click', () => {
  cancelAnimationFrame(run);
  const from = dim.value / 100, to = from > .5 ? 0 : 1, t0 = performance.now();
  if (calm.matches) return setV(to);
  (function step(t) {
    const k = Math.min(1, Math.max(0, (t - t0) / 700));
    setV(from + (to - from) * (1 - (1 - k) ** 3));
    if (k < 1) run = requestAnimationFrame(step);
  })(t0);
});

for (const lamp of document.querySelectorAll('.lamp')) {
  const sw = lamp.querySelector('.sw');
  lamp.addEventListener('click', () => sw.setAttribute('aria-checked', lamp.classList.toggle('on')));
}

// абажур зблизька розгоряється, поки до нього гортають
const light = document.querySelector('.light');
let queued = false;
function glow() {
  queued = false;
  const r = light.getBoundingClientRect(), h = innerHeight;
  light.style.setProperty('--on', Math.min(1, Math.max(0, (h * .55 - r.top) / (h * .5))).toFixed(3));
}
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(glow); } }, { passive: true });
addEventListener('resize', glow);
glow();

const form = document.querySelector('.order form'), go = form.querySelector('[data-go]'), note = form.querySelector('[role=status]');
form.addEventListener('change', () => {
  const c = form.querySelector(':checked');
  go.textContent = `Замовити ${c.value} за\u00a0${c.dataset.price.replace(' ', '\u00a0')}\u00a0₴`;
  note.textContent = '';
});
form.addEventListener('submit', e => {
  e.preventDefault();
  note.textContent = 'Це демонстраційний сайт, тож замовлення нікуди не пішло. На справжньому воно прийшло б майстрові в Telegram.';
});
