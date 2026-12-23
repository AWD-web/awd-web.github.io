/* Налаштування контактів: сюди приходять заявки з форми.
   web3formsKey — ключ з https://web3forms.com (вводите свою пошту, ключ приходить листом).
   Поки ключ порожній, форма відкриває поштову програму відвідувача, як раніше. */
const CONFIG = {
  email: 'arsenbogun9835@gmail.com',
  telegram: 'https://t.me/AWDBerd',
  web3formsKey: 'fdb98f6a-51c5-4fa8-8881-1e7145322c63'
};

(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* UI texts: Ukrainian page (lang="uk") or English page en/ (lang="en") */
  const EN = document.documentElement.lang === 'en';
  const T = EN ? {
    like: 'I want a website like',
    menuClose: 'Close menu', menuOpen: 'Open menu',
    errName: 'Tell me what to call you',
    errContact: 'Leave your Telegram, phone or email so I can reply',
    errMsg: 'Write a few words about your business',
    mailOpened: 'Opening your email app with a ready message. If it did not open, message me on Telegram.',
    sending: 'Sending…',
    sent: 'Thank you! Request received, I will reply the same day.',
    failed: 'Could not send. Message me on Telegram @AWDBerd or try again.'
  } : {
    like: 'Хочу сайт, схожий на',
    menuClose: 'Закрити меню', menuOpen: 'Відкрити меню',
    errName: 'Напишіть, як до вас звертатися',
    errContact: 'Залиште Telegram, телефон або email, щоб я міг відповісти',
    errMsg: 'Напишіть кілька слів про ваш бізнес',
    mailOpened: 'Відкриваю вашу пошту з готовим листом. Якщо вона не відкрилась — напишіть мені в Telegram.',
    sending: 'Надсилаю…',
    sent: 'Дякую! Заявку отримав, відповім того ж дня.',
    failed: 'Не вдалося надіслати. Напишіть мені в Telegram @AWDBerd або спробуйте ще раз.'
  };

  /* Year */
  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  /* Nav: border on scroll */
  const nav = $('[data-nav]');
  const onScrollNav = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);

  /* Mobile menu */
  const toggle = $('[data-toggle]');
  const menu = $('#menu');
  const setMenu = (open, focusBack = false) => {
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? T.menuClose : T.menuOpen);
    if (open) { const first = $('a', menu); if (first) first.focus(); }
    else if (focusBack) toggle.focus();
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false, true);
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });

  /* Phone bar: hidden while the hero, the constructor or the form is on screen.
     The order bar also hides next to an in-page order button, so there are never two at once */
  const bars = $$('[data-phonebar]');
  const seen = new Map();
  if (bars.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target, e.isIntersecting));
      const shown = Array.from(seen.keys()).filter((el) => seen.get(el));
      const hide = shown.some((el) => !el.matches('.order'));
      bars.forEach((b) => b.classList.toggle('is-visible',
        !hide && !(shown.length && b.matches('.phonebar')) && window.scrollY > 200));
    });
    [$('#top'), $('#konstruktor'), $('#contact'), $('.footer'), ...$$('.order')].forEach((el) => el && io.observe(el));
  }

  /* Works catalogue: filter chips */
  const filters = $('[data-filters]');
  if (filters) {
    filters.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-f]');
      if (!chip) return;
      $$('[data-f]', filters).forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      $$('[data-tags]').forEach((card) => {
        card.hidden = !!chip.dataset.f && !card.dataset.tags.split(' ').includes(chip.dataset.f);
      });
    });
  }

  /* "Хочу схожий" for custom 3D sites: the form opens with the work already named */
  $$('[data-like]').forEach((a) => a.addEventListener('click', () => {
    const msg = $('#f-msg');
    if (!msg.value.trim()) msg.value = `${T.like} ${a.dataset.like}. `;
  }));
  /* Те саме для кнопки «Хочу такий сайт» усередині концептів: ?like=Ваша назва 1#contact */
  const like = new URLSearchParams(location.search).get('like');
  if (like && $('#f-msg') && !$('#f-msg').value.trim()) $('#f-msg').value = `${T.like} ${like.slice(0, 40)}. `;

  /* Form: validate, then send through Web3Forms (lead arrives by email).
     Without a key, or if sending fails, fall back to the visitor's mail app. */
  const form = $('[data-form]');
  if (form) {
    const status = $('.form__status', form);
    const submitBtn = $('button[type="submit"]', form);
    const say = (text, isError = false) => {
      status.textContent = text;
      status.classList.toggle('is-error', isError);
    };
    const rules = {
      name: { el: $('#f-name'), err: $('#e-name'), msg: T.errName },
      contact: { el: $('#f-contact'), err: $('#e-contact'), msg: T.errContact },
      message: { el: $('#f-msg'), err: $('#e-msg'), msg: T.errMsg }
    };
    const check = (r) => {
      const ok = r.el.value.trim().length >= 2;
      r.el.setAttribute('aria-invalid', String(!ok));
      r.err.textContent = ok ? '' : r.msg;
      return ok;
    };
    Object.values(rules).forEach((r) => r.el.addEventListener('blur', () => { if (r.el.value) check(r); }));
    const openMail = (subject, body) => {
      window.location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    };
    let sending = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending) return;
      say('');
      const results = Object.values(rules).map(check);
      if (results.includes(false)) {
        const firstBad = Object.values(rules).find((r) => r.el.getAttribute('aria-invalid') === 'true');
        if (firstBad) firstBad.el.focus();
        return;
      }
      const data = new FormData(form);
      if (data.get('botcheck')) return; // honeypot ticked: a bot, drop silently
      const name = String(data.get('name')).trim();
      const contact = String(data.get('contact')).trim();
      const type = String(data.get('type'));
      const message = String(data.get('message')).trim();
      // Lead emails stay in Ukrainian for me; (EN) marks a request from the English page
      const subject = `Заявка на сайт${EN ? ' (EN)' : ''}: ${type}`;
      const body = [`Ім'я: ${name}`, `Контакт: ${contact}`, `Тип сайту: ${type}`, '', message].join('\n');

      if (!CONFIG.web3formsKey) {
        openMail(subject, body);
        say(T.mailOpened);
        return;
      }

      sending = true;
      submitBtn.disabled = true;
      say(T.sending);
      const payload = {
        access_key: CONFIG.web3formsKey,
        subject,
        from_name: 'Портфоліо — заявка',
        "Ім'я": name,
        'Контакт': contact,
        'Тип сайту': type,
        'Про бізнес': message
      };
      // If the contact is an email, "Reply" in Gmail goes straight to the client
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) payload.replyto = contact;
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
        say(T.sent);
      } catch (err) {
        say(T.failed, true);
      } finally {
        sending = false;
        submitBtn.disabled = false;
      }
    });
  }

  /* Scroll loop */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { onScrollNav(); ticking = false; });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScrollNav();
})();
