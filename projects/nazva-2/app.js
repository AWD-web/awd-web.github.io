/* Своя назва: те, що вписали в поле, одразу стає логотипом сайту */
const field = document.querySelector('[data-try]');
const names = document.querySelectorAll('[data-name]');
const original = names[0].textContent;
field.addEventListener('input', () => {
  const value = field.value.trim() || original;
  names.forEach((el) => { el.textContent = value; });
  document.dispatchEvent(new Event('rename'));
});

/* Назва журналу завжди на всю ширину сторінки, якою б довгою вона не була */
const mast = document.querySelector('[data-fit]');
const text = mast.firstElementChild;
const fit = () => {
  mast.style.fontSize = '100px';
  const size = 100 * mast.clientWidth / text.getBoundingClientRect().width;
  mast.style.fontSize = Math.min(size * 0.995, innerHeight * 0.36) + 'px';
};
fit();
document.fonts.ready.then(fit);
addEventListener('resize', fit);
document.addEventListener('rename', fit);
