/* Своя назва: те, що вписали в поле, одразу стає логотипом сайту */
const field = document.querySelector('[data-try]');
const names = document.querySelectorAll('[data-name]');
const original = names[0].textContent;
field.addEventListener('input', () => {
  const value = field.value.trim() || original;
  names.forEach((el) => { el.textContent = value; });
  document.dispatchEvent(new Event('rename'));
});

/* Каталог: рядок під курсором, у фокусі або під пальцем показує своє фото */
const picks = [...document.querySelectorAll('[data-pick]')];
const shots = [...document.querySelectorAll('.menu__shot img')];
const show = (i) => {
  picks.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  shots.forEach((s, n) => s.classList.toggle('is-on', n === i));
};
picks.forEach((b, i) => {
  b.addEventListener('click', () => show(i));
  b.addEventListener('focus', () => show(i));
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(i); });
});
