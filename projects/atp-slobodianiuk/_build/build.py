"""Збирає новий дизайн сайту АТП Слободянюк зі сторінок старого сайту.

Усі адреси сторінок, тексти, таблиці, посилання й механіка (слайдер, акордеон ТО, алфавіт
запчастин, карта) лишаються ті самі; змінюється лише оформлення.

  python build.py                 # картинки беруться з https://atpslobodianiuk.com/images/...
  python build.py --local-images  # для заливки на хостинг клієнта поруч зі старою папкою images/
  python build.py --fetch         # перед збиранням ще раз скачати сторінки старого сайту в src/
"""
import html
import os
import re
import sys
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src")
OUT = os.path.dirname(HERE)
SITE = "https://atpslobodianiuk.com/"
IMG = "" if "--local-images" in sys.argv else SITE

# Стоп-кадри з Unsplash для двох карток, де в клієнта немає фото (сервіс, запчастини).
STOCK_SERVICE = "https://images.unsplash.com/photo-1708449474154-e76585464b5e?w=1400&q=70&auto=format&fit=crop"
STOCK_PARTS = "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=1200&q=70&auto=format&fit=crop"

PHONE_MAIN = "+38 (0432) 53-03-08"
EMAIL = "sbsatp@gmail.com"
ADDRESS = "21010 м. Вінниця, вул. Салтикова-Щедріна, 112"

SECTIONS = [
    ("del_ukr.html", "Пасажирські перевезення", "Перевезення"),
    ("bus_ukr.html", "Продаж автобусів", "Автобуси ATAMAN"),
    ("truck_ukr.html", "Продаж вантажівок", "Вантажівки ISUZU"),
    ("service_ukr.html", "Сервісне обслуговування", "Сервіс"),
    ("parts_ukr.html", "Продаж запчастин", "Запчастини"),
]
COMPANY = [("about_ukr.html", "Про нас"), ("partners_ukr.html", "Партнери"), ("contact_ukr.html", "Контакти")]

# Контакт відділу в бічній картці (з бічного блоку старого сайту і сторінки «Контакти»).
DEPT = {
    "del_ukr.html": ("Пасажирські перевезення", "Андрій Магас", "+38 (067) 430 46 82"),
    "bus_ukr.html": ("Продаж автобусів", "Клімов Олександр", "+38 (067) 409 03 47"),
    "truck_ukr.html": ("Продаж вантажівок", "Клімов Олександр", "+38 (067) 409 03 47"),
    "service_ukr.html": ("Сервісне обслуговування", "Андрій Галузін", "+38 (098) 221 68 66"),
    "parts_ukr.html": ("Відділ запчастин", "Тетяна Меть", "+38 (097) 490 90 77"),
}

MANUAL_H1 = {
    "service_types_ukr.html": "Види сервісних робіт",
    "service_TV_ukr.html": "Перелік робіт ТО",
    "parts_ukr.html": "Продаж запчастин",
}


def section_of(name):
    if name.startswith(("del_", "30per", "18per", "7per")):
        return "del_ukr.html"
    if name.startswith(("bus_", "a09", "d093", "c09")):
        return "bus_ukr.html"
    if name.startswith(("truck_", "nlr", "nmr", "npr", "nqr", "fvr")):
        return "truck_ukr.html"
    if name.startswith("service"):
        return "service_ukr.html"
    if name.startswith("parts"):
        return "parts_ukr.html"
    return None


# ---------------------------------------------------------------- helpers
def read(name):
    with open(os.path.join(SRC, name), encoding="utf-8", errors="replace") as f:
        return f.read()


def esc(s):
    return html.escape(s, quote=True)


def text(s):
    """HTML -> чистий текст в один рядок."""
    s = re.sub(r"<br\s*/?>", " ", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s.replace("&nbsp", "&nbsp;").replace("&nbsp;;", "&nbsp;"))
    return re.sub(r"\s+", " ", s).replace("\xa0", " ").strip()


def img_url(src):
    src = src.strip().replace("\\", "/")
    if re.match(r"https?://", src):
        return src
    src = src.lstrip("./")
    return IMG + urllib.parse.quote(src, safe="/%")


def tel(phone):
    return "tel:" + re.sub(r"[^\d+]", "", phone)


def meta(t, name):
    m = re.search(r'<meta\s+name="%s"\s+content\s*=\s*"([^"]*)"' % name, t, re.I)
    return text(m.group(1)) if m else ""


def title_of(t):
    m = re.search(r"<title>(.*?)</title>", t, re.S)
    return text(m.group(1)) if m else "АТП Слободянюк"


def h1_from_title(t):
    return re.split(r"\.\s| Продаж", title_of(t))[0].strip()


def balance_divs(s):
    opens = len(re.findall(r"<div\b", s))
    closes = len(re.findall(r"</div>", s))
    while closes > opens:
        i = s.rfind("</div>")
        s = s[:i] + s[i + 6:]
        closes -= 1
    return s + "</div>" * (opens - closes)


# ---------------------------------------------------------------- layout
def icon_phone():
    return ('<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" '
            'stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 '
            '19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 '
            '2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>')


def brand(tag="a"):
    return ('<a class="brand" href="index.html" aria-label="АТП Слободянюк — на головну">'
            '<span class="brand__mark" aria-hidden="true">АТП</span>'
            '<span class="brand__name"><b>Слободянюк</b><span>Вінниця · з 2000 року</span></span></a>')


def cur(href, active):
    return ' aria-current="page"' if href == active else ""


def page(name, title, desc, keywords, body, active=None, company_active=None):
    nav = "".join('<li><a href="%s"%s>%s</a></li>' % (h, cur(h, active), esc(short)) for h, _, short in SECTIONS)
    top = "".join('<li><a href="%s"%s>%s</a></li>' % (h, cur(h, company_active), esc(l)) for h, l in COMPANY)
    mn_main = "".join('<li><a href="%s"%s>%s</a></li>' % (h, cur(h, active), esc(full)) for h, full, _ in SECTIONS)
    mn_small = ('<li><a href="index.html"%s>Головна</a></li>' % cur("index.html", company_active)) + "".join(
        '<li><a href="%s"%s>%s</a></li>' % (h, cur(h, company_active), esc(l)) for h, l in COMPANY)
    foot_sec = "".join('<li><a href="%s">%s</a></li>' % (h, esc(full)) for h, full, _ in SECTIONS)
    foot_co = '<li><a href="index.html">Головна</a></li>' + "".join(
        '<li><a href="%s">%s</a></li>' % (h, esc(l)) for h, l in COMPANY)
    og_img = img_url("images/slider/INL.jpg")
    return f"""<!DOCTYPE html>
<html lang="uk" data-type="service">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="keywords" content="{esc(keywords)}">
<meta name="page-type" content="service">
<meta name="site-kind" content="other">
<meta name="theme-color" content="#16181b">
<meta property="og:type" content="website">
<meta property="og:locale" content="uk_UA">
<meta property="og:site_name" content="АТП Слободянюк">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{esc(og_img)}">
<link rel="icon" href="{esc(img_url('images/favicon.png'))}" type="image/png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600&family=Unbounded:wght@500;600;700&display=swap">
<link rel="stylesheet" href="assets/site.css">
</head>
<body>
<a class="skip" href="#main">Перейти до змісту</a>
<div class="topbar">
  <div class="wrap">
    <ul class="topbar__info">
      <li>{esc(ADDRESS)}</li>
      <li><a href="{tel(PHONE_MAIN)}">{PHONE_MAIN}</a></li>
      <li><a href="mailto:{EMAIL}">{EMAIL}</a></li>
    </ul>
    <ul class="topbar__links">{top}</ul>
  </div>
</div>
<header class="header">
  <div class="wrap">
    {brand()}
    <nav aria-label="Послуги"><ul class="nav">{nav}</ul></nav>
    <a class="btn btn--primary header__call" href="{tel(PHONE_MAIN)}">{icon_phone()}<span class="t">{PHONE_MAIN}</span></a>
    <button class="burger" type="button" aria-expanded="false" aria-controls="mnav" aria-label="Відкрити меню"><span></span></button>
  </div>
</header>
<div class="mnav" id="mnav" hidden>
  <nav aria-label="Меню сайту">
    <ul>{mn_main}</ul>
    <ul class="mnav__small">{mn_small}</ul>
  </nav>
  <a class="btn btn--primary" href="{tel(PHONE_MAIN)}">{icon_phone()}Зателефонувати {PHONE_MAIN}</a>
  <address>{esc(ADDRESS)}<br><a href="mailto:{EMAIL}">{EMAIL}</a></address>
</div>
<main id="main">
{body}
</main>
<footer class="footer">
  <div class="wrap">
    <div class="footer__grid">
      <div>
        {brand()}
        <p class="footer__about">Пасажирські перевезення, продаж і сервіс автобусів ATAMAN та вантажівок ISUZU у Вінниці.</p>
      </div>
      <div><h2>Послуги</h2><ul>{foot_sec}</ul></div>
      <div><h2>Компанія</h2><ul>{foot_co}</ul></div>
      <div>
        <h2>Контакти</h2>
        <address>
          <span>{esc(ADDRESS)}</span>
          <span>Тел / факс: <a href="{tel(PHONE_MAIN)}">{PHONE_MAIN}</a></span>
          <span>E-mail: <a href="mailto:{EMAIL}">{EMAIL}</a></span>
        </address>
      </div>
    </div>
    <div class="footer__bottom">
      <span>© 2000–2026 ТОВ «АТП Слободянюк»</span>
      <span>Фото для розділів «Сервіс» і «Запчастини»: Unsplash</span>
    </div>
  </div>
</footer>
<script src="assets/site.js" defer></script>
</body>
</html>
"""


def phead(crumbs, h1, lead=""):
    items = '<li><a href="index.html">Головна</a></li>' + "".join(
        ('<li><a href="%s">%s</a></li>' % (h, esc(l)) if h else '<li aria-current="page">%s</li>' % esc(l))
        for h, l in crumbs)
    lead_html = '<p class="phead__lead">%s</p>' % lead if lead else ""
    return f"""<section class="phead"><div class="wrap">
<nav aria-label="Ви тут"><ol class="crumbs">{items}</ol></nav>
<h1>{esc(h1)}</h1>{lead_html}
</div></section>"""


def aside(section, active):
    if not section:
        return ""
    label, person, phone = DEPT[section]
    sec_links = "".join('<li><a href="%s"%s>%s</a></li>' % (h, cur(h, active if active == h else section), esc(full))
                        for h, full, _ in SECTIONS)
    return f"""<aside class="aside" aria-label="Контакт відділу">
<div class="card-contact">
<small>{esc(label)}</small>
<b>{esc(person)}</b>
<a class="btn btn--primary" href="{tel(phone)}">{icon_phone()}{esc(phone)}</a>
<p>Приймальня: <a href="{tel(PHONE_MAIN)}">{PHONE_MAIN}</a></p>
</div>
<nav aria-label="Розділи"><ul class="secnav">{sec_links}</ul></nav>
</aside>"""


def inner(name, crumbs, h1, content, lead="", full=False):
    t = read(name)
    sec = section_of(name)
    co = name if name in dict(COMPANY) else None
    layout_cls = "layout layout--full" if (full or not sec) else "layout"
    body = phead(crumbs, h1, lead) + f"""
<div class="wrap {layout_cls}">
<div class="prose">
{content}
</div>
{aside(sec, name) if not full else ''}
</div>"""
    return page(name, title_of(t), meta(t, "Description"), meta(t, "Keywords"), body, active=sec, company_active=co)


# ---------------------------------------------------------------- generic transform of old content
def old_content(t):
    i = t.find("</div>", t.find('class="menu_nav"')) + 6
    j = t.find('<div class="sidebar"')
    if j < 0:
        j = t.find('<div class="fbg"')
        if j < 0:
            j = t.find('class="fbg"')
    return balance_divs(t[i:j])


def media_from_table(m):
    block = m.group(0)
    pics = []
    for a in re.finditer(r"(<a [^>]*>\s*)?<img\b[^>]*>(\s*</a>)?", block):
        tag = a.group(0)
        if "logo.png" in tag:
            continue
        pics.append(tag)
    paras = re.findall(r"<p\b.*?</p>", block, re.S)
    out = ""
    if pics:
        cls = "media" if len(pics) > 1 else "media media--one"
        out += '<div class="%s">%s</div>' % (cls, "".join("<div>%s</div>" % p for p in pics))
    out += "".join(paras)
    return out


def model_rows(m):
    block = m.group(0)
    cards = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", block, re.S):
        link = re.search(r'<a href="([^"]+)"', row)
        img = re.search(r"<img\b[^>]*>", row)
        ps = [text(p) for p in re.findall(r"<p>(.*?)</p>", row, re.S)]
        if not ps:
            continue
        name, rest = ps[0], ps[1:]
        href = link.group(1) if link else None
        head = '<h3><a href="%s">%s</a></h3>' % (href, esc(name)) if href else "<h3>%s</h3>" % esc(name)
        kv = ""
        for p in rest:
            if ":" in p:
                k, v = p.split(":", 1)
                kv += '<p class="kv"><span>%s</span><b>%s</b></p>' % (esc(k.strip()), esc(v.strip()))
            elif p:
                kv += "<p>%s</p>" % esc(p)
        pic = '<div class="model__pic">%s</div>' % img.group(0) if img else ""
        cards.append('<article class="model">%s<div class="model__body">%s%s</div></article>' % (pic, head, kv))
    return '<div class="models">%s</div>' % "".join(cards)


def clean(c):
    c = re.sub(r"<!--.*?-->", "", c, flags=re.S)
    c = c.replace("&nbsp", "&nbsp;").replace("&nbsp;;", "&nbsp;")
    c = re.sub(r"</?(big|small|font|u|center)\b[^>]*>", "", c, flags=re.I)
    # картинки
    def fix_img(m):
        tag = m.group(0)
        src = re.search(r'src\s*=\s*"([^"]+)"', tag)
        alt = re.search(r'alt\s*=\s*"([^"]*)"', tag)
        w = re.search(r'width\s*=\s*"\s*(\d+)', tag)
        h = re.search(r'height\s*=\s*"\s*(\d+)', tag)
        a = '<img src="%s" alt="%s"' % (esc(img_url(src.group(1))), esc(alt.group(1) if alt else ""))
        if w and h:
            a += ' width="%s" height="%s"' % (w.group(1), h.group(1))
        return a + ' loading="lazy" decoding="async">'
    c = re.sub(r"<img\b[^>]*>", fix_img, c, flags=re.I)
    # таблиці-розкладки з фото -> галерея; таблиці-списки моделей -> картки
    c = re.sub(r'<table class="full_empty">.*?</table>', media_from_table, c, flags=re.S)
    c = re.sub(r'<table class="empty">.*?</table>', model_rows, c, flags=re.S)
    # зайві атрибути оформлення
    c = re.sub(r'\s(style|align|valign|bgcolor|border|cellspacing|cellpadding|width|height|margin-left|sdval|sdnum|frameborder)="[^"]*"', "", c)
    c = re.sub(r"\s(valign|align)=\w+", "", c)
    c = re.sub(r"<(img [^>]*?)>", lambda m: m.group(0), c)
    c = re.sub(r'<div class="(clr|sto)"></div>', "", c)
    c = re.sub(r"<pre>\s*</pre>", "", c)
    c = re.sub(r"<p>\s*</p>", "", c)
    c = re.sub(r"(<br\s*/?>\s*){2,}", "", c)
    c = re.sub(r"</?(colgroup)[^>]*>", "", c)
    # обгортки старого макета
    c = re.sub(r'<div class="(mainbar|article|page_nav)">', "<div>", c)
    # таблиці з горизонтальною прокруткою на телефоні
    c = re.sub(r'(<table class="left-right">.*?</table>)', r'<div class="table-scroll">\1</div>', c, flags=re.S)
    c = re.sub(r"<h3 class=\"big_red\">(.*?)</h3>", r'<p class="callout">\1</p>', c, flags=re.S)
    return c


def take_crumbs(c):
    """Знімає з вмісту старий рядок «Розділ → Сторінка» і повертає крумби."""
    m = re.search(r"<h2>\s*(<a class=\"item\".*?)</h2>(\s*<hr>)?", c, re.S)
    if not m:
        return c, None, None
    inner_html = m.group(1)
    crumbs = []
    for a in re.finditer(r'<a class="item" href="([^"]+)">(.*?)</a>', inner_html, re.S):
        label = text(a.group(2)).replace("→", "").strip()
        if a.group(1) != "index.html":
            crumbs.append((a.group(1), label))
    last = text(re.sub(r"<a .*?</a>", "", inner_html, flags=re.S)).replace("→", "").strip()
    return c[:m.start()] + c[m.end():], crumbs, last


def generic(name):
    t = read(name)
    c = clean(old_content(t))
    c, crumbs, last = take_crumbs(c)
    c = re.sub(r'<p>\s*<h1 class="title"[^>]*>.*?</h1>\s*</p>', "", c, flags=re.S)
    c = re.sub(r'<h1 class="title"[^>]*>.*?</h1>', "", c, flags=re.S)
    c = re.sub(r"^\s*(<div>\s*)*<hr>", lambda m: m.group(0)[:-4], c)
    h1 = MANUAL_H1.get(name) or (last if name.startswith("news") else h1_from_title(t))
    sec = section_of(name)
    if crumbs is None:
        crumbs = []
        if sec and sec != name:
            crumbs.append((sec, dict((h, f) for h, f, _ in SECTIONS)[sec]))
    crumbs = crumbs + [(None, h1 if not name.startswith("news") else (last or h1))]
    if name.startswith("news"):
        crumbs = [(None, "Новини"), crumbs[-1]]
    if name == "about_ukr.html":
        c = re.sub(r'(<h2 class="title"[^>]*>Нагороди</h2>)\s*((?:<div class="grid">.*?</div>\s*)+)',
                   r'<h2>Нагороди</h2><div class="awards">\2</div>', c, flags=re.S)
        c = facts_html(compact=True) + c
    c = re.sub(r'<h2 class="title"[^>]*>', "<h2>", c)
    return inner(name, crumbs, h1, c)


# ---------------------------------------------------------------- hand-made section pages
def facts_html(compact=False):
    facts = [("2000", "рік заснування товариства"), ("73", "працівники, 27 з вищою освітою"),
             ("17", "міських, приміських і міжміських маршрутів"), ("21", "автобус в експлуатації")]
    cells = "".join('<div class="fact"><b>%s</b><span>%s</span></div>' % f for f in facts)
    if compact:
        return '<div class="facts" style="border-radius:var(--r);padding:8px 24px 28px"><div class="facts__grid" style="border-top:0">%s</div></div>' % cells
    return cells


def index_page():
    t = read("index.html")
    posts = []
    for art in re.findall(r'<div class="article">(.*?)<div class="clr"></div>\s*</div>', t, re.S):
        h = re.search(r"<h2[^>]*>(.*?)</h2>", art, re.S)
        d = re.search(r'<span class="date">(.*?)</span>', art, re.S)
        imgs = re.findall(r'<img\s+src="([^"]+)"', art)
        p = re.search(r'<h3 class="newstext">(.*?)</h3>', art, re.S)
        more = re.search(r'<p class="spec">\s*<a href="([^"]+)"', art)
        if not h:
            continue
        posts.append(dict(title=text(h.group(1)), date=text(d.group(1)) if d else "", img=imgs[-1] if imgs else None,
                          text=text(p.group(1)) if p else "", href=more.group(1) if more else None))
    cards = []
    for i, p in enumerate(posts):
        cls = "post post--wide" if i == 0 else "post"
        pic = ('<div class="post__pic"><img src="%s" alt="" loading="lazy" decoding="async"></div>' % esc(img_url(p["img"]))) if p["img"] else ""
        title = esc(p["title"])
        link = ('<a class="ulink post__link" href="%s" aria-label="Читати: %s">Читати далі →</a>' % (p["href"], title)) if p["href"] else ""
        cards.append(f'<article class="{cls}">{pic}<div class="post__body"><time>{esc(p["date"])}</time><h3>{title}</h3><p>{esc(p["text"])}</p>{link}</div></article>')

    slides = ["images/slider/fxseries.jpg", "images/slider/INL.jpg", "images/slider/ataman.jpg"]
    slide_alts = ["Вантажівки ISUZU на кар'єрі", "Модельний ряд ISUZU в автосалоні", "Автобуси ATAMAN"]
    slide_html = "".join('<img src="%s" alt="%s"%s>' % (esc(img_url(s)), esc(a), "" if i == 0 else ' loading="lazy"')
                         for i, (s, a) in enumerate(zip(slides, slide_alts)))

    dirs = [
        ("del_ukr.html", "images/a93.png", False, "Пасажирські перевезення", "Автобуси до 30 місць, мікроавтобуси до 18 і бус до 7 пасажирів — по Вінниці та Україні."),
        ("bus_ukr.html", "images/a09602.jpg", False, "Продаж автобусів ATAMAN", "Міські, приміські, туристичні й спеціальні моделі. Офіційний дилер з 2006 року."),
        ("truck_ukr.html", "images/nqr.jpg", False, "Продаж вантажівок ISUZU", "NLR, NMR, NPR, NQR і FVR вантажністю від 1,6 до 10,7 т."),
        ("service_ukr.html", STOCK_SERVICE, True, "Сервісне обслуговування", "Авторизована СТО: гарантійний і післягарантійний ремонт ISUZU та автобусів."),
        ("parts_ukr.html", STOCK_PARTS, True, "Продаж запчастин", "Оригінальні й неоригінальні запчастини до ISUZU, Богдан і ATAMAN з цінами."),
    ]
    dir_html = "".join(
        f'<a class="dir" href="{h}"><div class="dir__pic{" dir__pic--photo" if photo else ""}"><img src="{esc(src if photo else img_url(src))}" alt="" loading="lazy" decoding="async"></div>'
        f'<div class="dir__body"><h3>{esc(ttl)}</h3><p>{esc(d)}</p><span class="dir__more">Детальніше <i>→</i></span></div></a>'
        for h, src, photo, ttl, d in dirs)

    deps = [("Приймальня", "", PHONE_MAIN), ("Продаж автобусів і вантажівок", "Клімов Олександр", "+38 (067) 409 03 47"),
            ("Сервісне обслуговування", "Андрій Галузін", "+38 (098) 221 68 66"), ("Відділ запчастин", "Тетяна Меть", "+38 (097) 490 90 77")]
    dep_html = "".join('<div class="dep"><small>%s</small>%s<a href="%s">%s</a></div>' % (
        esc(l), ("<b>%s</b>" % esc(n)) if n else "", tel(p), esc(p)) for l, n, p in deps)

    body = f"""
<section class="hero">
  <div class="wrap" data-enter>
    <div class="hero__text">
      <span class="eyebrow">ТОВ «АТП Слободянюк» · Вінниця</span>
      <h1>Пасажирські перевезення, автобуси <em>ATAMAN</em> і вантажівки <em>ISUZU</em></h1>
      <p class="hero__lead">Возимо пасажирів по Вінниччині з 2000 року, продаємо й обслуговуємо автобуси та вантажівки як офіційний дилер ТОВ «Український автобус».</p>
      <div class="hero__actions">
        <a class="btn btn--primary" href="del_ukr.html">Замовити перевезення <span class="arr">→</span></a>
        <a class="btn btn--ghost" href="{tel(PHONE_MAIN)}">{icon_phone()}{PHONE_MAIN}</a>
      </div>
      <div class="hero__dealers">
        <span>Офіційний дилер і сервіс</span>
        <img src="{esc(img_url('images/slider/isuzu_logo.jpg'))}" alt="ISUZU" width="1036" height="385">
        <img src="{esc(img_url('images/slider/ataman_logo.png'))}" alt="ATAMAN" width="2620" height="1340">
      </div>
    </div>
    <div class="slider" data-slider aria-roledescription="слайдер" aria-label="Техніка АТП Слободянюк">
      {slide_html}
      <div class="slider__ui"><div class="slider__dots"></div><button class="slider__pause" type="button"></button></div>
    </div>
  </div>
</section>

<section class="section section--white" aria-labelledby="dirs-h">
  <div class="wrap">
    <div class="section__head"><h2 id="dirs-h">П'ять напрямів роботи</h2><p>Від рейсу з пасажирами до гайки на складі: перевозимо, продаємо, ремонтуємо й комплектуємо.</p></div>
    <div class="dirs">{dir_html}</div>
  </div>
</section>

<section class="section facts" aria-labelledby="facts-h">
  <div class="wrap">
    <div class="section__head"><h2 id="facts-h">Підприємство в цифрах</h2><p>«Лідер галузі 2009» і лідер продажу запчастин ISUZU в Україні того ж року.</p></div>
    <div class="facts__grid">{facts_html()}</div>
    <div class="facts__note"><span>Директор — Олександр Слободянюк, голова обласної «Асоціації перевізників».</span><a class="btn btn--ghost" href="about_ukr.html">Історія компанії <span class="arr">→</span></a></div>
  </div>
</section>

<section class="section" aria-labelledby="news-h">
  <div class="wrap">
    <div class="section__head"><h2 id="news-h">Новини підприємства</h2><p>Презентації техніки, свята галузі й участь у житті міста.</p></div>
    <div class="news">{''.join(cards)}</div>
  </div>
</section>

<section class="section section--white" aria-labelledby="reach-h">
  <div class="wrap reach">
    <div>
      <h2 id="reach-h">Як нас знайти</h2>
      <p class="reach__addr"><b>вул. Салтикова-Щедріна, 112</b>21010, м. Вінниця</p>
      <a class="btn btn--primary" href="contact_ukr.html">Відкрити карту і контакти <span class="arr">→</span></a>
    </div>
    <div class="deps">{dep_html}</div>
  </div>
</section>"""
    return page("index.html", title_of(t), meta(t, "Description"), meta(t, "Keywords"), body, company_active="index.html")


def del_page():
    tiles = [("30per_ukr.html", "images/a93.png", "до 30 пасажирів", "пасажирські перевезення Богданом"),
             ("18per_ukr.html", "images/sprinter.png", "до 18 пасажирів", "пасажирські перевезення мікроавтобусом, спрінтер"),
             ("7per_ukr.html", "images/t5.jpg", "до 7 пасажирів", "пасажирські перевезеня бусом")]
    th = "".join(f'<a class="tile" href="{h}"><div class="tile__pic"><img src="{esc(img_url(s))}" alt="{esc(a)}" loading="lazy"></div>'
                 f'<div class="tile__body"><b>{esc(l)}</b><i>→</i></div></a>' for h, s, l, a in tiles)
    c = f"""<div class="tiles">{th}</div>
<p class="callout">ТОВ «АТП Слободянюк» є ліцензованим перевізником, що займається перевезеннями по території України. Перед поїздкою оформлюється повний пакет документів. Розрахунок може проводитись в готівковій і безготівковій формі.</p>"""
    return inner("del_ukr.html", [(None, "Пасажирські перевезення")], "Пасажирські перевезення", c,
                 lead="Оберіть місткість транспорту — на сторінці кожного є тарифи і зручності.")


def bus_page():
    groups = [("Міські", [("bus_a092_ukr.html", "images/a092u.png", "ATAMAN A092", "ataman a092 міський"),
                          ("bus_a093_ukr.html", "images/a093u.png", "ATAMAN A093", "ataman a093 міський")]),
              ("Приміські", [("bus_a092s_ukr.html", "images/a092s.png", "ATAMAN A092", "ataman a092 приміський"),
                             ("bus_a093s_ukr.html", "images/a093s.png", "ATAMAN A093", "ataman a093 приміський")]),
              ("Туристичні", [("a096_ukr.html", "images/a09602.jpg", "ATAMAN A09620", "ataman a096")]),
              ("Спецтранспорт", [("d093_ukr.html", "images/d093.png", "ATAMAN D093", "ataman d093 шкільний автобус"),
                                 ("c09216_ukr.html", "images/c09216.png", "ATAMAN C09216", "ataman c092 гірничорятувалька"),
                                 ("c092p_ukr.html", "images/f.png", "ATAMAN C092P", "ataman c092p флюрографія")])]
    c = ""
    for g, items in groups:
        cards = "".join(f'<article class="model"><div class="model__pic"><img src="{esc(img_url(s))}" alt="{esc(a)}" loading="lazy"></div>'
                        f'<div class="model__body"><h3><a href="{h}">{esc(n)}</a></h3></div></article>' for h, s, n, a in items)
        c += f'<div class="group"><h2>{g}</h2><div class="models">{cards}</div></div>'
    return inner("bus_ukr.html", [(None, "Продаж автобусів")], "Продаж автобусів ATAMAN", c,
                 lead="Продаж, технічне та гарантійне обслуговування. Офіційний дилер ТОВ «Український автобус» з листопада 2006 року.")


def truck_page():
    common = [("Додаткове обладнання", "борт, промтоварна будка, ізотермічна будка"), ("Колісна формула", "4/2"),
              ("Екологічний рівень", "EURO 4"), ("Тип палива", "Дизель")]
    groups = [("Вантажопід'ємність від 1.5 до 3.5 тон", [("nlr_ukr.html", "images/nlr.jpeg", "ISUZU NLR", "1650 кг", "718 304 грн"),
                                                         ("nmr_ukr.html", "images/nmr.jpg", "ISUZU NMR", "3200 кг", "751 093 грн")]),
              ("Вантажопід'ємність від 4.5 до 6 тон", [("npr_ukr.html", "images/npr.jpg", "ISUZU NPR", "4665 кг", "875 314 грн"),
                                                       ("nqr_ukr.html", "images/nqr.jpg", "ISUZU NQR", "6055 кг", "1 006 275 грн")]),
              ("Вантажопід'ємність до 13 тон", [("fvr_ukr.html", "images/fvr.jpg", "ISUZU FVR", "10700 кг", "1 696 783 грн")])]
    c = ""
    for g, items in groups:
        cards = ""
        for h, s, n, load, price in items:
            kv = '<p class="kv"><span>Вантажопід\'ємність</span><b>%s</b></p>' % load + "".join(
                '<p class="kv"><span>%s</span><b>%s</b></p>' % (esc(k), esc(v)) for k, v in common)
            cards += (f'<article class="model"><div class="model__pic"><img src="{esc(img_url(s))}" alt="{esc(n.lower())}" loading="lazy"></div>'
                      f'<div class="model__body"><h3><a href="{h}">{esc(n)}</a></h3>{kv}<p class="price"><small>Ціна</small>{esc(price)}</p></div></article>')
        c += f'<div class="group"><h2>{esc(g)}</h2><div class="models">{cards}</div></div>'
    return inner("truck_ukr.html", [(None, "Продаж вантажівок")], "Продаж вантажівок ISUZU", c,
                 lead="Гарантія на весь модельний ряд ISUZU — 5 років або 100 000 км, залежно від того, що настане раніше.")


def service_page():
    tiles = [("service_types_ukr.html", "images/service.jpg", "Види сервісних робіт"),
             ("service_TV_ukr.html", "images/big.jpg", "Перелік ТО"),
             (None, "images/1901.jpg", "Корисна інформація")]
    th = ""
    for h, s, l in tiles:
        inner_html = f'<div class="tile__pic"><img src="{esc(img_url(s))}" alt="" loading="lazy"></div><div class="tile__body"><b>{esc(l)}</b>{"<i>→</i>" if h else ""}</div>'
        th += f'<a class="tile" href="{h}">{inner_html}</a>' if h else f'<div class="tile tile--muted">{inner_html}</div>'
    c = f"""<div class="lead-photo"><img src="{STOCK_SERVICE}" alt="Механік під вантажівкою на СТО"></div>
<div class="tiles">{th}</div>"""
    return inner("service_ukr.html", [(None, "Сервісне обслуговування")], "Сервісне обслуговування", c,
                 lead="Авторизована станція технічного обслуговування вантажівок ISUZU та автобусів: гарантійний і післягарантійний ремонт.")


def contact_page():
    t = read("contact_ukr.html")
    iframe = re.search(r'<iframe src="([^"]+)"', t).group(1)
    deps = [("Відділ продажу автобусів / вантажівок", "Клімов Олександр", "+38 (067) 409 03 47"),
            ("Сервісне обслуговування", "Андрій Галузін", "+38 (098) 221 68 66"),
            ("Відділ запчастин", "Тетяна Меть", "+38 (097) 490 90 77"),
            ("Пасажирські перевезення", "Андрій Магас", "+38 (050) 515 68 85")]
    dep_html = (f'<div class="dep dep--main"><small>Приймальня · тел / факс</small><a href="{tel(PHONE_MAIN)}">{PHONE_MAIN}</a>'
                f'<a href="mailto:{EMAIL}">{EMAIL}</a></div>') + "".join(
        '<div class="dep"><small>%s</small><b>%s</b><a href="%s">%s</a></div>' % (esc(l), esc(n), tel(p), esc(p)) for l, n, p in deps)
    c = f"""<div class="contacts">
<div class="deps">{dep_html}</div>
<div class="map"><iframe src="{esc(iframe)}" title="Карта: Вінниця, вул. Салтикова-Щедріна, 112" allowfullscreen></iframe></div>
</div>"""
    return inner("contact_ukr.html", [(None, "Контакти")], 'Контакти ТОВ «АТП Слободянюк»', c, lead="Наша адреса: " + esc(ADDRESS), full=True)


def partners_page():
    regions = [("Київська область", [
        ('ТОВ "Комтранскомплект"', "04073 Україна, Київ, вул. Сирецька 9, корп. 1-Ф, оф. 106", "http://www.isuzu-ktk.com.ua/", "www.isuzu-ktk.com.ua",
         [("Відділ реалізації, тел/факс", "044-351-75-58"), ("Відділ гарантії, тел/факс", "044-351-78-36")]),
        ('"Автомобільна компанія ISUZU, Україна"', "03035 Україна, Київ, вул. Сурікова 3, корпус 8-Б", "http://isuzu.com.ua/index.html", "isuzu.com.ua",
         [("Відділ реалізації", "+38 044 359 00 93"), ("Відділ сервісу", "+38 044 359 00 92")])]),
        ("Черкаська область", [
            ('ПАТ "Черкаський автобус"', "18036 м. Черкаси, вул. Різдвяна, 292", "http://bus.ck.ua/", "bus.ck.ua",
             [("Тел./факс", "+38 (0472) 64-43-14"), ("E-mail", "сheravt@bus.ck.ua")])])]
    c = '<div class="partners">'
    for r, items in regions:
        cards = ""
        for n, addr, url, label, rows in items:
            dl = "".join("<dt>%s</dt><dd>%s</dd>" % (esc(k), esc(v)) for k, v in rows)
            cards += f'<div class="pcard"><h3>{esc(n)}</h3><p>{esc(addr)}</p><a class="ulink" href="{url}" target="_blank" rel="noopener">{esc(label)} ↗</a><dl>{dl}</dl></div>'
        c += f'<div><h2>{r}</h2><div class="pcards">{cards}</div></div>'
    c += "</div>"
    return inner("partners_ukr.html", [(None, "Партнери")], "Наші партнери", c)


def parts_page():
    t = read("parts_ukr.html")
    tb = t[t.find("<table"):t.rfind("</table>")]
    rows = []
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", tb, re.S):
        cells = [text(x) for x in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)]
        if len(cells) >= 4 and cells[0].isdigit():
            rows.append(cells[:4])
    letters, body = [], []
    for num, code, name, price in rows:
        first = name[:1].lower()
        rid = ""
        if first and first.isalpha() and first not in letters:
            letters.append(first)
            rid = ' id="%s"' % first
        body.append("<tr%s><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>" % (rid, esc(num), esc(code), esc(name), esc(price)))
    abc = "".join('<a href="#%s">%s</a>' % (l, l.upper()) for l in letters)
    c = f"""<div class="parts-intro">
<p>На підприємстві можна придбати або замовити будь-які оригінальні або неоригінальні запчастини до вантажних автомобілів ISUZU та автобусів Богдан, ATAMAN.</p>
<small>Ціни вказані станом на грудень 2017 року.</small>
</div>
<nav class="abc" aria-label="Перша літера назви деталі">{abc}</nav>
<table class="parts">
<thead><tr><th>№</th><th>Номер деталі</th><th>Найменування деталі</th><th>Ціна з ПДВ, грн</th></tr></thead>
<tbody>
{chr(10).join(body)}
</tbody>
</table>"""
    print("  parts rows:", len(rows), "letters:", "".join(letters))
    return inner("parts_ukr.html", [(None, "Продаж запчастин")], "Продаж запчастин", c,
                 lead="%d позицій для ISUZU, Богдан і ATAMAN. Оберіть літеру, щоб перейти до потрібної деталі." % len(rows))


HAND = {
    "index.html": index_page, "del_ukr.html": del_page, "bus_ukr.html": bus_page, "truck_ukr.html": truck_page,
    "service_ukr.html": service_page, "contact_ukr.html": contact_page, "partners_ukr.html": partners_page,
    "parts_ukr.html": parts_page,
}


def fetch():
    """Перезавантажує сторінки старого сайту в src/, обходячи всі внутрішні посилання."""
    os.makedirs(SRC, exist_ok=True)
    queue, seen = ["index.html"], {"index.html"}
    while queue:
        p = queue.pop()
        b = urllib.request.urlopen(SITE + p, timeout=60).read()
        open(os.path.join(SRC, p), "wb").write(b)
        for h in re.findall(r'href="([^"#:]+\.html)"', b.decode("utf-8", "replace")):
            h = h.lstrip("./")
            if h not in seen:
                seen.add(h)
                queue.append(h)
        print("fetched", p)


def main():
    if "--fetch" in sys.argv:
        fetch()
    names = sorted(f for f in os.listdir(SRC) if f.endswith(".html"))
    for n in names:
        html_out = HAND[n]() if n in HAND else generic(n)
        with open(os.path.join(OUT, n), "w", encoding="utf-8", newline="\n") as f:
            f.write(html_out)
        print("built", n, len(html_out))
    print("pages:", len(names), "| images from:", IMG or "local images/")


if __name__ == "__main__":
    main()
