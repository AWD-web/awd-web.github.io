/* Своя назва: те, що вписали в поле, одразу стає логотипом сайту */
const field = document.querySelector('[data-try]');
const names = document.querySelectorAll('[data-name]');
const original = names[0].textContent;
field.addEventListener('input', () => {
  const value = field.value.trim() || original;
  names.forEach((el) => { el.textContent = value; });
  document.dispatchEvent(new Event('rename'));
});

/* Повзунок молока: змінює колір у чашці, назву напою, опис і ціну */
const drinks = [
  ['Еспресо', '55', 'Тридцять мілілітрів, що будять одразу.', '#3b2115'],
  ['Макіато', '65', 'Еспресо й ложка молочної пінки.', '#87532f'],
  ['Капучино', '80', 'Порівну кави, молока й пінки.', '#bd8a5c'],
  ['Лате', '90', 'Багато молока, кава десь на фоні.', '#dcb98f'],
  ['Тепле молоко з медом', '60', 'Кави немає. Зате добре спиться.', '#f8ecda']
];
const milk = document.querySelector('[data-milk]');
const $ = (s) => document.querySelector(s);
const pour = () => {
  const [name, price, about, color] = drinks[milk.value];
  $('[data-drink]').textContent = name;
  $('[data-price]').textContent = price + '\u00a0грн';
  $('[data-about]').textContent = about;
  $('[data-cup]').style.backgroundColor = color;
  milk.setAttribute('aria-valuetext', name);
};
milk.addEventListener('input', pour);
pour();

/* Темна тема стоїть одразу, вибір відвідувача запам'ятовується */
const themeBtn = $('[data-theme-btn]');
const root = document.documentElement;
const label = () => {
  const light = root.dataset.theme === 'light';
  themeBtn.setAttribute('aria-label', light ? 'Увімкнути темну тему' : 'Увімкнути світлу тему');
  $('meta[name="theme-color"]').content = light ? '#fffaf3' : '#1b110b';
};
themeBtn.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('nazva3-theme', root.dataset.theme); } catch (e) { /* приватний режим */ }
  label();
});
label();
