(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = t => t * t * (3 - 2 * t);

  /* Занурення в чашку: кава без відблиску по краю (радіус 14,5 % ширини фото) росте, доки не закриє весь екран */
  const stage = $('.stage'), pin = $('.stage__pin'), cup = $('[data-cup]'), say = $('[data-say]'), hero = $('.hero');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let geo, queued = false;

  const draw = () => {
    queued = false;
    if (calm.matches) {
      for (const el of [cup, hero, say]) el.style.cssText = '';
      return;
    }
    const p = clamp(scrollY / geo.run);
    const z = smooth(clamp(p / .72));
    cup.style.transform = `translateY(${geo.shift * z}px) scale(${geo.max ** z})`;
    const out = clamp(p / .2);
    hero.style.opacity = 1 - out;
    hero.style.transform = `translateY(${-60 * out}px)`;
    hero.style.visibility = out === 1 ? 'hidden' : '';
    const into = smooth(clamp((p - .62) / .16));
    say.style.opacity = into;
    say.style.transform = `scale(${.94 + .06 * into})`;
  };
  const measure = () => {
    stage.classList.toggle('stage--zoom', !calm.matches);
    const w = pin.clientWidth, h = pin.clientHeight, size = cup.offsetWidth;
    geo = {
      run: stage.offsetHeight - h,
      shift: h / 2 - (cup.offsetTop + size * .496),
      max: Math.hypot(w, h) / 2 * 1.06 / (size * .145)
    };
    draw();
  };
  addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(draw); }
  }, { passive: true });
  addEventListener('resize', measure);
  calm.addEventListener('change', measure);
  measure();

  /* Конструктор напою */
  const form = $('[data-pick]'), milk = $('[data-milkset]'), order = $('[data-order]');
  const ml = id => id === 'espresso' ? ['30 мл', '60 мл'] : ['250 мл', '350 мл'];
  const picked = name => $(`input[name=${name}]:checked`, form);
  const state = () => {
    const d = picked('drink'), s = picked('size'), m = picked('milk'), hasMilk = 'milk' in d.dataset;
    const parts = [ml(d.value)[s.value === 's' ? 0 : 1]];
    if (hasMilk) parts.push(m.value);
    return {
      id: d.value,
      hasMilk,
      name: $('b', d.parentNode).textContent,
      list: parts.join(', '),
      total: +d.dataset.price + +s.dataset.add + (hasMilk ? +m.dataset.add : 0) + ' ₴'
    };
  };
  const render = () => {
    const o = state(), [small, large] = ml(o.id);
    milk.disabled = !o.hasMilk;
    $('[data-size=s]').textContent = small;
    $('[data-size=l]').textContent = large;
    $('[data-total]').textContent = o.total;
    $('[data-text]').textContent = `${o.name}, ${o.list}`;
    for (const img of $$('[data-pics] img')) {
      const on = img.dataset.for === o.id;
      img.classList.toggle('on', on);
      img.setAttribute('aria-hidden', !on);
    }
  };
  form.addEventListener('change', render);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const o = state();
    $('[data-order-name]').textContent = o.name;
    $('[data-order-list]').textContent = o.list;
    $('[data-order-sum]').textContent = o.total;
    order.showModal();
  });
  order.addEventListener('click', e => {
    const r = order.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (e.target === order && !inside) order.close();
  });
  render();

  /* Стрілки галереї */
  const rail = $('[data-rail]'), prev = $('[data-prev]'), next = $('[data-next]');
  const step = dir => rail.scrollBy({ left: dir * ($('.card').offsetWidth + 20), behavior: calm.matches ? 'auto' : 'smooth' });
  const ends = () => {
    prev.disabled = rail.scrollLeft < 8;
    next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8;
  };
  prev.onclick = () => step(-1);
  next.onclick = () => step(1);
  rail.addEventListener('scroll', ends, { passive: true });
  addEventListener('resize', ends);
  ends();

  /* Сьогоднішній рядок у годинах */
  const day = String(new Date().getDay());
  for (const row of $$('[data-hours] [data-d]')) row.classList.toggle('today', row.dataset.d.split(' ').includes(day));
})();
