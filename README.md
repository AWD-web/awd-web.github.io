# Портфоліо — AWD

Односторінковий сайт: чистий HTML, CSS і JavaScript, без збірки.

| Файл | Що це |
|---|---|
| `index.html` | Уся розмітка й тексти |
| `en/index.html` | Англійська версія (та сама розмітка, шляхи через `../`). Змінили текст чи ціну в `index.html` — змініть і тут. Перемикач UA/EN — кнопка `.lang` у шапці |
| `konstruktor/`, `en/konstruktor/` | Конструктор сайту, окрема сторінка. На головну веде кнопка «Конструктор» у шапці й блок `#konstruktor` |
| `styles.css` | Стилі (кольори й шрифти — змінні на початку файлу, `:root`) |
| `script.js` | Меню, анімація тексту, форма заявки. Пошта, Telegram і ключ Web3Forms (заявки на пошту) — в `CONFIG` на першому рядку |
| `crew.js`, `crew.css`, `intro-flag.js` | Маленькі клоди: на старті складають перший екран, потім гуляють по сайту. Хто де стоїть — масив `crewPlan` у `crew.js` |
| `assets/img/demos/` | Скриншоти робіт: `<id>-desktop` 1200×750, `-mobile` 540×1169 |
| `projects/nocta/` | Живе демо останньої роботи — сайт комп'ютерного клубу NOCTA (кнопка «Відкрити сайт клубу») |

## Запуск локально

```powershell
powershell -ExecutionPolicy Bypass -File .claude/serve.ps1
```

Потім відкрийте http://localhost:8080.

## Як додати нову роботу

1. Покладіть три скриншоти в `assets/img/demos/`.
2. Нова «остання робота» — замініть блок `<article class="featured">` у секції `#work` і картинки в hero.
3. Попередня остання робота переїжджає в `<div class="cases">` як ще один `<article class="case">`.

## Ціни

Ціни стоять у секції `#services`. Змінили ціну — оновіть також `en/index.html` і прайс для Instagram у `brand/`.

## Публікація

GitHub Pages або https://app.netlify.com/drop: завантажте всю папку, крім `.claude`.
