(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* Роздивіться ближче: камера наїжджає на обрану зону одного великого фото */
  const look = $('[data-look]'), view = $('[data-view]'), face = $('[data-face]'), out = $('[data-out]');
  const zones = $$('[data-zones] > li');
  const ratio = face.getAttribute('height') / face.getAttribute('width');
  let active = null;

  const aim = instant => {
    const W = view.clientWidth, H = view.clientHeight, narrow = innerWidth <= 900;
    const base = narrow ? Math.max(W, H / ratio) : Math.max(H / .8 / ratio, W * .42);
    let s = active ? +active.dataset.s * (narrow ? .92 : 1) : 1;
    // нижче плечей фото обрізане зліва: для шиї воно має закривати всю ширину
    const low = active && active.dataset.y > .65;
    if (low) s = Math.max(s, W / base);
    const w = base * s, h = w * ratio;
    let x = W - w, y = 0;
    if (active) {
      x = W * (narrow ? .5 : .66) - active.dataset.x * w;
      y = H * .5 - active.dataset.y * h;
    }
    y = clamp(y, H - h, 0);
    x = Math.max(x, W - w);
    if (narrow || low) x = Math.min(x, 0);
    if (instant) face.style.transition = 'none';
    face.style.width = base + 'px';
    face.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    if (instant) { face.offsetWidth; face.style.transition = ''; }
  };
  const pick = btn => {
    active = btn;
    for (const li of zones) {
      const b = li.firstElementChild, on = b === btn;
      li.classList.toggle('on', on);
      b.setAttribute('aria-expanded', on);
    }
    out.hidden = !btn;
    aim();
  };
  for (const li of zones) {
    const b = li.firstElementChild;
    b.onclick = () => pick(active === b ? null : b);
  }
  out.onclick = () => { const b = active; pick(null); b.focus({ preventScroll: true }); };
  look.addEventListener('keydown', e => { if (e.key === 'Escape' && active) out.click(); });
  new ResizeObserver(() => aim(true)).observe(view);
  aim(true);

  /* Підхід: слова темнішають по одному */
  const say = $('[data-say]');
  // ділимо лише за звичайним пробілом, щоб нерозривні пари лишалися разом
  say.innerHTML = say.textContent.trim().split(/[ \n]+/).map(w => `<span>${w}</span>`).join(' ');
  const words = $$('span', say);
  let queued = false;
  const paint = () => {
    queued = false;
    const r = say.getBoundingClientRect();
    const p = calm.matches ? 1 : clamp((innerHeight * .82 - r.top) / (innerHeight * .42 + r.height * .6));
    words.forEach((w, i) => w.style.setProperty('--o', (.2 + .8 * clamp(p * (words.length + 3) - i, 0, 3) / 3).toFixed(3)));
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true });
  addEventListener('resize', paint);
  calm.addEventListener('change', paint);
  paint();

  /* Вкладки з цінами */
  const seg = $('[data-seg]'), tabs = $$('[role=tab]', seg);
  const tab = i => {
    seg.style.setProperty('--i', i);
    tabs.forEach((t, k) => {
      const on = k === i, p = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      p.hidden = !on;
      p.classList.toggle('in', on);
    });
  };
  tabs.forEach((t, i) => {
    t.onclick = () => tab(i);
    t.onkeydown = e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const n = (i + d + tabs.length) % tabs.length;
      tab(n);
      tabs[n].focus();
    };
  });

  /* Запис. Перелік процедур береться прямо з прайса, щоб ціни не розходилися */
  const dlg = $('[data-dialog]'), form = $('[data-form]'), done = $('[data-done]'), what = $('[data-what]');
  for (const t of tabs) {
    const g = document.createElement('optgroup');
    g.label = t.textContent;
    for (const b of $$('.list button', document.getElementById(t.getAttribute('aria-controls')))) {
      const o = new Option($('b', b).textContent, b.dataset.book);
      o.dataset.price = $('em', b).textContent;
      o.dataset.time = $('span', b).textContent;
      g.append(o);
    }
    what.append(g);
  }
  const radio = (name, value, html, checked) => `<label><input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}><span>${html}</span></label>`;
  const days = [], d = new Date();
  while (days.length < 6) {
    d.setDate(d.getDate() + 1);
    if (d.getDay()) days.push(new Date(d));
  }
  const fmt = (o, x) => new Intl.DateTimeFormat('uk', o).format(x);
  $('[data-days]').innerHTML = days.map((x, i) => radio('day', i, `<small>${fmt({ weekday: 'short' }, x)}</small>${x.getDate()}`, !i)).join('');
  $('[data-times]').innerHTML = ['10:00', '11:30', '13:00', '15:00', '16:30', '18:00'].map((t, i) => radio('time', t, t, !i)).join('');

  const when = () => `${fmt({ day: 'numeric', month: 'long' }, days[form.day.value])} о ${form.time.value}`;
  const sum = () => {
    const o = what.selectedOptions[0];
    $('[data-sum]').textContent = o.dataset.price;
    $('[data-when]').textContent = `${when()}, ${o.dataset.time}`;
  };
  form.addEventListener('change', sum);

  const rules = {
    name: v => v.trim() ? '' : "Напишіть ім'я",
    phone: v => /^(38)?0\d{9}$/.test(v.replace(/\D/g, '')) ? '' : 'Номер у форматі +380 і 9 цифр'
  };
  const check = n => {
    const msg = rules[n](form[n].value);
    $(`[data-err=${n}]`).textContent = msg;
    form[n].setAttribute('aria-invalid', !!msg);
    return !msg;
  };
  for (const n in rules) form[n].addEventListener('input', () => { if (form[n].getAttribute('aria-invalid') === 'true') check(n); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = Object.keys(rules).filter(n => !check(n));
    if (bad.length) return form[bad[0]].focus();
    $('[data-done-h]').textContent = `Чекаємо на вас, ${form.elements.name.value.trim()}.`;
    $('[data-done-p]').textContent = `${what.selectedOptions[0].text}, ${when()}. Печерськ, Київ.`;
    form.hidden = true;
    done.hidden = false;
    dlg.scrollTop = 0;
    done.focus();
  });
  for (const b of $$('[data-book]')) b.addEventListener('click', () => {
    form.hidden = false;
    done.hidden = true;
    what.value = b.dataset.book || 'consult';
    sum();
    dlg.showModal();
    dlg.scrollTop = 0;
  });
  for (const b of $$('[data-close]')) b.onclick = () => dlg.close();
  dlg.addEventListener('pointerdown', e => {
    const r = dlg.getBoundingClientRect();
    if (e.target === dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dlg.close();
  });
})();
