/* Конструктор сайту: структура × стиль × палітра → живе превʼю і ціна.
   Ціни в доларах, «від». Заявки йдуть тим самим ключем Web3Forms, що й на головній. */
(() => {
  'use strict';
  const root = document.querySelector('[data-konstr]');
  if (!root) return;
  // На головній (data-konstr="home") конструктор — вікно під заголовком і не чіпає адресу сторінки
  const HOME = root.dataset.konstr === 'home';
  const CONFIG = {
    telegram: 'https://t.me/AWDBerd',
    web3formsKey: 'fdb98f6a-51c5-4fa8-8881-1e7145322c63'
  };
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ===== Мова: на en/ тексти перекладає словник із en.js ===== */
  const EN = document.documentElement.lang === 'en';
  const DICT = window.KONSTR_EN || {};
  const tr = (s) => {
    if (!EN) return s;
    if (DICT[s]) return DICT[s];
    return s
      .replace(/від (\d+) \$/g, 'from $$$1')
      .replace(/\+(\d+) \$/g, '+$$$1')
      .replace(/(\d+) (?:день|днів|дні)/g, (m, n) => `${n} ${n === '1' ? 'day' : 'days'}`)
      .replace(/від (?=\d)/g, 'from ')
      .replace(/ грн/g, ' UAH')
      .replace('/ ніч', '/ night')
      .replace(/^(Світлий|Темний)(?= ·)/, (m) => DICT[m]);
  };
  // Перекладає тексти між тегами та підписи полів у готовій розмітці
  const trHTML = (html) => (!EN ? html : html
    .replace(/>([^<>]+)</g, (m, s) => { const t = s.trim(); return t ? `>${s.replace(t, () => tr(t))}<` : m; })
    .replace(/(aria-label|placeholder)="([^"]*)"/g, (m, a, s) => `${a}="${tr(s)}"`));

  const HEAD = `
    <div class="k-panel__head">
      <h1>Зберіть свій сайт</h1>
      <p class="muted">Оберіть структуру, дизайн і кольори. Превʼю одразу показує, як виглядатиме сайт, а внизу — скільки він коштує.</p>
    </div>`;
  const TEMPLATE = `
  <section class="k-panel" aria-label="Налаштування сайту">
${HOME ? '' : HEAD}    <nav class="k-steps" aria-label="Кроки">
      <button type="button" class="k-steps__btn" data-step="0" aria-current="step"><b>1</b>Структура</button>
      <button type="button" class="k-steps__btn" data-step="1"><b>2</b>Дизайн</button>
      <button type="button" class="k-steps__btn" data-step="2"><b>3</b>Кольори</button>
      <button type="button" class="k-steps__btn" data-step="3"><b>4</b>Додатково</button>
      <button type="button" class="k-steps__btn" data-step="4"><b>5</b>Замовити</button>
    </nav>

    <div class="pane" data-pane="0">
      <h2 class="pane__h">Яка структура вам потрібна?</h2>
      <div class="k-field k-field--inline">
        <label for="biz">Назва вашого бізнесу <span class="muted">(зʼявиться в превʼю)</span></label>
        <input id="biz" type="text" maxlength="40" placeholder="Наприклад, Кавʼярня «Ранок»" autocomplete="organization">
      </div>
      <div class="opts" role="radiogroup" aria-label="Структура сайту" data-group="structure"></div>
    </div>

    <div class="pane" data-pane="1" hidden>
      <h2 class="pane__h">Оберіть стиль дизайну</h2>
      <div class="opts opts--2" role="radiogroup" aria-label="Стиль дизайну" data-group="style"></div>
    </div>

    <div class="pane" data-pane="2" hidden>
      <h2 class="pane__h">Оберіть кольори</h2>
      <div class="opts opts--2" role="radiogroup" aria-label="Палітра" data-group="palette"></div>
      <div class="custom">
        <label class="custom__pick">
          <input type="color" id="customColor" value="#c2410c">
          <span>Свій фірмовий колір</span>
        </label>
        <button type="button" class="link" id="customReset" hidden>Скинути</button>
      </div>
      <fieldset class="mode">
        <legend>Тема</legend>
        <label><input type="radio" name="mode" value="auto" checked> Як у стилі</label>
        <label><input type="radio" name="mode" value="light"> Світла</label>
        <label><input type="radio" name="mode" value="dark"> Темна</label>
      </fieldset>
    </div>

    <div class="pane" data-pane="3" hidden>
      <h2 class="pane__h">Що додати до сайту?</h2>
      <div class="extras" data-group="extras"></div>
    </div>

    <div class="pane" data-pane="4" hidden>
      <h2 class="pane__h">Ваше замовлення</h2>
      <dl class="summary" data-summary></dl>
      <form class="k-form" novalidate data-kform>
        <div class="k-field">
          <label for="k-f-name">Ваше імʼя</label>
          <input id="k-f-name" name="name" type="text" autocomplete="name" required maxlength="80" aria-describedby="k-e-name">
          <p class="k-field__error" id="k-e-name"></p>
        </div>
        <div class="k-field">
          <label for="k-f-contact">Telegram, телефон або email</label>
          <input id="k-f-contact" name="contact" type="text" required maxlength="120" aria-describedby="k-e-contact">
          <p class="k-field__error" id="k-e-contact"></p>
        </div>
        <div class="k-field">
          <label for="k-f-msg">Коментар <span class="muted">(необовʼязково)</span></label>
          <textarea id="k-f-msg" name="message" rows="3" maxlength="1500" placeholder="Що ще важливо: терміни, приклади сайтів, які подобаються"></textarea>
        </div>
        <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" aria-hidden="true" hidden>
        <button class="btn btn--solid btn--full" type="submit">Надіслати замовлення</button>
        <p class="k-form__status" role="status" aria-live="polite"></p>
      </form>
      <div class="share">
        <button type="button" class="btn btn--ghost" id="copyTg">Скопіювати й написати в Telegram</button>
        <button type="button" class="btn btn--ghost" id="copyLink">Скопіювати посилання на цей варіант</button>
      </div>
      <p class="note muted">Ціна орієнтовна. Точну суму і термін я назву після короткої розмови про ваш бізнес. Оплата частинами: 50 % на старті, 50 % після запуску.</p>
    </div>

    <div class="total">
      <div>
        <p class="total__label">Орієнтовно</p>
        <p class="total__sum"><span data-total>від 50 $</span> <span class="muted total__days" data-days>· 5 днів</span></p>
      </div>
      <div class="total__nav">
        <button type="button" class="btn btn--ghost" data-prev hidden>Назад</button>
        <button type="button" class="btn btn--solid" data-next>Далі</button>
      </div>
    </div>
  </section>

  <section class="stage" aria-label="Превʼю сайту">
    <div class="stage__bar">
      <div class="stage__dots" aria-hidden="true"><i></i><i></i><i></i></div>
      <p class="stage__url" data-url>vash-sait.com.ua</p>
      ${HOME ? '<a class="stage__full" href="konstruktor/" data-full>На весь екран</a>' : ''}
      <div class="device" role="group" aria-label="Розмір превʼю">
        <button type="button" data-device="desktop" aria-pressed="true">Компʼютер</button>
        <button type="button" data-device="mobile" aria-pressed="false">Телефон</button>
      </div>
    </div>
    <div class="stage__view">
      <div class="frame" data-frame>
        <div class="site" data-site aria-hidden="true"></div>
      </div>
    </div>
    <p class="stage__hint muted">Це макет для вибору напряму. Реальний сайт буде з вашими фото, текстами й контактами.</p>
  </section>`;

  /* ===== 10 структур ===== */
  const STRUCTURES = [
    {
      id: 'landing', name: 'Лендінг', desc: 'Одна сторінка під одну послугу чи акцію. Швидкий старт реклами.',
      price: 50, days: 5, brand: 'Студія йоги «Прана»', nav: ['Заняття', 'Ціни', 'Відгуки', 'Контакти'],
      hero: ['Йога, після якої хочеться жити', 'Перше заняття безкоштовно. Групи зранку і ввечері, 5 хвилин від метро.', 'Записатися'],
      sections: ['features', 'steps', 'reviews', 'form']
    },
    {
      id: 'vizytka', name: 'Сайт-візитка', desc: '3–5 сторінок: про компанію, послуги, роботи, контакти.',
      price: 75, days: 7, brand: 'Будівельна компанія «Мур»', nav: ['Про нас', 'Послуги', 'Обʼєкти', 'Контакти'],
      hero: ['Будуємо будинки, в яких живуть десятиліттями', 'Проєкт, кошторис і будівництво під ключ. 12 років, 140 зданих обʼєктів.', 'Отримати кошторис'],
      sections: ['about', 'services', 'gallery', 'contacts']
    },
    {
      id: 'shop', name: 'Інтернет-магазин', desc: 'Каталог, кошик, оплата, доставка Новою поштою.',
      price: 200, days: 21, brand: 'Кава «Зерно»', nav: ['Каталог', 'Доставка', 'Акції', 'Кошик (2)'],
      hero: ['Свіжообсмажена кава з доставкою завтра', 'Обсмажуємо щопонеділка. Від 500 грн доставка безкоштовна.', 'До каталогу'],
      sections: ['categories', 'products', 'features', 'reviews']
    },
    {
      id: 'catalog', name: 'Каталог без кошика', desc: 'Товари з цінами і кнопкою «Запитати». Для опту і виробництва.',
      price: 120, days: 12, brand: 'Меблі «Дуб і Ко»', nav: ['Каталог', 'Під замовлення', 'Про фабрику', 'Контакти'],
      hero: ['Меблі з масиву від виробника', 'Столи, ліжка, шафи. Робимо за вашими розмірами за 3 тижні.', 'Дивитися каталог'],
      sections: ['categories', 'products', 'steps', 'contacts']
    },
    {
      id: 'cafe', name: 'Кафе / ресторан', desc: 'Меню з цінами, фото залу, бронювання столика.',
      price: 90, days: 10, brand: 'Кавʼярня «Ранок»', nav: ['Меню', 'Сніданки', 'Зал', 'Бронь'],
      hero: ['Сніданки до 16:00 і найкращий флет-вайт району', 'Вул. Соборна, 12. Щодня з 8:00 до 22:00.', 'Забронювати столик'],
      sections: ['menu', 'gallery', 'form', 'contacts']
    },
    {
      id: 'beauty', name: 'Салон / барбершоп', desc: 'Прайс, майстри, роботи, онлайн-запис на час.',
      price: 90, days: 10, brand: 'Барбершоп «Бритва»', nav: ['Послуги', 'Майстри', 'Роботи', 'Запис'],
      hero: ['Стрижка, після якої не треба укладати', 'Чоловічі стрижки, борода, камуфляж сивини. Кава в подарунок.', 'Записатися онлайн'],
      sections: ['prices', 'team', 'gallery', 'form']
    },
    {
      id: 'portfolio', name: 'Портфоліо / особистий бренд', desc: 'Для фотографа, дизайнера, тренера, експерта.',
      price: 60, days: 6, brand: 'Олена Коваль, фотограф', nav: ['Роботи', 'Про мене', 'Ціни', 'Контакти'],
      hero: ['Знімаю людей такими, якими їх люблять', 'Весілля, сімʼї, портрети. Київ і вся Україна.', 'Обговорити зйомку'],
      sections: ['gallery', 'about', 'reviews', 'contacts']
    },
    {
      id: 'hotel', name: 'Готель / садиба', desc: 'Номери з цінами, послуги, бронювання дат.',
      price: 130, days: 14, brand: 'Садиба «Тиха гавань»', nav: ['Номери', 'Відпочинок', 'Фото', 'Бронювання'],
      hero: ['Тиша, озеро і чан під зорями', '8 будиночків у сосновому лісі за годину від Києва.', 'Перевірити дати'],
      sections: ['rooms', 'features', 'gallery', 'form']
    },
    {
      id: 'service', name: 'Сервіс / СТО / ремонт', desc: 'Послуги, прайс-таблиця, етапи роботи, питання.',
      price: 100, days: 10, brand: 'Автосервіс «Шестерня»', nav: ['Послуги', 'Ціни', 'Як працюємо', 'Контакти'],
      hero: ['Ремонт авто з гарантією 12 місяців', 'Діагностика за 30 хвилин. Показуємо старі деталі і пояснюємо кожну позицію.', 'Записатися на ремонт'],
      sections: ['services', 'pricetable', 'steps', 'faq']
    },
    {
      id: 'event', name: 'Подія / курс / вебінар', desc: 'Програма, спікери, таймер, реєстрація.',
      price: 70, days: 7, brand: 'Конференція «Малий бізнес 2027»', nav: ['Програма', 'Спікери', 'Квитки', 'FAQ'],
      hero: ['Один день, який перезапустить ваш бізнес', '14 березня · Київ, Арсенал · 12 спікерів, 600 учасників.', 'Зареєструватися'],
      sections: ['schedule', 'team', 'faq', 'form']
    }
  ];

  /* ===== 10 стилів дизайну ===== */
  const STYLES = [
    { id: 'minimal', name: 'Мінімалізм', desc: 'Багато повітря, тонкі лінії, нічого зайвого.', head: 'Manrope', text: 'Manrope', dark: false, hero: 'center', extra: 0 },
    { id: 'lux', name: 'Темний преміум', desc: 'Глибокий фон, тонка антиква, золоті акценти.', head: 'Cormorant Garamond', text: 'Manrope', dark: true, hero: 'full', extra: 10 },
    { id: 'brutal', name: 'Сміливий', desc: 'Товсті рамки, жорсткі тіні, великий шрифт.', head: 'Russo One', text: 'Rubik', dark: false, hero: 'split', extra: 0 },
    { id: 'soft', name: 'Мʼякий і дружній', desc: 'Круглі кути, мʼякі тіні, кнопки-пілюлі.', head: 'Nunito', text: 'Nunito', dark: false, hero: 'split', extra: 0 },
    { id: 'editorial', name: 'Журнальний', desc: 'Як глянцевий журнал: засічки, колонки, великі заголовки.', head: 'Playfair Display', text: 'Lora', dark: false, hero: 'editorial', extra: 5 },
    { id: 'neon', name: 'Неон / геймінг', desc: 'Темний фон, світіння, технічна сітка.', head: 'Exo 2', text: 'Exo 2', dark: true, hero: 'split', extra: 10 },
    { id: 'glass', name: 'Скло', desc: 'Напівпрозорі картки на кольоровому розмитому фоні.', head: 'Montserrat', text: 'Montserrat', dark: true, hero: 'center', extra: 10 },
    { id: 'eco', name: 'Еко / натуральний', desc: 'Теплий папір, органічні форми, спокій.', head: 'Lora', text: 'Onest', dark: false, hero: 'split', extra: 0 },
    { id: 'corp', name: 'Корпоративний', desc: 'Строго і надійно: верхня смуга контактів, цифри, сітка.', head: 'IBM Plex Sans', text: 'IBM Plex Sans', dark: false, hero: 'split', extra: 0 },
    { id: 'retro', name: 'Ретро', desc: 'Вінтажні рамки, штампи, крупний гротеск.', head: 'Rubik Mono One', text: 'Rubik', dark: false, hero: 'center', extra: 5 }
  ];

  /* ===== 10 палітр: a — акцент, b — другий колір, l — світлий фон, d — темний фон ===== */
  const PALETTES = [
    { id: 'terra', name: 'Теракота', a: '#C2410C', b: '#F59E0B', l: '#F6F1EA', d: '#1A1512' },
    { id: 'ocean', name: 'Океан', a: '#0369A1', b: '#06B6D4', l: '#F1F6F9', d: '#0B1620' },
    { id: 'forest', name: 'Ліс', a: '#15803D', b: '#84CC16', l: '#F2F5EE', d: '#0E1A12' },
    { id: 'grape', name: 'Виноград', a: '#7C3AED', b: '#EC4899', l: '#F6F3FB', d: '#150F22' },
    { id: 'gold', name: 'Графіт і золото', a: '#B08D57', b: '#E5C88F', l: '#F5F3EE', d: '#111111' },
    { id: 'coral', name: 'Корал', a: '#E11D48', b: '#FB923C', l: '#FBF3F3', d: '#1C0F12' },
    { id: 'electric', name: 'Електрик', a: '#2563EB', b: '#22D3EE', l: '#F3F5FB', d: '#0A0F1F' },
    { id: 'olive', name: 'Пісок і олива', a: '#6B7F3A', b: '#D4A373', l: '#F7F3EA', d: '#171812' },
    { id: 'mono', name: 'Монохром', a: '#18181B', b: '#71717A', l: '#FAFAFA', d: '#0A0A0A', da: '#F4F4F5' },
    { id: 'sun', name: 'Сонячний', a: '#EAB308', b: '#F97316', l: '#FFFBEB', d: '#1A1608' }
  ];

  const EXTRAS = [
    { id: 'en', name: 'Друга мова (англійська)', price: 15, days: 2 },
    { id: 'tg', name: 'Заявки одразу в Telegram', price: 8, days: 1 },
    { id: 'pay', name: 'Онлайн-оплата (LiqPay, monobank)', price: 30, days: 3 },
    { id: 'blog', name: 'Блог / новини', price: 20, days: 2 },
    { id: 'seo', name: 'Базове SEO і Google-карта', price: 10, days: 1 },
    { id: 'anim', name: 'Анімації при прокрутці', price: 10, days: 1 },
    { id: 'copy', name: 'Напишу тексти за вас', price: 15, days: 2 },
    { id: 'logo', name: 'Простий логотип', price: 20, days: 2 },
    { id: 'support', name: 'Підтримка 1 місяць', price: 10, days: 0 }
  ];

  const state = { s: 0, d: 0, c: 0, x: new Set(), custom: '', mode: 'auto', biz: '', step: 0, device: 'desktop' };

  /* ===== URL hash: #s=2&d=4&c=1&x=en,tg&m=dark&k=ff0000 ===== */
  const readParams = (str) => {
    const p = new URLSearchParams(str);
    const int = (k, max) => { const v = parseInt(p.get(k), 10); return v >= 0 && v < max ? v : null; };
    const s = int('s', STRUCTURES.length); if (s !== null) state.s = s;
    const d = int('d', STYLES.length); if (d !== null) state.d = d;
    const c = int('c', PALETTES.length); if (c !== null) state.c = c;
    (p.get('x') || '').split(',').forEach((id) => { if (EXTRAS.some((e) => e.id === id)) state.x.add(id); });
    if (['light', 'dark'].includes(p.get('m'))) state.mode = p.get('m');
    if (/^[0-9a-f]{6}$/i.test(p.get('k') || '')) state.custom = '#' + p.get('k');
    if (p.get('n')) state.biz = p.get('n').trim().slice(0, 40);
  };
  const hashOf = () => {
    const p = new URLSearchParams({ s: state.s, d: state.d, c: state.c });
    if (state.x.size) p.set('x', [...state.x].join(','));
    if (state.mode !== 'auto') p.set('m', state.mode);
    if (state.custom) p.set('k', state.custom.slice(1));
    if (state.biz) p.set('n', state.biz);
    return p.toString();
  };
  const writeHash = () => {
    if (HOME) $('[data-full]').href = shareUrl();
    else history.replaceState(null, '', '#' + hashOf());
  };

  const applyParams = (str) => {
    Object.assign(state, { s: 0, d: 0, c: 0, x: new Set(), custom: '', mode: 'auto' });
    readParams(str);
  };
  const shareUrl = () => (HOME ? new URL(`konstruktor/#${hashOf()}`, document.baseURI).href : location.href);

  /* ===== Option cards ===== */
  const mini = (st) => st.sections.map((k) => `<i class="mini__${k}"></i>`).join('');
  const renderOptions = () => {
    $('[data-group="structure"]').innerHTML = trHTML(STRUCTURES.map((o, i) => `
      <button type="button" class="opt" role="radio" data-i="${i}">
        <span class="mini" aria-hidden="true"><i class="mini__hero"></i>${mini(o)}</span>
        <span class="opt__body">
          <span class="opt__name">${o.name}</span>
          <span class="opt__desc">${o.desc}</span>
          <span class="opt__meta">від ${o.price} $ · ${o.days} днів</span>
        </span>
      </button>`).join(''));

    $('[data-group="style"]').innerHTML = trHTML(STYLES.map((o, i) => `
      <button type="button" class="opt opt--style" role="radio" data-i="${i}">
        <span class="sw sw--${o.id}${o.dark ? ' is-dark' : ''}" aria-hidden="true" data-font="${o.head}">
          <b>Аа</b><em></em><em></em>
        </span>
        <span class="opt__body">
          <span class="opt__name">${o.name}</span>
          <span class="opt__desc">${o.desc}</span>
          <span class="opt__meta">${o.dark ? 'Темний' : 'Світлий'}${o.extra ? ` · +${o.extra} $` : ''}</span>
        </span>
      </button>`).join(''));

    $('[data-group="palette"]').innerHTML = trHTML(PALETTES.map((o, i) => `
      <button type="button" class="opt opt--pal" role="radio" data-i="${i}">
        <span class="dots" aria-hidden="true">
          ${[o.a, o.b, o.l, o.d].map((c) => `<i data-bg="${c}"></i>`).join('')}
        </span>
        <span class="opt__name">${o.name}</span>
      </button>`).join(''));

    $('[data-group="extras"]').innerHTML = trHTML(EXTRAS.map((o) => `
      <label class="extra">
        <input type="checkbox" value="${o.id}">
        <span class="extra__name">${o.name}</span>
        <span class="extra__price">+${o.price} $</span>
      </label>`).join(''));

    // CSP не пускає inline style="", тож кольори й шрифти ставимо через CSSOM
    $$('[data-bg]').forEach((el) => { el.style.background = el.dataset.bg; });
    $$('[data-font]').forEach((el) => { el.style.setProperty('--hf', `'${el.dataset.font}'`); });
  };

  const syncOptions = () => {
    const mark = (group, idx) => $$(`[data-group="${group}"] .opt`).forEach((b, i) => {
      b.setAttribute('aria-checked', String(i === idx));
      b.tabIndex = i === idx ? 0 : -1;
    });
    mark('structure', state.s);
    mark('style', state.d);
    mark('palette', state.custom ? -1 : state.c);
    $$('[data-group="extras"] input').forEach((inp) => { inp.checked = state.x.has(inp.value); });
    $(`input[name="mode"][value="${state.mode}"]`).checked = true;
    $('#customReset').hidden = !state.custom;
    if (state.custom) $('#customColor').value = state.custom;
  };

  /* ===== Colors ===== */
  const hexToRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const lum = (h) => {
    const [r, g, b] = hexToRgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const onColor = (h) => (lum(h) > 0.36 ? '#111111' : '#FFFFFF');

  const themeVars = () => {
    const st = STYLES[state.d];
    const pal = PALETTES[state.c];
    const dark = state.mode === 'auto' ? st.dark : state.mode === 'dark';
    let a = state.custom || pal.a;
    if (dark && !state.custom && pal.da) a = pal.da;
    const bg = dark ? pal.d : pal.l;
    const ink = dark ? pal.l : pal.d;
    return {
      dark,
      vars: {
        '--a': a, '--b': pal.b, '--on-a': onColor(a), '--bg': bg, '--ink': ink,
        '--hf': `'${st.head}'`, '--tf': `'${st.text}'`
      }
    };
  };

  /* ===== Preview sections ===== */
  const ph = (n, cls = '') => `<span class="ph ph--${n % 6} ${cls}"></span>`;
  const cta = (t, ghost) => `<span class="s-btn${ghost ? ' s-btn--ghost' : ''}">${esc(t)}</span>`;
  const head = (t, sub) => `<div class="s-head"><h3>${esc(t)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`;

  const CONTENT = {
    features: (st) => ({
      landing: ['Маленькі групи', 'До 8 людей, тренер бачить кожного', 'Для початківців', 'Пояснюємо кожну позу з нуля', 'Ранок і вечір', 'Заняття о 7:30 і 19:00'],
      shop: ['Свіжа обсмажка', 'Відправляємо до 7 днів після обсмаження', 'Доставка завтра', 'Нова пошта по всій Україні', 'Повернення 14 днів', 'Не сподобалась — заміна'],
      hotel: ['Чан і сауна', 'На дровах, біля самої води', 'Риболовля', 'Човни і снасті безкоштовно', 'Можна з тваринами', 'Окрема огороджена територія']
    }[st.id] || ['Якість', 'Перевіряємо кожну деталь', 'Швидко', 'Від заявки до результату за 2 дні', 'Гарантія', '12 місяців на всі роботи']),
    reviews: ['«Ходжу пів року, спина вперше не болить. Дякую!» — Ірина', '«Все чітко, вчасно і без сюрпризів у ціні.» — Андрій', '«Рекомендую друзям, уже троє теж прийшли.» — Марта']
  };

  const SEC = {
    features: (st) => {
      const f = CONTENT.features(st);
      return `<section class="s-sec">${head('Чому обирають нас')}<div class="s-grid s-grid--3">${[0, 2, 4].map((i, n) => `
        <div class="s-card"><span class="s-ico">${n + 1}</span><h4>${f[i]}</h4><p>${f[i + 1]}</p></div>`).join('')}</div></section>`;
    },
    steps: () => `<section class="s-sec s-sec--alt">${head('Як ми працюємо')}<ol class="s-steps">${['Заявка', 'Дзвінок і розрахунок', 'Робота', 'Результат'].map((t, i) => `<li><b>0${i + 1}</b>${t}</li>`).join('')}</ol></section>`,
    reviews: () => `<section class="s-sec">${head('Відгуки')}<div class="s-grid s-grid--3">${CONTENT.reviews.map((r) => `<blockquote class="s-card s-quote"><span class="s-stars">★★★★★</span>${r}</blockquote>`).join('')}</div></section>`,
    form: (st) => {
      const t = { cafe: 'Забронювати столик', hotel: 'Перевірити вільні дати', beauty: 'Онлайн-запис', event: 'Реєстрація', landing: 'Запис на пробне заняття' }[st.id] || 'Залишити заявку';
      const f = { cafe: ['Дата', 'Час', 'Гостей'], hotel: ['Заїзд', 'Виїзд', 'Гостей'], beauty: ['Послуга', 'Майстер', 'Час'], event: ['Імʼя', 'Email', 'Тип квитка'] }[st.id] || ['Імʼя', 'Телефон', 'Зручний час'];
      return `<section class="s-sec s-sec--band"><div class="s-formwrap"><div>${head(t, 'Відповімо протягом 15 хвилин у робочий час.')}</div>
        <div class="s-form">${f.map((x) => `<span class="s-input">${x}</span>`).join('')}${cta('Надіслати')}</div></div></section>`;
    },
    about: () => `<section class="s-sec"><div class="s-split">${ph(2, 'ph--tall')}<div>${head('Про нас', 'Ми — команда, яка робить свою справу 12 років. Без посередників, з власним виробництвом і гарантією на кожну роботу.')}
      <div class="s-stats"><div><b>12</b>років</div><div><b>140+</b>проєктів</div><div><b>4.9</b>рейтинг</div></div></div></div></section>`,
    services: (st) => {
      const list = st.id === 'service'
        ? ['Діагностика', 'Ходова', 'Двигун', 'Електрика', 'Шиномонтаж', 'Кондиціонер']
        : ['Проєктування', 'Фундамент', 'Стіни і дах', 'Інженерія', 'Оздоблення', 'Ландшафт'];
      return `<section class="s-sec">${head('Послуги')}<div class="s-grid s-grid--3">${list.map((x, i) => `<div class="s-card s-card--row"><span class="s-ico">${i + 1}</span><div><h4>${x}</h4><p>від ${(i + 2) * 350} грн</p></div></div>`).join('')}</div></section>`;
    },
    gallery: () => `<section class="s-sec">${head('Наші роботи')}<div class="s-gallery">${[0, 1, 2, 3, 4].map((n) => ph(n)).join('')}</div></section>`,
    contacts: () => `<section class="s-sec s-sec--alt"><div class="s-split"><div>${head('Контакти')}<ul class="s-list"><li><b>Телефон</b>+380 67 000 00 00</li><li><b>Адреса</b>вул. Соборна, 12</li><li><b>Графік</b>Пн–Сб, 9:00–19:00</li></ul>${cta('Написати в Telegram')}</div><span class="s-map"><i></i></span></div></section>`,
    categories: (st) => {
      const c = st.id === 'shop' ? ['Зернова', 'Мелена', 'Дріп-пакети', 'Аксесуари'] : ['Столи', 'Ліжка', 'Шафи', 'Стільці'];
      return `<section class="s-sec s-sec--tight"><div class="s-cats">${c.map((x, i) => `<span class="s-cat">${ph(i + 1, 'ph--dot')}${x}</span>`).join('')}</div></section>`;
    },
    products: (st) => {
      const shop = st.id === 'shop';
      const items = shop
        ? [['Ефіопія Іргачефф', 420], ['Колумбія Супремо', 380], ['Бразилія Сантос', 340], ['Кенія АА', 460]]
        : [['Стіл «Кряж»', 18500], ['Ліжко «Сон»', 24000], ['Шафа «Лісова»', 31000], ['Стілець «Тесля»', 3900]];
      return `<section class="s-sec">${head(shop ? 'Хіти продажу' : 'Каталог')}<div class="s-grid s-grid--4">${items.map(([n, p], i) => `
        <div class="s-prod">${ph(i + 2, 'ph--sq')}<h4>${n}</h4><p class="s-price">${p.toLocaleString('uk-UA')} грн</p>${cta(shop ? 'У кошик' : 'Запитати ціну', !shop)}</div>`).join('')}</div></section>`;
    },
    menu: () => `<section class="s-sec">${head('Меню', 'Сніданки до 16:00')}<div class="s-menu">${[['Сирники зі сметаною', 145], ['Шакшука', 165], ['Боул з лососем', 235], ['Флет-вайт', 75], ['Круасан з мигдалем', 85], ['Лимонад маракуя', 90]].map(([n, p]) => `<div class="s-menu__row"><span>${n}</span><i></i><b>${p} ₴</b></div>`).join('')}</div></section>`,
    prices: () => `<section class="s-sec">${head('Послуги і ціни')}<div class="s-menu">${[['Чоловіча стрижка', 450], ['Стрижка машинкою', 300], ['Борода', 300], ['Стрижка + борода', 650], ['Камуфляж сивини', 350], ['Дитяча стрижка', 350]].map(([n, p]) => `<div class="s-menu__row"><span>${n}</span><i></i><b>${p} ₴</b></div>`).join('')}</div></section>`,
    team: (st) => {
      const ev = st.id === 'event';
      const names = ev ? [['Марина Лис', 'Маркетинг'], ['Остап Гай', 'Фінанси'], ['Ліна Бере', 'Продажі'], ['Іван Сокіл', 'HR']] : [['Тарас', 'Топ-барбер'], ['Макс', 'Барбер'], ['Влад', 'Барбер'], ['Денис', 'Молодший барбер']];
      return `<section class="s-sec s-sec--alt">${head(ev ? 'Спікери' : 'Майстри')}<div class="s-grid s-grid--4">${names.map(([n, r], i) => `<div class="s-person">${ph(i + 1, 'ph--round')}<h4>${n}</h4><p>${r}</p></div>`).join('')}</div></section>`;
    },
    rooms: () => `<section class="s-sec">${head('Номери і будиночки')}<div class="s-grid s-grid--3">${[['Будиночок біля озера', 3200, '2 гостей'], ['Сімейний котедж', 4800, '4–6 гостей'], ['Шале з каміном', 5600, '4 гостей']].map(([n, p, g], i) => `
      <div class="s-prod">${ph(i, 'ph--wide')}<h4>${n}</h4><p>${g}</p><p class="s-price">${p.toLocaleString('uk-UA')} ₴ / ніч</p></div>`).join('')}</div></section>`,
    pricetable: () => `<section class="s-sec s-sec--alt">${head('Ціни')}<div class="s-table">${[['Компʼютерна діагностика', '400 ₴'], ['Заміна масла і фільтрів', '350 ₴'], ['Заміна гальмівних колодок', '500 ₴'], ['Розвал-сходження', '600 ₴'], ['Заправка кондиціонера', '900 ₴']].map(([n, p]) => `<div><span>${n}</span><b>${p}</b></div>`).join('')}</div></section>`,
    faq: () => `<section class="s-sec">${head('Питання')}<div class="s-faq">${['Скільки це коштує?', 'Скільки часу займе?', 'Чи є гарантія?', 'Як оплатити?'].map((q, i) => `<div class="s-faq__q${i === 0 ? ' is-open' : ''}"><span>${q}</span><b>${i === 0 ? '−' : '+'}</b>${i === 0 ? '<p>Ціну називаємо до початку роботи, і вона не змінюється.</p>' : ''}</div>`).join('')}</div></section>`,
    schedule: () => `<section class="s-sec">${head('Програма дня')}<div class="s-table s-table--time">${[['09:30', 'Реєстрація і кава'], ['10:00', 'Як залучати клієнтів без бюджету'], ['11:30', 'Фінанси малого бізнесу'], ['13:00', 'Обід і нетворкінг'], ['14:00', 'Продажі через месенджери']].map(([t, n]) => `<div><b>${t}</b><span>${n}</span></div>`).join('')}</div></section>`
  };

  const heroHTML = (st, style, brand) => {
    const [h, sub, btn] = st.hero;
    const extra = st.id === 'event'
      ? `<div class="s-timer">${[['12', 'днів'], ['08', 'год'], ['41', 'хв']].map(([n, l]) => `<span><b>${n}</b>${l}</span>`).join('')}</div>`
      : style.id === 'corp' ? '<div class="s-stats s-stats--hero"><div><b>12</b>років</div><div><b>140+</b>клієнтів</div><div><b>24/7</b>звʼязок</div></div>' : '';
    const text = `<div class="s-hero__text">${style.id === 'retro' ? '<span class="s-stamp">з 2014</span>' : ''}<p class="s-eyebrow">${esc(brand)}</p><h2>${esc(h)}</h2><p class="s-lead">${esc(sub)}</p><div class="s-actions">${cta(btn)}${cta('Детальніше', true)}</div>${extra}</div>`;
    const art = `<div class="s-hero__art">${ph(0, 'ph--hero')}${style.id === 'soft' || style.id === 'eco' ? '<span class="s-blob"></span>' : ''}</div>`;
    return `<section class="s-hero s-hero--${style.hero}">${style.hero === 'full' ? `${ph(0, 'ph--bg')}<div class="s-hero__veil"></div>` : ''}${text}${style.hero === 'split' || style.hero === 'editorial' ? art : ''}</section>`;
  };

  const renderSite = () => {
    const st = STRUCTURES[state.s];
    const style = STYLES[state.d];
    const brand = state.biz || tr(st.brand);
    const { dark, vars } = themeVars();
    const site = $('[data-site]');
    site.className = `site st-${style.id}${dark ? ' is-dark' : ''}`;
    Object.entries(vars).forEach(([k, v]) => site.style.setProperty(k, v));

    const short = brand.replace(/^.*[«“](.+)[»”]$/, '$1').split(',')[0];
    const topbar = style.id === 'corp' ? '<div class="s-topbar"><span>+380 67 000 00 00</span><span>Пн–Пт 9:00–18:00</span><span>info@company.ua</span></div>' : '';
    const nav = `${topbar}<header class="s-nav"><span class="s-logo"><i></i>${esc(short)}</span><nav>${st.nav.map((n) => `<span>${n}</span>`).join('')}</nav>${cta(st.hero[2])}<span class="s-burger"><i></i><i></i></span></header>`;
    const body = st.sections.map((k) => SEC[k](st)).join('');
    const foot = `<footer class="s-foot"><span class="s-logo"><i></i>${esc(short)}</span><span>© 2027 ${esc(brand)}</span><span>Instagram · Telegram · Facebook</span></footer>`;
    site.innerHTML = trHTML(nav + heroHTML(st, style, brand) + body + foot);

    const slug = short.toLowerCase().replace(/[«»"'.,]/g, '').trim();
    $('[data-url]').textContent = `${translit(slug) || 'your-site'}${EN ? '.com' : '.com.ua'}`;
  };

  const TR = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia', 'ʼ': '', ы: 'y', э: 'e', ё: 'io', ъ: '' };
  const translit = (s) => [...s].map((ch) => (ch in TR ? TR[ch] : ch)).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);

  /* ===== Price ===== */
  const calc = () => {
    const st = STRUCTURES[state.s];
    const style = STYLES[state.d];
    let price = st.price + style.extra;
    let days = st.days;
    EXTRAS.forEach((e) => { if (state.x.has(e.id)) { price += e.price; days += e.days; } });
    return { price, days };
  };
  const plural = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'день' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'дні' : 'днів');

  // t — перекладач: на сторінці tr, у листі із заявкою тексти лишаються українською
  const summaryRows = (t = tr) => {
    const st = STRUCTURES[state.s];
    const style = STYLES[state.d];
    const pal = PALETTES[state.c];
    const { dark } = themeVars();
    const { price, days } = calc();
    const extras = EXTRAS.filter((e) => state.x.has(e.id)).map((e) => `${t(e.name)} ${t(`(+${e.price} $)`)}`);
    return [
      ['Бізнес', state.biz || '—'],
      ['Структура', `${t(st.name)} ${t(`(від ${st.price} $)`)}`],
      ['Дизайн', `${t(style.name)}${style.extra ? ` ${t(`(+${style.extra} $)`)}` : ''}`],
      ['Кольори', `${state.custom ? `${t('Свій колір')} ${state.custom.toUpperCase()}` : t(pal.name)}, ${t(dark ? 'темна тема' : 'світла тема')}`],
      ['Додатково', extras.length ? extras.join(', ') : '—'],
      ['Разом', t(`від ${price} $ · ${days} ${plural(days)}`)]
    ].map(([k, v]) => [t(k), v]);
  };

  const update = () => {
    const { price, days } = calc();
    $('[data-total]').textContent = tr(`від ${price} $`);
    $('[data-days]').textContent = tr(`· ${days} ${plural(days)}`);
    $('[data-summary]').innerHTML = summaryRows().map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
    syncOptions();
    renderSite();
    writeHash();
  };

  /* ===== Steps ===== */
  const LAST = 4;
  const goStep = (n, focus) => {
    state.step = Math.max(0, Math.min(LAST, n));
    $$('.pane').forEach((p) => { p.hidden = Number(p.dataset.pane) !== state.step; });
    $$('.k-steps__btn').forEach((b) => {
      const i = Number(b.dataset.step);
      if (i === state.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('is-done', i < state.step);
    });
    root.classList.toggle('is-order', state.step === LAST);
    $('[data-prev]').hidden = state.step === 0;
    $('[data-next]').hidden = state.step === LAST;
    if (focus) {
      const h = $(`.pane[data-pane="${state.step}"] .pane__h`);
      h.tabIndex = -1; h.focus({ preventScroll: true });
      if (HOME && matchMedia('(min-width: 861px)').matches) $('.k-panel').scrollTop = 0;
      else $('.k-panel').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  };

  /* ===== Events ===== */
  const bindRadios = (group, key) => {
    const wrap = $(`[data-group="${group}"]`);
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('.opt'); if (!b) return;
      state[key] = Number(b.dataset.i);
      if (key === 'c') state.custom = '';
      update();
    });
    wrap.addEventListener('keydown', (e) => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      const opts = $$('.opt', wrap);
      const cur = Math.max(0, opts.indexOf(document.activeElement));
      const next = (cur + keys[e.key] + opts.length) % opts.length;
      state[key] = next;
      if (key === 'c') state.custom = '';
      update();
      opts[next].focus();
    });
  };

  /* ===== Шрифти стилів: вантажимо після сторінки, щоб не тримати перший екран ===== */
  const loadFonts = () => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;800&family=Cormorant+Garamond:wght@500;600&family=Russo+One&family=Nunito:wght@400;700;800&family=Playfair+Display:ital,wght@0,600;0,800;1,600&family=Lora:wght@400;600&family=Exo+2:wght@400;600;800&family=Montserrat:wght@400;600;800&family=IBM+Plex+Sans:wght@400;600&family=Rubik+Mono+One&family=Rubik:wght@400;600&display=swap';
    document.head.appendChild(l);
  };

  /* Кнопки на головній: data-preset="s=4&d=7&c=1" одразу ставить варіант у конструкторі */
  const bindPresets = () => {
    /* «Замовити сайт» під конструктором: відкриває замовлення з уже вибраним варіантом */
    const order = document.querySelector('[data-konstr-order]');
    if (order) order.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      goStep(LAST, true);
      root.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    const live = () => root.classList.add('is-live');
    root.addEventListener('pointerdown', live);
    root.addEventListener('focusin', live);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-preset]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      applyParams(a.dataset.preset);
      update();
      goStep(0, false);
      $('.stage__view').scrollTop = 0;
      root.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      const cur = $('[data-group="structure"] [aria-checked="true"]');
      if (cur) cur.focus({ preventScroll: true });
    });
  };

  const init = () => {
    loadFonts();
    root.innerHTML = trHTML(TEMPLATE);
    readParams(HOME ? root.dataset.start || '' : location.hash.slice(1));
    if (HOME) bindPresets();
    $('#biz').value = state.biz;
    renderOptions();
    bindRadios('structure', 's');
    bindRadios('style', 'd');
    bindRadios('palette', 'c');

    $('[data-group="extras"]').addEventListener('change', (e) => {
      const inp = e.target; if (inp.type !== 'checkbox') return;
      if (inp.checked) state.x.add(inp.value); else state.x.delete(inp.value);
      update();
    });
    $('#customColor').addEventListener('input', (e) => { state.custom = e.target.value; update(); });
    $('#customReset').addEventListener('click', () => { state.custom = ''; update(); });
    $$('input[name="mode"]').forEach((r) => r.addEventListener('change', () => { state.mode = r.value; update(); }));
    let t;
    $('#biz').addEventListener('input', (e) => {
      clearTimeout(t);
      t = setTimeout(() => { state.biz = e.target.value.trim().slice(0, 40); update(); }, 120);
    });

    $$('.k-steps__btn').forEach((b) => b.addEventListener('click', () => goStep(Number(b.dataset.step), true)));
    $('[data-next]').addEventListener('click', () => goStep(state.step + 1, true));
    $('[data-prev]').addEventListener('click', () => goStep(state.step - 1, true));

    $$('[data-device]').forEach((b) => b.addEventListener('click', () => {
      state.device = b.dataset.device;
      $$('[data-device]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $('[data-frame]').classList.toggle('is-mobile', state.device === 'mobile');
    }));

    const textSummary = () => [tr('Привіт! Хочу сайт з конструктора:'), ...summaryRows().map(([k, v]) => `${k}: ${v}`), '', shareUrl()].join('\n');
    const copy = async (text, btn, done) => {
      const old = btn.textContent;
      try { await navigator.clipboard.writeText(text); btn.textContent = tr(done); } catch { btn.textContent = tr('Не вдалося скопіювати'); }
      setTimeout(() => { btn.textContent = old; }, 2200);
    };
    $('#copyLink').addEventListener('click', (e) => copy(shareUrl(), e.currentTarget, 'Посилання скопійовано'));
    $('#copyTg').addEventListener('click', (e) => {
      copy(textSummary(), e.currentTarget, 'Скопійовано — вставте в чат');
      window.open(CONFIG.telegram, '_blank', 'noopener');
    });

    initForm();
    update();
    goStep(0, false);
  };

  /* ===== Order form ===== */
  const initForm = () => {
    const form = $('[data-kform]');
    const status = $('.k-form__status', form);
    const btn = $('button[type="submit"]', form);
    const say = (msg, bad) => { status.textContent = tr(msg); status.classList.toggle('is-bad', !!bad); };
    const rules = {
      name: { el: $('#k-f-name'), err: $('#k-e-name'), test: (v) => v.trim().length >= 2, msg: 'Напишіть, як до вас звертатися' },
      contact: { el: $('#k-f-contact'), err: $('#k-e-contact'), test: (v) => v.trim().length >= 4, msg: 'Залиште Telegram, телефон або email' }
    };
    const check = (r) => {
      const ok = r.test(r.el.value);
      r.el.setAttribute('aria-invalid', String(!ok));
      r.err.textContent = ok ? '' : tr(r.msg);
      return ok;
    };
    Object.values(rules).forEach((r) => r.el.addEventListener('blur', () => { if (r.el.value) check(r); }));
    let sending = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending) return;
      say('');
      const ok = Object.values(rules).map(check);
      if (ok.includes(false)) { Object.values(rules).find((r) => r.el.getAttribute('aria-invalid') === 'true').el.focus(); return; }
      const data = new FormData(form);
      if (data.get('botcheck')) return;
      const name = String(data.get('name')).trim();
      const contact = String(data.get('contact')).trim();
      const message = String(data.get('message') || '').trim();
      const payload = {
        access_key: CONFIG.web3formsKey,
        subject: `Конструктор${EN ? ' (EN)' : ''}: ${STRUCTURES[state.s].name}, ${STYLES[state.d].name} — ${name}`,
        from_name: 'Портфоліо — конструктор сайту',
        "Ім'я": name,
        'Контакт': contact,
        'Коментар': message || '—'
      };
      summaryRows((s) => s).forEach(([k, v]) => { payload[k] = v; });
      payload['Посилання на варіант'] = shareUrl();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) payload.replyto = contact;

      sending = true; btn.disabled = true; say('Надсилаю…');
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) throw new Error(json.message || `HTTP ${res.status}`);
        form.reset();
        Object.values(rules).forEach((r) => r.el.removeAttribute('aria-invalid'));
        say('Дякую! Замовлення отримав, напишу вам протягом дня.');
      } catch {
        say('Не вдалося надіслати. Натисніть «Скопіювати й написати в Telegram» нижче.', true);
      } finally { sending = false; btn.disabled = false; }
    });
  };

  init();
})();
