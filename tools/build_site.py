#!/usr/bin/env python3
"""Build the complete bilingual Antares static website.

English is the source of truth in the HTML; every translatable block also
carries a 繁體中文 sibling. `site.js` switches the pair and remembers the
visitor's choice. Run from anywhere: python tools/build_site.py
"""
from __future__ import annotations

import html
import re
import shutil
from pathlib import Path

import content as C
import content_home as H
import content_pages as P

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
YEAR = "2026"
EMAIL = "hello@antares.cloud"
PRIVACY_EMAIL = "privacy@antares.cloud"

ICONS = {
    "arrow": '<path d="M5 12h14M13 6l6 6-6 6"/>',
    "arrow_up_right": '<path d="M7 17 17 7M8 7h9v9"/>',
    "arrow_down": '<path d="M12 5v14M6 13l6 6 6-6"/>',
    "chevron": '<path d="m6 9 6 6 6-6"/>',
    "check": '<path d="m5 12 4 4L19 6"/>',
    "mail": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    "lock": '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    "shield": '<path d="M12 3 4.5 6v5.4c0 4.5 3.2 7.8 7.5 9.6 4.3-1.8 7.5-5.1 7.5-9.6V6L12 3Z"/><path d="m9 12 2.2 2.2L15.3 10"/>',
    "spark": '<path d="m12 3 1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9L12 3Z"/>',
    "cube": '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    "office": '<path d="M4 21V5l8-2v18M12 8h8v13M8 8h0M8 12h0M8 16h0M16 12h0M16 16h0"/><path d="M2 21h20"/>',
}


def icon(name: str, cls: str = "") -> str:
    extra = f" {cls}" if cls else ""
    return (
        f'<svg class="icon{extra}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" '
        f'aria-hidden="true" focusable="false">{ICONS[name]}</svg>'
    )


def rich(value: str) -> str:
    """Escape copy, then allow the deliberate <br> line-break token."""
    return html.escape(str(value), quote=False).replace("&lt;br&gt;", "<br>")


def attr(value: str) -> str:
    return html.escape(str(value), quote=True)


def sp(en: str, zh: str, cls: str = "") -> str:
    c = f' class="{cls}"' if cls else ""
    return f'<span{c} data-lang="en">{rich(en)}</span><span{c} data-lang="zh">{rich(zh)}</span>'


def bi(tag: str, en: str, zh: str, cls: str = "", attrs: str = "") -> str:
    c = f' class="{cls}"' if cls else ""
    a = f" {attrs}" if attrs else ""
    return f'<{tag}{c}{a}>{sp(en, zh)}</{tag}>'


def img(base: str, alt_en: str, alt_zh: str, cls: str = "", sizes: str = "(max-width: 700px) 100vw, 50vw", eager: bool = False) -> str:
    src = f"/assets/img/{base}-960.webp"
    srcset = ", ".join(f"/assets/img/{base}-{w}.webp {w}w" for w in (480, 960, 1600))
    c = f' class="{cls}"' if cls else ""
    load = 'loading="eager" fetchpriority="high"' if eager else 'loading="lazy" decoding="async"'
    return (
        f'<img{c} src="{src}" srcset="{srcset}" sizes="{sizes}" width="1600" height="900" '
        f'alt="{attr(alt_en)}" data-alt-en="{attr(alt_en)}" data-alt-zh="{attr(alt_zh)}" {load}>'
    )


def lang_switch() -> str:
    return (
        '<div class="lang-switch" role="group" aria-label="Language / 語言">'
        '<button class="lang-btn is-active" type="button" data-set-lang="en" aria-pressed="true" lang="en">EN</button>'
        '<button class="lang-btn" type="button" data-set-lang="zh" aria-pressed="false" lang="zh-Hant">繁體中文</button>'
        '</div>'
    )


def brand() -> str:
    return (
        '<a class="brand" href="/" aria-label="Antares — back to home">'
        '<img src="/assets/brand/antares-logo.svg" width="528" height="120" alt="Antares">'
        '</a>'
    )


COMPANY_LINKS = [
    ("about", "/about/", "About Us", "關於我們", "Our purpose, vision and operating philosophy.", "我們的使命、願景與營運理念。"),
    ("team", "/about/team/", "Our Team", "我們的團隊", "The people and disciplines behind the platform.", "平台背後的團隊與專業能力。"),
    ("partners", "/about/partners/", "Partnerships", "合作夥伴", "How we build for the long term—together.", "我們如何與夥伴長期共建。"),
]


def mega_panel_solution() -> str:
    cards = []
    for key in H.SOLUTION_ORDER:
        s = H.SOLUTIONS[key]
        cards.append(
            f'<a class="mega-solution" href="/solutions/{key}/">'
            f'<span class="mega-solution__media">{img(s["image"], s["alt_en"], s["alt_zh"], sizes="(max-width: 1100px) 100vw, 200px")}'
            f'<span class="mega-solution__num">{s["num"]}</span></span>'
            f'<span class="mega-solution__copy"><span class="mega-solution__name">{sp(s["name_en"], s["name_zh"])}</span>'
            f'<span class="mega-solution__desc">{sp(s["nav_desc_en"], s["nav_desc_zh"])}</span></span>'
            f'{icon("arrow_up_right", "mega-solution__arrow")}</a>'
        )
    return (
        '<div class="mega__inner mega__inner--solutions">'
        '<div class="mega__head"><span class="mega__label">' + sp("Solutions for the full compute lifecycle", "貫穿算力全生命週期的解決方案") + '</span>'
        '<a class="mega__all" href="/solutions/">' + sp("View all solutions", "查看所有解決方案") + icon("arrow") + '</a></div>'
        '<div class="mega-solutions">' + "".join(cards) + '</div>'
        '</div>'
    )


def mega_panel_industries() -> str:
    items = []
    for ind in C.INDUSTRIES:
        items.append(
            f'<a class="mega-industry" href="/industries/{ind["slug"]}/">'
            f'<span class="mega-industry__num">{ind["num"]}</span>'
            f'<span class="mega-industry__text"><span class="mega-industry__name">{sp(ind["name_en"], ind["name_zh"])}</span>'
            f'<span class="mega-industry__tag">{sp(ind["tagline_en"], ind["tagline_zh"])}</span></span>'
            f'{icon("arrow_up_right", "mega-industry__arrow")}</a>'
        )
    return (
        '<div class="mega__inner mega__inner--industries">'
        '<div class="mega__head"><span class="mega__label">' + sp("Purpose-built infrastructure for your industry", "為您的產業打造專用基礎設施") + '</span>'
        '<a class="mega__all" href="/industries/">' + sp("Industries overview", "產業應用總覽") + icon("arrow") + '</a></div>'
        '<div class="mega-industries">' + "".join(items) + '</div>'
        '</div>'
    )


def mega_panel_company() -> str:
    cards = []
    for key, href, en, zh, desc_en, desc_zh in COMPANY_LINKS:
        n = {"about": "01", "team": "02", "partners": "03"}[key]
        cards.append(
            f'<a class="mega-company" href="{href}">'
            f'<span class="mega-company__num">{n}</span>'
            f'<span class="mega-company__copy"><span class="mega-company__name">{sp(en, zh)}</span>'
            f'<span class="mega-company__desc">{sp(desc_en, desc_zh)}</span></span>'
            f'{icon("arrow_up_right", "mega-company__arrow")}</a>'
        )
    return (
        '<div class="mega__inner mega__inner--company">'
        '<div class="mega__head"><span class="mega__label">' + sp("Engineers, operators, and partners behind the platform", "平台背後的工程師、營運團隊與夥伴") + '</span>'
        '<a class="mega__all" href="/about/">' + sp("About Antares", "認識安塔里斯") + icon("arrow") + '</a></div>'
        '<div class="mega-companies">' + "".join(cards) + '</div>'
        '</div>'
    )


def mobile_accordion(name: str, en: str, zh: str, links: list[tuple[str, str, str, str]], all_href: str, all_en: str, all_zh: str) -> str:
    rows = "".join(f'<a class="m-link" href="{href}"><span>{sp(a, b)}</span>{icon("arrow_up_right")}</a>' for href, a, b, _ in links)
    return (
        f'<details class="m-acc"><summary><span>{sp(en, zh)}</span><span class="m-acc__icon" aria-hidden="true"></span></summary>'
        f'<div class="m-acc__body">{rows}<a class="m-link m-link--all" href="{all_href}"><span>{sp(all_en, all_zh)}</span>{icon("arrow")}</a></div></details>'
    )


def header(current: str) -> str:
    title = sp("ENG", "中文")
    # Screen-reader friendly primary nav label; visible labels carry both languages.
    sol_links = [(f"/solutions/{k}/", H.SOLUTIONS[k]["name_en"], H.SOLUTIONS[k]["name_zh"], "") for k in H.SOLUTION_ORDER]
    ind_links = [(f"/industries/{i['slug']}/", i["name_en"], i["name_zh"], "") for i in C.INDUSTRIES]
    comp_links = [(href, en, zh, "") for _, href, en, zh, _, _ in COMPANY_LINKS]
    mobile = (
        mobile_accordion("solutions", "Solutions", "解決方案", sol_links, "/solutions/", "All solutions", "所有解決方案")
        + mobile_accordion("industries", "Industries", "產業應用", ind_links, "/industries/", "All industries", "所有產業應用")
        + mobile_accordion("company", "Company", "關於公司", comp_links, "/about/", "About Antares", "認識安塔里斯")
        + f'<a class="m-link m-link--direct" href="/contact/"><span>{sp("Contact", "聯絡我們")}</span>{icon("arrow_up_right")}</a>'
    )
    mega_items = [
        ("solutions", "Solutions", "解決方案", current == "solutions", mega_panel_solution()),
        ("industries", "Industries", "產業應用", current == "industries", mega_panel_industries()),
        ("company", "Company", "關於公司", current == "about", mega_panel_company()),
    ]
    nav = []
    for key, en, zh, active, panel in mega_items:
        nav.append(
            f'<li class="nav-item nav-item--mega" data-menu="{key}">'
            f'<button class="nav-link nav-trigger{" is-active" if active else ""}" type="button" aria-expanded="false" aria-controls="mega-{key}">'
            f'<span>{sp(en, zh)}</span>{icon("chevron", "nav-chevron")}</button>'
            f'<div class="mega mega--{key}" id="mega-{key}" aria-label="{en} menu">{panel}</div></li>'
        )
    contact_active = current == "contact"
    nav.append(
        f'<li class="nav-item"><a class="nav-link nav-link--contact{" is-active" if contact_active else ""}" href="/contact/"'
        f'{" aria-current=\"page\"" if contact_active else ""}><span>{sp("Contact", "聯絡我們")}</span></a></li>'
    )
    return (
        '<header class="site-header" id="site-header">'
        '<div class="container header-inner">'
        + brand()
        + '<nav class="desktop-nav" aria-label="Primary navigation / 主導覽"><ul class="nav-list">'
        + "".join(nav)
        + '</ul></nav>'
        + '<div class="header-tools">' + lang_switch()
        + '<button class="menu-toggle" type="button" aria-label="Open menu / 打開選單" aria-controls="mobile-menu" aria-expanded="false">'
          '<span class="menu-toggle__label">' + sp("Menu", "選單") + '</span>'
          '<span class="menu-toggle__lines" aria-hidden="true"><i></i><i></i></span></button>'
        + '</div></div>'
        + '<div class="nav-backdrop" data-nav-close></div>'
        + '<div class="mobile-menu" id="mobile-menu" hidden>'
          '<div class="mobile-menu__scrim" data-nav-close></div>'
          '<div class="mobile-menu__panel" role="dialog" aria-modal="true" aria-label="Site menu / 網站選單">'
          '<p class="mobile-menu__eyebrow">' + sp("Navigate Antares", "瀏覽安塔里斯") + '</p>'
          '<nav class="mobile-nav" aria-label="Mobile navigation / 行動版導覽">' + mobile + '</nav>'
          '<div class="mobile-menu__foot"><p>' + sp("Infrastructure for the next era of computing.", "為下一個運算時代打造基礎設施。") + '</p>'
          '<a href="mailto:' + EMAIL + '">' + EMAIL + '</a></div>'
          '</div></div>'
        '</header>'
    )


def prevnext_solution(key: str) -> str:
    other_key = "ai-infrastructure" if key == "hpc-data-center" else "hpc-data-center"
    s = H.SOLUTIONS[other_key]
    return (
        '<section class="section solution-next-section"><div class="container">'
        '<a class="solution-next reveal" href="/solutions/' + other_key + '/">'
        '<span class="solution-next__meta"><span class="eyebrow">' + sp("Explore the other path", "探索另一條路徑") + '</span>'
        '<span class="solution-next__num">' + s["num"] + '</span></span>'
        '<span class="solution-next__body"><span class="solution-next__name">' + sp(s["name_en"], s["name_zh"]) + '</span>'
        '<span class="solution-next__tag">' + sp(s["tagline_en"], s["tagline_zh"]) + '</span></span>'
        '<span class="solution-next__arrow">' + icon("arrow_up_right") + '</span></a>'
        '</div></section>'
    )


def footer() -> str:
    sol = "".join(
        f'<li><a class="footer-link" href="/solutions/{k}/">{sp(H.SOLUTIONS[k]["name_en"], H.SOLUTIONS[k]["name_zh"])}</a></li>'
        for k in H.SOLUTION_ORDER
    )
    inds = "".join(f'<li><a class="footer-link" href="/industries/{i["slug"]}/">{sp(i["name_en"], i["name_zh"])}</a></li>' for i in C.INDUSTRIES)
    comp = "".join(f'<li><a class="footer-link" href="{href}">{sp(en, zh)}</a></li>' for _, href, en, zh, _, _ in COMPANY_LINKS)
    return (
        '<footer class="site-footer">'
        '<div class="container">'
        '<div class="footer-top">'
        '<div class="footer-brand">' + brand()
        + '<p class="footer-brand__copy">' + sp(H.FOOTER["brand_en"], H.FOOTER["brand_zh"]) + '</p>'
        + '<p class="footer-brand__tag">' + sp(H.FOOTER["tag_en"], H.FOOTER["tag_zh"]) + '</p>'
        + '<div class="footer-ask"><p>' + sp(H.FOOTER["newsletter_en"], H.FOOTER["newsletter_zh"]) + '</p>'
          '<a class="footer-ask__link" href="/contact/">' + sp(H.FOOTER["newsletter_link_en"], H.FOOTER["newsletter_link_zh"]) + icon("arrow") + '</a></div>'
        + '</div>'
        + '<nav class="footer-nav" aria-label="Footer navigation / 頁尾導覽">'
        + '<div class="footer-col footer-col--solutions"><h2 class="footer-heading">' + sp("Solutions", "解決方案") + '</h2><ul>'
        + '<li><a class="footer-link" href="/solutions/">' + sp("Solutions Overview", "解決方案總覽") + '</a></li>' + sol + '</ul></div>'
        + '<div class="footer-col footer-col--industries"><h2 class="footer-heading">' + sp("Industries", "產業應用") + '</h2><ul>' + inds + '</ul></div>'
        + '<div class="footer-col footer-col--company"><h2 class="footer-heading">' + sp("Company", "關於公司") + '</h2><ul>' + comp
        + '<li><a class="footer-link" href="/contact/">' + sp("Contact Us", "聯絡我們") + '</a></li></ul></div>'
        + '<div class="footer-col footer-col--contact"><h2 class="footer-heading">' + sp("Contact", "聯絡我們") + '</h2><ul class="footer-contact">'
        + '<li><span class="footer-mini">' + sp("Business email", "商務信箱") + '</span><a class="footer-link footer-link--email" href="mailto:' + EMAIL + '">' + EMAIL + '</a></li>'
        + '<li><span class="footer-mini">' + sp("Phone", "聯絡電話") + '</span><span class="footer-value">' + sp("Available on request", "來信索取") + '</span></li>'
        + '<li><span class="footer-mini">' + sp("Company address", "公司地址") + '</span><span class="footer-value">' + sp("Available on request", "來信索取") + '</span></li>'
        + '</ul></div>'
        + '</nav></div>'
        '<div class="footer-bottom"><p class="footer-copy">© ' + YEAR + ' Antares<span class="footer-dot">·</span><span>' + sp("All rights reserved.", "保留所有權利。") + '</span></p>'
        '<div class="footer-legal"><a class="footer-link" href="/privacy-policy/">' + sp("Privacy Policy", "隱私權政策") + '</a>'
        '<span class="footer-dot">·</span><button class="footer-link footer-button" type="button" data-open-cookies>' + sp("Cookie Settings", "Cookie 設定") + '</button>'
        '<span class="footer-dot">·</span><a class="footer-link" href="#top">' + sp("Back to top", "回到頂部") + icon("arrow_up_right") + '</a></div></div>'
        '</div></footer>'
    )


def cookie_dialog() -> str:
    return (
        '<dialog class="cookie-dialog" id="cookie-dialog" aria-labelledby="cookie-title">'
        '<div class="cookie-dialog__card">'
        '<button class="icon-btn cookie-dialog__close" type="button" data-close-cookies aria-label="Close / 關閉">'
        '<span></span><span></span></button>'
        '<p class="eyebrow cookie-dialog__eyebrow">' + sp("Privacy preferences", "隱私偏好設定") + '</p>'
        '<h2 id="cookie-title">' + sp("Your privacy, your choice.", "您的隱私，由您選擇。") + '</h2>'
        '<p class="cookie-dialog__intro">' + sp(
            "This site stores your language preference in your browser. We do not use advertising cookies or third-party trackers. Optional analytics would only be enabled with your consent.",
            "本網站會在您的瀏覽器中記住語言偏好。我們不使用廣告 Cookie 或第三方追蹤器；選用的分析工具僅在取得您的同意後才會啟用。"
        ) + '</p>'
        '<div class="cookie-options">'
        '<label class="cookie-option"><span><strong>' + sp("Strictly necessary", "絕對必要") + '</strong><small>' + sp("Required for site preferences and security.", "用於網站偏好與安全，無法停用。") + '</small></span><input type="checkbox" checked disabled></label>'
        '<label class="cookie-option"><span><strong>' + sp("Optional analytics", "選用分析") + '</strong><small>' + sp("Off by default. Not currently loaded on this site.", "預設關閉，本站目前尚未載入。") + '</small></span><input type="checkbox" id="cookie-analytics" data-cookie-preference></label>'
        '</div>'
        '<div class="cookie-dialog__actions"><button class="btn btn--primary" type="button" data-save-cookies>' + sp("Save preferences", "儲存偏好") + '</button>'
        '<button class="btn btn--quiet" type="button" data-close-cookies>' + sp("Close", "關閉") + '</button></div>'
        '</div></dialog>'
    )


def cta_band(cta: dict, cls: str = "", button_class: str = "") -> str:
    bc = ("btn btn--primary btn--on-dark " + button_class).strip()
    return (
        '<section class="cta-band ' + cls + '" aria-labelledby="cta-title">'
        '<div class="cta-band__glow" aria-hidden="true"></div><div class="cta-band__rings" aria-hidden="true"></div><div class="cta-band__grid" aria-hidden="true"></div>'
        '<div class="container cta-band__inner reveal">'
        '<p class="eyebrow cta-band__eyebrow">' + sp(cta["eyebrow_en"], cta["eyebrow_zh"]) + '</p>'
        '<h2 class="cta-band__title" id="cta-title">' + sp(cta["title_en"], cta["title_zh"]) + '</h2>'
        '<p class="cta-band__lead">' + sp(cta["lead_en"], cta["lead_zh"]) + '</p>'
        '<a class="' + bc + '" href="' + cta["href"] + '"><span>' + sp(cta["cta_en"], cta["cta_zh"]) + '</span>' + icon("arrow") + '</a>'
        '</div></section>'
    )


def page(*, slug: str, title_en: str, title_zh: str, desc_en: str, desc_zh: str, body: str, current: str, meta_class: str = "", body_class: str = "") -> str:
    return f'''<!DOCTYPE html>
<html lang="en" data-lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title data-en="{attr(title_en)}" data-zh="{attr(title_zh)}">{html.escape(title_en)}</title>
<meta name="description" content="{attr(desc_en)}" data-en="{attr(desc_en)}" data-zh="{attr(desc_zh)}">
<meta name="theme-color" content="#050818">
<meta name="color-scheme" content="dark">
<meta property="og:title" content="{attr(title_en)}" data-en="{attr(title_en)}" data-zh="{attr(title_zh)}">
<meta property="og:description" content="{attr(desc_en)}" data-en="{attr(desc_en)}" data-zh="{attr(desc_zh)}">
<meta property="og:type" content="website">
<script>try{{var l=localStorage.getItem('antares-lang');var q=new URLSearchParams(location.search).get('lang');if(q==='zh'||q==='zh-Hant'||q==='zh-TW')l='zh';if(l==='zh'){{document.documentElement.dataset.lang='zh';document.documentElement.lang='zh-Hant';}}}}catch(e){{}}document.documentElement.classList.add('js');</script>
<link rel="icon" href="/assets/brand/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/fonts/noto.css">
<link rel="stylesheet" href="/assets/css/main.css">
<script src="/assets/js/hero-canvas.js" defer></script>
<script src="/assets/js/site.js" defer></script>
</head>
<body id="top" class="page-{slug} {body_class}" data-page="{slug}">
<a class="skip-link" href="#main"><span data-lang="en">Skip to content</span><span data-lang="zh">跳至主要內容</span></a>
{header(current)}
{body}
{footer()}
{cookie_dialog()}
</body>
</html>'''


# ---------------------------------------------------------------------------
# Reusable components for page bodies
# ---------------------------------------------------------------------------
def section_header(eyebrow_en: str, eyebrow_zh: str, title_en: str, title_zh: str, lead_en: str, lead_zh: str, link_html: str = "", cls: str = "") -> str:
    return (
        '<div class="section-head ' + cls + ' reveal">'
        '<div class="section-head__main"><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp(eyebrow_en, eyebrow_zh) + '</p>'
        '<h2 class="section-head__title">' + sp(title_en, title_zh) + '</h2></div>'
        '<div class="section-head__aside"><p class="section-head__lead">' + sp(lead_en, lead_zh) + '</p>' + link_html + '</div>'
        '</div>'
    )


def text_link(href: str, en: str, zh: str, cls: str = "") -> str:
    return f'<a class="text-link {cls}" href="{href}"><span>{sp(en, zh)}</span>{icon("arrow")}</a>'


def industry_card(ind: dict, extra_cls: str = "") -> str:
    return (
        '<a class="industry-card reveal ' + extra_cls + '" href="/industries/' + ind["slug"] + '/">'
        '<figure class="industry-card__media">' + img("industries/" + ind["slug"], ind["alt_en"], ind["alt_zh"], sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 55vw") + '</figure>'
        '<span class="industry-card__shade" aria-hidden="true"></span>'
        '<span class="industry-card__content">'
        '<span class="industry-card__top"><span class="industry-card__num">' + ind["num"] + '</span>' + icon("arrow_up_right", "industry-card__arrow") + '</span>'
        '<span class="industry-card__body"><span class="industry-card__name">' + sp(ind["name_en"], ind["name_zh"]) + '</span>'
        '<span class="industry-card__tagline">' + sp(ind["tagline_en"], ind["tagline_zh"]) + '</span>'
        '<span class="industry-card__desc">' + sp(ind["desc_en"], ind["desc_zh"]) + '</span></span>'
        '<span class="industry-card__more text-link">' + sp("Learn more", "了解更多") + icon("arrow") + '</span>'
        '</span></a>'
    )


# ---------------------------------------------------------------------------
# Home
# ---------------------------------------------------------------------------
def home_hero() -> str:
    partners = ""
    for key, name in C.PARTNERS:
        partners += f'<span class="trust__logo"><img src="/assets/brand/partners/{key}.svg" width="400" height="120" alt="{name}"></span>'
    groups = f'<div class="trust__group">{partners}</div>'
    hero_cta = (
        '<a class="btn btn--primary" href="' + H.HERO["cta_primary_href"] + '"><span>' + sp(H.HERO["cta_primary_en"], H.HERO["cta_primary_zh"]) + '</span>' + icon("arrow") + '</a>'
        '<a class="text-link hero__secondary" href="' + H.HERO["cta_secondary_href"] + '"><span>' + sp(H.HERO["cta_secondary_en"], H.HERO["cta_secondary_zh"]) + '</span>' + icon("arrow_up_right") + '</a>'
    )
    title_lines = []
    for lang, copy in (("en", H.HERO["title_en"]), ("zh", H.HERO["title_zh"])):
        parts = copy.split("<br>")
        for index, part in enumerate(parts):
            accent = " hero__line--accent" if index == len(parts) - 1 else ""
            title_lines.append(f'<span class="hero__line{accent}" data-lang="{lang}">{part}</span>')
    hero_title = "".join(title_lines)
    return (
        '<section class="hero" id="hero" data-hero aria-labelledby="hero-title">'
        '<div class="hero__backdrop" aria-hidden="true"><canvas id="hero-canvas"></canvas></div>'
        '<div class="hero__grid" aria-hidden="true"></div><div class="hero__glow" aria-hidden="true"></div>'
        '<div class="container hero__inner">'
        '<div class="hero__copy">'
        '<p class="hero__eyebrow"><span class="status-dot" aria-hidden="true"></span>' + sp(H.HERO["eyebrow_en"], H.HERO["eyebrow_zh"]) + '</p>'
        '<h1 class="hero__title" id="hero-title">' + hero_title + '</h1>'
        '<p class="hero__lead">' + sp(H.HERO["lead_en"], H.HERO["lead_zh"]) + '</p>'
        '<div class="hero__actions">' + hero_cta + '</div>'
        '</div>'
        '<a class="hero__scroll" href="#solutions" aria-label="Scroll to solutions / 向下探索解決方案"><span class="hero__scroll-track" aria-hidden="true"><i></i></span><span>' + sp("Scroll to explore", "向下探索") + '</span></a>'
        '</div>'
        '<div class="trust trust--hero" aria-label="Technology ecosystem partners / 技術生態夥伴">'
        '<div class="container trust__inner">'
        '<div class="trust__meta"><span class="trust__label">' + sp(H.TRUST["label_en"], H.TRUST["label_zh"]) + '</span>'
        '<span class="trust__caption">' + sp(H.TRUST["caption_en"], H.TRUST["caption_zh"]) + '</span></div>'
        '<div class="trust__marquee"><div class="trust__track">' + groups + groups.replace('class="trust__group"', 'class="trust__group" aria-hidden="true"') + '</div></div>'
        '</div></div>'
        '</section>'
    )


def home_solutions() -> str:
    cards = []
    for idx, card in enumerate(H.HOME_SOLUTIONS["cards"]):
        points = "".join(f'<li>{sp(p_en, p_zh)}</li>' for p_en, p_zh in zip(card["points_en"], card["points_zh"]))
        cards.append(
            f'<article class="solution-card reveal solution-card--{idx + 1}">'
            f'<figure class="solution-card__media">{img(card["image"], card["alt_en"], card["alt_zh"], sizes="(max-width: 900px) 100vw, 50vw")}'
            f'<span class="solution-card__shade" aria-hidden="true"></span>'
            f'<span class="solution-card__num" aria-hidden="true">{card["num"]}</span>'
            f'<span class="solution-card__motif" aria-hidden="true"><i></i><i></i><i></i></span>'
            f'</figure>'
            f'<div class="solution-card__content">'
            f'<p class="eyebrow solution-card__eyebrow">{sp(card["kicker_en"], card["kicker_zh"])}</p>'
            f'<h3 class="solution-card__title">{sp(card["name_en"], card["name_zh"])}</h3>'
            f'<ul class="solution-card__points">{points}</ul>'
            f'<div class="solution-card__foot">{text_link(card["href"], card["link_en"], card["link_zh"], "text-link--light")}</div>'
            f'</div></article>'
        )
    head = section_header(
        H.HOME_SOLUTIONS["eyebrow_en"], H.HOME_SOLUTIONS["eyebrow_zh"],
        H.HOME_SOLUTIONS["title_en"], H.HOME_SOLUTIONS["title_zh"],
        H.HOME_SOLUTIONS["lead_en"], H.HOME_SOLUTIONS["lead_zh"],
        '<div class="section-head__link">' + text_link("/solutions/", H.HOME_SOLUTIONS["link_en"], H.HOME_SOLUTIONS["link_zh"]) + '</div>',
        "section-head--solutions section-head--split"
    )
    return (
        '<section class="section solutions-home" id="solutions">'
        '<div class="container">' + head + '<div class="solution-grid">' + "".join(cards) + '</div></div></section>'
    )


def home_industries() -> str:
    cards = "".join(industry_card(ind) for ind in C.INDUSTRIES)
    head = section_header(
        H.HOME_INDUSTRIES["eyebrow_en"], H.HOME_INDUSTRIES["eyebrow_zh"],
        H.HOME_INDUSTRIES["title_en"], H.HOME_INDUSTRIES["title_zh"],
        H.HOME_INDUSTRIES["lead_en"], H.HOME_INDUSTRIES["lead_zh"],
        '<div class="section-head__link">' + text_link("/industries/", H.HOME_INDUSTRIES["link_en"], H.HOME_INDUSTRIES["link_zh"]) + '</div>',
        "section-head--industries section-head--split"
    )
    return (
        '<section class="section industries-home" id="industries">'
        '<div class="container">' + head + '<div class="industry-grid">' + cards + '</div></div></section>'
    )


def build_home() -> str:
    body = (
        '<main id="main">'
        + home_hero()
        + home_solutions()
        + home_industries()
        + cta_band(C.CTAS["home"], "cta-band--home")
        + '</main>'
    )
    return page(
        slug="home",
        title_en="Antares — Cloud infrastructure built for AI and high-performance computing",
        title_zh="Antares 安塔里斯 — 為 AI 與高效能運算而生的雲端基礎設施",
        desc_en="Antares designs, builds and operates data centers purpose-built for AI training, inference and scientific computing—delivered as a cloud service.",
        desc_zh="安塔里斯設計、建置並營運專為 AI 訓練、推論與科學運算打造的資料中心，並以雲端服務形式交付可擴展的算力容量。",
        body=body,
        current="home",
    )


# ---------------------------------------------------------------------------
# Solutions
# ---------------------------------------------------------------------------
def breadcrumb(items: list[tuple[str, str, str]]) -> str:
    rows: list[str] = []
    for idx, (href, en, zh) in enumerate(items):
        last = idx == len(items) - 1
        if idx > 0:
            rows.append('<li class="breadcrumb__sep" aria-hidden="true">/</li>')
        if last:
            rows.append(f'<li aria-current="page">{sp(en, zh)}</li>')
        else:
            rows.append(f'<li><a href="{href}">{sp(en, zh)}</a></li>')
    return '<nav class="breadcrumb" aria-label="Breadcrumb / 頁面路徑"><ol>' + "".join(rows) + '</ol></nav>'


def solutions_overview() -> str:
    o = H.SOLUTIONS_OVERVIEW
    cards = []
    for i, key in enumerate(H.SOLUTION_ORDER):
        s = H.SOLUTIONS[key]
        caps = getattr(C, s["capabilities"])
        chips = "".join(f'<li>{sp(c["title_en"], c["title_zh"])}</li>' for c in caps[:3])
        cards.append(
            f'<article class="path-card reveal"><div class="path-card__media">{img(s["image"], s["alt_en"], s["alt_zh"], sizes="(max-width: 900px) 100vw, 50vw")}'
            f'<span class="path-card__num">{s["num"]}</span></div>'
            f'<div class="path-card__body"><p class="eyebrow">{sp("Solutions / " + s["num"], "解決方案 / " + s["num"])}</p>'
            f'<h3 class="path-card__title">{sp(s["name_en"], s["name_zh"])}</h3>'
            f'<p class="path-card__tagline">{sp(s["tagline_en"], s["tagline_zh"])}</p>'
            f'<p class="path-card__lead">{sp(s["lead_en"], s["lead_zh"])}</p>'
            f'<ul class="path-card__chips">{chips}</ul>'
            f'<div class="path-card__foot">{text_link("/solutions/" + key + "/", o["detail_link_en"], o["detail_link_zh"])}</div></div></article>'
        )
    body = (
        '<main id="main">'
        '<section class="inner-hero inner-hero--solutions">'
        '<div class="container inner-hero__grid">'
        '<div class="inner-hero__copy">' + breadcrumb([("/", "Home", "首頁"), ("/solutions/", "Solutions", "解決方案")])
        + '<p class="eyebrow"><i class="eyebrow__mark"></i>' + sp(o["eyebrow_en"], o["eyebrow_zh"]) + '</p>'
        + '<h1 class="inner-hero__title">' + sp(o["title_en"], o["title_zh"]) + '</h1>'
        + '<p class="inner-hero__lead">' + sp(o["lead_en"], o["lead_zh"]) + '</p>'
        + '<div class="inner-hero__actions"><a class="btn btn--primary" href="/contact/"><span>' + sp(o["cta_en"], o["cta_zh"]) + '</span>' + icon("arrow") + '</a>'
          '<a class="text-link" href="#paths"><span>' + sp("Explore solutions", "探索解決方案") + '</span>' + icon("arrow_down") + '</a></div>'
        + '</div>'
        '<figure class="inner-hero__art"><div class="art-frame">' + img(o["image"], o["image_alt_en"], o["image_alt_zh"], sizes="(max-width: 900px) 100vw, 50vw", eager=True)
        + '<span class="art-frame__tag">' + sp("Full-lifecycle infrastructure", "全生命週期基礎設施") + '</span>'
        + '<span class="art-frame__index">A / 01</span></div>'
        + '<figcaption>' + sp("Engineered at every layer. Delivered as one.", "每一層精心設計，整合為一個完整方案。") + '</figcaption></figure>'
        '</div></section>'
        '<section class="section solutions-overview" id="paths"><div class="container">'
        + section_header(o["section_label_en"], o["section_label_zh"], o["section_title_en"], o["section_title_zh"], o["intro_en"], o["intro_zh"], cls="section-head--split")
        + '<div class="path-grid">' + "".join(cards) + '</div></div></section>'
        + cta_band(C.CTAS["solutions"], "cta-band--solutions")
        + '</main>'
    )
    return page(
        slug="solutions", current="solutions",
        title_en="Solutions — Antares", title_zh="解決方案 — Antares 安塔里斯",
        desc_en="Explore Antares solutions: high-performance computing data center infrastructure and growth-oriented AI infrastructure.",
        desc_zh="探索安塔里斯的解決方案：高效能運算資料中心基礎設施與成長型 AI 基礎設施。",
        body=body,
    )


def solution_detail(key: str) -> str:
    s = H.SOLUTIONS[key]
    caps = getattr(C, s["capabilities"])
    if key == "hpc-data-center":
        spans = ["7", "5", "4", "4", "4", "5", "7"]
    else:
        spans = ["7", "5", "4", "4", "4", "12"]
    cards = []
    for idx, cap in enumerate(caps):
        span = spans[idx] if idx < len(spans) else "4"
        cards.append(
            f'<article class="cap-card cap-card--span{span} reveal">'
            f'<figure class="cap-card__media">{img("solutions/" + cap["slug"], cap["title_en"] + " — abstract blue illustration", cap["title_zh"] + "——藍色抽象插畫", sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 50vw")}'
            f'<span class="cap-card__shade" aria-hidden="true"></span><span class="cap-card__num" aria-hidden="true">{idx + 1:02d}</span></figure>'
            f'<div class="cap-card__content"><p class="cap-card__kicker">' + sp("Capability " + f"{idx + 1:02d}", "能力 " + f"{idx + 1:02d}") + '</p>'
            f'<h3 class="cap-card__title">{sp(cap["title_en"], cap["title_zh"])}</h3>'
            f'<p class="cap-card__desc">{sp(cap["desc_en"], cap["desc_zh"])}</p></div></article>'
        )
    body = (
        '<main id="main">'
        '<section class="detail-hero detail-hero--solution">'
        '<div class="container">' + breadcrumb([("/", "Home", "首頁"), ("/solutions/", "Solutions", "解決方案"), (f"/solutions/{key}/", s["short_en"], s["short_zh"])])
        + '<div class="detail-hero__grid">'
        '<div class="detail-hero__copy"><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp("Solutions / " + s["num"], "解決方案 / " + s["num"]) + '</p>'
        '<h1 class="detail-hero__title">' + sp(s["name_en"], s["name_zh"]) + '</h1>'
        '<p class="detail-hero__tagline">' + sp(s["tagline_en"], s["tagline_zh"]) + '</p>'
        '<p class="detail-hero__lead">' + sp(s["lead_en"], s["lead_zh"]) + '</p>'
        '<div class="detail-hero__actions"><a class="btn btn--primary" href="/contact/?interest=' + key + '"><span>' + sp(s["cta_en"], s["cta_zh"]) + '</span>' + icon("arrow") + '</a></div></div>'
        '<figure class="detail-hero__art"><div class="art-frame art-frame--square">' + img(s["image"], s["alt_en"], s["alt_zh"], sizes="(max-width: 900px) 100vw, 48vw", eager=True)
        + '<span class="art-frame__index">' + s["num"] + ' / ' + sp("Antares", "安塔里斯") + '</span></div>'
        '<figcaption class="detail-hero__caption">' + sp("Built to perform. Designed to last.", "為卓越效能而建，為長久運行而設計。") + '</figcaption></figure>'
        '</div></div></section>'
        '<section class="section capability-section" id="capabilities"><div class="container">'
        + section_header(s["cap_eyebrow_en"], s["cap_eyebrow_zh"], s["spectrum_en"], s["spectrum_zh"], s["cap_intro_en"], s["cap_intro_zh"], cls="section-head--split")
        + f'<div class="cap-grid cap-grid--{len(caps)}">' + "".join(cards) + '</div></div></section>'
        + prevnext_solution(key)
        + cta_band(C.CTAS["solutions"])
        + '</main>'
    )
    return page(
        slug="solution-" + key, current="solutions",
        title_en=s["name_en"] + " — Antares", title_zh=s["name_zh"] + " — Antares 安塔里斯",
        desc_en=s["tagline_en"] + " " + s["lead_en"],
        desc_zh=s["tagline_zh"] + s["lead_zh"],
        body=body,
    )


# ---------------------------------------------------------------------------
# Industries
# ---------------------------------------------------------------------------
def why_us() -> str:
    w = H.WHY_US
    cards = "".join(
        f'<article class="why-card reveal"><span class="why-card__num">{p["num"]}</span><h3 class="why-card__title">{sp(p["title_en"], p["title_zh"])}</h3>'
        f'<p class="why-card__body">{sp(p["body_en"], p["body_zh"])}</p></article>' for p in w["pillars"]
    )
    return (
        '<section class="section why-section"><div class="container">'
        + section_header(w["eyebrow_en"], w["eyebrow_zh"], w["title_en"], w["title_zh"], w["lead_en"], w["lead_zh"], cls="section-head--split")
        + '<div class="why-grid">' + cards + '</div></div></section>'
    )


def industries_overview() -> str:
    o = H.INDUSTRIES_OVERVIEW
    cards = "".join(industry_card(ind) for ind in C.INDUSTRIES)
    body = (
        '<main id="main">'
        '<section class="inner-hero inner-hero--industries">'
        '<div class="container inner-hero__grid">'
        '<div class="inner-hero__copy">' + breadcrumb([("/", "Home", "首頁"), ("/industries/", "Industries", "產業應用")])
        + '<p class="eyebrow"><i class="eyebrow__mark"></i>' + sp(o["eyebrow_en"], o["eyebrow_zh"]) + '</p>'
        + '<h1 class="inner-hero__title">' + sp(o["title_en"], o["title_zh"]) + '</h1>'
        + '<p class="inner-hero__lead">' + sp(o["lead_en"], o["lead_zh"]) + '</p>'
        + '<div class="inner-hero__actions"><a class="btn btn--primary" href="#industry-list"><span>' + sp(o["cta_en"], o["cta_zh"]) + '</span>' + icon("arrow_down") + '</a></div></div>'
        '<figure class="inner-hero__art"><div class="art-frame">' + img(o["image"], o["image_alt_en"], o["image_alt_zh"], sizes="(max-width: 900px) 100vw, 50vw", eager=True)
        + '<span class="art-frame__tag">' + sp("Eight industries. One platform.", "八大產業，一個平台。") + '</span><span class="art-frame__index">B / 02</span></div>'
        '<figcaption>' + sp("Different ambitions. A shared foundation for what comes next.", "不同的雄心，同一個面向未來的基礎。") + '</figcaption></figure>'
        '</div></section>'
        + why_us()
        + '<section class="section industries-overview" id="industry-list"><div class="container">'
        + section_header(o["section_label_en"], o["section_label_zh"], o["section_title_en"], o["section_title_zh"],
                         "Explore the opportunity, the infrastructure, and the Antares capabilities behind each one.", "探索每個產業的機會、基礎設施，以及安塔里斯背後的能力。", cls="section-head--split")
        + '<div class="industry-grid industry-grid--overview">' + cards + '</div></div></section>'
        + cta_band(C.CTAS["industries"])
        + '</main>'
    )
    return page(
        slug="industries", current="industries",
        title_en="Industries — Antares", title_zh="產業應用 — Antares 安塔里斯",
        desc_en="Antares brings purpose-built AI and high-performance computing infrastructure to eight industries, from cloud services to healthcare and robotics.",
        desc_zh="安塔里斯為雲端服務、醫療保健、機器人等八大產業提供專為 AI 與高效能運算打造的基礎設施。",
        body=body,
    )


def industry_detail(ind: dict, idx: int) -> str:
    slug = ind["slug"]
    nxt = C.INDUSTRIES[(idx + 1) % len(C.INDUSTRIES)]
    related = "".join(
        f'<a class="related-link" href="/solutions/{k}/"><span class="related-link__num">{H.SOLUTIONS[k]["num"]}</span>'
        f'<span class="related-link__name">{sp(H.SOLUTIONS[k]["name_en"], H.SOLUTIONS[k]["name_zh"])}</span>'
        f'<span class="related-link__tag">{sp(H.SOLUTIONS[k]["tagline_en"], H.SOLUTIONS[k]["tagline_zh"])}</span>'
        f'{icon("arrow", "related-link__arrow")}</a>' for k in H.SOLUTION_ORDER
    )
    body = (
        '<main id="main">'
        '<section class="industry-hero" aria-labelledby="industry-title">'
        '<div class="industry-hero__media" aria-hidden="true">' + img("industries/" + slug, ind["alt_en"], ind["alt_zh"], sizes="100vw", eager=True) + '</div>'
        '<div class="industry-hero__shade" aria-hidden="true"></div>'
        '<div class="container industry-hero__inner">'
        + breadcrumb([("/", "Home", "首頁"), ("/industries/", "Industries", "產業應用"), (f"/industries/{slug}/", ind["name_en"], ind["name_zh"])])
        + '<div class="industry-hero__copy"><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp("Industry " + ind["num"] + " / " + f"{idx + 1:02d}", "產業 " + ind["num"] + "／" + f"{idx + 1:02d}") + '</p>'
        + '<h1 class="industry-hero__title" id="industry-title">' + sp(ind["name_en"], ind["name_zh"]) + '</h1>'
        + '<p class="industry-hero__tagline">' + sp(ind["tagline_en"], ind["tagline_zh"]) + '</p>'
        + '<a class="btn btn--primary" href="/contact/?interest=' + slug + '"><span>' + sp("Discuss this industry", "洽談此產業需求") + '</span>' + icon("arrow") + '</a></div>'
        + f'<div class="industry-hero__index" aria-hidden="true">{ind["num"]} <span>/ 08</span></div>'
        + '</div></section>'
        '<section class="section industry-value-section"><div class="container">'
        '<div class="editorial-block reveal"><div class="editorial-block__label"><p class="eyebrow">' + sp("01 — What we deliver", "01 — 我們交付什麼") + '</p>'
        '<h2 class="editorial-block__title">' + sp("Services & Value", "服務與核心價值") + '</h2></div>'
        '<div class="editorial-block__content"><p class="editorial-block__lead">' + sp(ind["services_en"], ind["services_zh"]) + '</p>'
        '<div class="editorial-note"><span class="editorial-note__mark">' + icon("spark") + '</span><p>' + sp(ind["tagline_en"], ind["tagline_zh"]) + '</p></div>'
        '</div></div>'
        '<div class="editorial-block editorial-block--why reveal" id="why-us"><div class="editorial-block__label"><p class="eyebrow">' + sp("02 — The Antares difference", "02 — 安塔里斯的差異") + '</p>'
        '<h2 class="editorial-block__title">' + sp("Why Us", "為何選擇我們") + '</h2></div>'
        '<div class="editorial-block__content"><p class="editorial-block__lead">' + sp(ind["why_en"], ind["why_zh"]) + '</p>'
        '<ol class="process-line" aria-label="Our infrastructure lifecycle / 基礎設施生命週期"><li><span>01</span>' + sp("Plan", "規劃") + '</li><li aria-hidden="true">' + icon("arrow") + '</li><li><span>02</span>' + sp("Build", "建置") + '</li><li aria-hidden="true">' + icon("arrow") + '</li><li><span>03</span>' + sp("Operate", "營運") + '</li></ol>'
        '</div></div></div></section>'
        '<section class="section related-section"><div class="container">'
        '<div class="related-head reveal"><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp("Built on Antares", "建立在安塔里斯的基礎之上") + '</p>'
        '<h2>' + sp("The infrastructure behind the ambition.", "雄心背後的基礎設施。") + '</h2></div>'
        '<div class="related-grid">' + related + '</div>'
        '<a class="next-industry reveal" href="/industries/' + nxt["slug"] + '/"><span class="next-industry__label">' + sp("Next industry", "下一個產業") + '</span>'
        '<span class="next-industry__name">' + sp(nxt["name_en"], nxt["name_zh"]) + '</span>' + icon("arrow_up_right") + '</a>'
        '</div></section>'
        + cta_band(C.CTAS["industries"]) + '</main>'
    )
    return page(
        slug="industry-" + slug, current="industries",
        title_en=ind["name_en"] + " — Antares", title_zh=ind["name_zh"] + " — Antares 安塔里斯",
        desc_en=ind["tagline_en"] + " " + ind["desc_en"],
        desc_zh=ind["tagline_zh"] + " " + ind["desc_zh"],
        body=body,
    )


# ---------------------------------------------------------------------------
# Company
# ---------------------------------------------------------------------------
def company_page() -> str:
    c = P.COMPANY
    meta = H.COMPANY_SECTIONS
    hero = c["hero"]
    # About Us
    blocks = "".join(
        f'<article class="about-block reveal"><span class="about-block__num">{i + 1:02d}</span>'
        f'<h3 class="about-block__title">{sp(b["title_en"], b["title_zh"])}</h3>'
        f'<p class="about-block__body">{sp(b["body_en"], b["body_zh"])}</p></article>' for i, b in enumerate(c["about"]["blocks"])
    )
    about = (
        '<section class="section company-about" id="' + meta["about"]["id"] + '"><div class="container">'
        '<div class="company-section-head reveal"><div><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp(meta["about"]["kicker_en"], meta["about"]["kicker_zh"]) + '</p>'
        '<h2 class="company-section-title">' + sp(c["about"]["heading_en"], c["about"]["heading_zh"]) + '</h2></div>'
        '<div class="company-section-head__aside"><p class="company-section-lead">' + sp(c["about"]["lead_en"], c["about"]["lead_zh"]) + '</p>'
        '<p class="company-note">' + sp(meta["about"]["body_note_en"], meta["about"]["body_note_zh"]) + '</p></div></div>'
        '<div class="about-grid">' + blocks + '</div></div></section>'
    )
    # Team
    expertise = "".join(
        f'<li class="expertise-row reveal"><span class="expertise-row__num">{i + 1:02d}</span>'
        f'<div><h3 class="expertise-row__title">{sp(x["title_en"], x["title_zh"])}</h3>'
        f'<p>{sp(x["body_en"], x["body_zh"])}</p></div></li>' for i, x in enumerate(c["team"]["expertise"])
    )
    values = "".join(
        f'<article class="value-card reveal"><span class="value-card__num">{i + 1:02d}</span>'
        f'<h3 class="value-card__title">{sp(x["title_en"], x["title_zh"])}</h3>'
        f'<p>{sp(x["body_en"], x["body_zh"])}</p></article>' for i, x in enumerate(c["team"]["values"])
    )
    team = (
        '<section class="section company-team" id="' + meta["team"]["id"] + '"><div class="container">'
        '<div class="company-section-head reveal"><div><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp(meta["team"]["kicker_en"], meta["team"]["kicker_zh"]) + '</p>'
        '<h2 class="company-section-title">' + sp(c["team"]["heading_en"], c["team"]["heading_zh"]) + '</h2></div>'
        '<div class="company-section-head__aside"><p class="company-section-lead">' + sp(c["team"]["overview_en"], c["team"]["overview_zh"]) + '</p>'
        '<p class="company-note">' + sp(meta["team"]["body_note_en"], meta["team"]["body_note_zh"]) + '</p></div></div>'
        '<div class="expertise-block reveal"><div class="subhead-row"><h3 class="subhead">' + sp("Expertise", "專業能力") + '</h3>'
        '<p class="subhead__intro">' + sp(c["team"]["expertise_intro_en"], c["team"]["expertise_intro_zh"]) + '</p></div>'
        '<ol class="expertise-list">' + expertise + '</ol></div>'
        '<div class="values-block"><div class="subhead-row reveal"><h3 class="subhead">' + sp(c["team"]["values_label_en"], c["team"]["values_label_zh"]) + '</h3>'
        '<p class="subhead__intro">' + sp("The principles we bring to every design decision and every conversation.", "我們帶入每一次設計決策與對話的原則。") + '</p></div>'
        '<div class="values-grid">' + values + '</div></div>'
        '</div></section>'
    )
    # Partnerships
    approach = "".join(
        f'<article class="approach-card reveal"><span class="approach-card__num">{i + 1:02d}</span>'
        f'<h3 class="approach-card__title">{sp(x["title_en"], x["title_zh"])}</h3>'
        f'<p>{sp(x["body_en"], x["body_zh"])}</p></article>' for i, x in enumerate(c["partnerships"]["approach"])
    )
    partner_logos = "".join(
        f'<div class="partner-tile"><img src="/assets/brand/partners/{key}.svg" width="400" height="120" alt="{name}" loading="lazy" decoding="async"></div>' for key, name in C.PARTNERS
    )
    partners = (
        '<section class="section company-partners" id="' + meta["partnerships"]["id"] + '"><div class="container">'
        '<div class="company-section-head reveal"><div><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp(meta["partnerships"]["kicker_en"], meta["partnerships"]["kicker_zh"]) + '</p>'
        '<h2 class="company-section-title">' + sp(c["partnerships"]["heading_en"], c["partnerships"]["heading_zh"]) + '</h2></div>'
        '<div class="company-section-head__aside"><p class="company-section-lead">' + sp(c["partnerships"]["intro_en"], c["partnerships"]["intro_zh"]) + '</p>'
        '<p class="company-note">' + sp(meta["partnerships"]["body_note_en"], meta["partnerships"]["body_note_zh"]) + '</p></div></div>'
        '<h3 class="subhead subhead--approach">' + sp(c["partnerships"]["approach_label_en"], c["partnerships"]["approach_label_zh"]) + '</h3>'
        '<div class="approach-grid">' + approach + '</div>'
        '<div class="partner-wall reveal"><div class="partner-wall__head"><p class="eyebrow">' + sp("Technology ecosystem", "技術生態夥伴") + '</p>'
        '<p>' + sp("Collaborating with leaders across compute to deliver infrastructure that performs.", "與運算領域的領導者協作，交付卓越效能的基礎設施。") + '</p></div>'
        '<div class="partner-tiles">' + partner_logos + '</div></div>'
        '</div></section>'
    )
    body = (
        '<main id="main">'
        '<section class="company-hero" aria-labelledby="company-title">'
        '<div class="company-hero__glow" aria-hidden="true"></div>'
        '<div class="container">'
        + breadcrumb([("/", "Home", "首頁"), ("/about/", "Company", "關於公司")])
        + '<div class="company-hero__grid"><div class="company-hero__copy"><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp(hero["eyebrow_en"], hero["eyebrow_zh"]) + '</p>'
        + '<h1 class="company-hero__title" id="company-title">' + sp(hero["title_en"], hero["title_zh"]) + '</h1>'
        + '<p class="company-hero__lead">' + sp(hero["lead_en"], hero["lead_zh"]) + '</p>'
        + '<a class="btn btn--primary" href="#about-us"><span>' + sp(H.ABOUT_HERO["jump_en"], H.ABOUT_HERO["jump_zh"]) + '</span>' + icon("arrow_down") + '</a></div>'
        + '<div class="company-hero__aside"><div class="company-index" aria-hidden="true"><span>01</span><span>02</span><span>03</span></div>'
        '<nav class="company-jump" aria-label="Company sections / 公司章節">'
        '<a href="#about-us"><span class="company-jump__num">01</span><span>' + sp("About Us", "關於我們") + '</span>' + icon("arrow") + '</a>'
        '<a href="#our-team"><span class="company-jump__num">02</span><span>' + sp("Our Team", "我們的團隊") + '</span>' + icon("arrow") + '</a>'
        '<a href="#partnerships"><span class="company-jump__num">03</span><span>' + sp("Partnerships", "合作夥伴") + '</span>' + icon("arrow") + '</a>'
        '</nav></div></div></div></section>'
        + about + team + partners
        + cta_band(C.CTAS["company"]) + '</main>'
    )
    return page(
        slug="about", current="about",
        title_en="About Antares — Built on engineering, guided by the long term", title_zh="關於安塔里斯 — 以工程為本，以長期為念",
        desc_en="Meet Antares: the people, purpose and partnerships behind cloud infrastructure for AI and high-performance computing.",
        desc_zh="認識安塔里斯：打造 AI 與高效能運算雲端基礎設施的團隊、使命與夥伴。",
        body=body,
    )


def redirect_page(target: str, title: str) -> str:
    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url={attr(target)}"><title>{html.escape(title)}</title><script>location.replace("{target}");</script></head><body><p><a href="{attr(target)}">Continue to Antares</a></p></body></html>'''


# ---------------------------------------------------------------------------
# Contact
# ---------------------------------------------------------------------------
def contact_page() -> str:
    t = H.CONTACT
    def option(value: str, en: str, zh: str) -> str:
        return f'<option value="{attr(value)}" data-en="{attr(en)}" data-zh="{attr(zh)}">{html.escape(en)}</option>'

    interest_opts = "".join(option(key, v["en"], v["zh"]) for key, v in C.INTERESTS.items())
    gpu_opts = "".join(option(val, en, zh) for val, en, zh in C.GPU_OPTIONS[1:])
    pr = "privacy-policy/"
    faqs = "".join(
        f'<details class="faq-item reveal"{" open" if i == 0 else ""}><summary><span class="faq-item__q">{sp(f["q_en"], f["q_zh"])}</span><span class="faq-item__icon" aria-hidden="true"></span></summary>'
        f'<div class="faq-item__a"><p>{sp(f["a_en"], f["a_zh"])}</p></div></details>' for i, f in enumerate(C.FAQS)
    )
    body = (
        '<main id="main">'
        '<section class="contact-hero">'
        '<div class="contact-hero__glow" aria-hidden="true"></div><div class="contact-hero__grid" aria-hidden="true"></div>'
        '<div class="container">'
        + breadcrumb([("/", "Home", "首頁"), ("/contact/", "Contact", "聯絡我們")])
        + '<div class="contact-hero__copy"><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp(t["eyebrow_en"], t["eyebrow_zh"]) + '</p>'
        + '<h1 class="contact-hero__title">' + sp(t["title_en"], t["title_zh"]) + '</h1>'
        + '<p class="contact-hero__lead">' + sp(t["lead_en"], t["lead_zh"]) + '</p></div>'
        + '</div></section>'
        '<section class="section contact-form-section" id="contact-form"><div class="container"><div class="contact-layout">'
        '<aside class="contact-aside reveal"><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp("Start a conversation", "開始對話") + '</p>'
        '<h2 class="contact-aside__title">' + sp(t["form_title_en"], t["form_title_zh"]) + '</h2>'
        '<p class="contact-aside__sub">' + sp(t["form_sub_en"], t["form_sub_zh"]) + '</p>'
        '<div class="contact-aside__line" aria-hidden="true"></div>'
        '<ul class="contact-promises"><li>' + icon("check") + '<span>' + sp("We review every inquiry with our infrastructure team.", "每一則需求都由基礎設施團隊審閱。") + '</span></li>'
        '<li>' + icon("check") + '<span>' + sp("We reply by email to discuss the right next step.", "我們會以電子郵件回覆，討論合適的下一步。") + '</span></li>'
        '<li>' + icon("check") + '<span>' + sp("Your details are handled in line with our Privacy Policy.", "您的資料將依隱私權政策處理。") + '</span></li></ul>'
        '<div class="contact-aside__direct"><span class="contact-aside__direct-label">' + sp("Prefer email?", "偏好電子郵件？") + '</span><a href="mailto:' + EMAIL + '">' + EMAIL + '</a></div>'
        '</aside>'
        '<div class="contact-form-wrap reveal">'
        '<form class="contact-form" id="contact-form-el" action="/api/contact" method="post" novalidate>'
        '<div class="form-body" data-form-body>'
        '<div class="form-topline"><span>' + sp("All fields marked * are required", "標示 * 者為必填欄位") + '</span><span class="form-topline__step">01 / 01</span></div>'
        '<div class="field-row"><div class="field"><label for="firstName">' + sp(t["first_en"], t["first_zh"]) + ' <span class="req" aria-hidden="true">*</span></label>'
        '<input id="firstName" name="firstName" type="text" autocomplete="given-name" required maxlength="80" aria-describedby="err-firstName" data-msg-required-en="Please enter your first name." data-msg-required-zh="請輸入您的名字。"><p class="field-error" id="err-firstName" role="alert"></p></div>'
        '<div class="field"><label for="lastName">' + sp(t["last_en"], t["last_zh"]) + ' <span class="req" aria-hidden="true">*</span></label>'
        '<input id="lastName" name="lastName" type="text" autocomplete="family-name" required maxlength="80" aria-describedby="err-lastName" data-msg-required-en="Please enter your last name." data-msg-required-zh="請輸入您的姓氏。"><p class="field-error" id="err-lastName" role="alert"></p></div></div>'
        '<div class="field-row"><div class="field"><label for="company">' + sp(t["company_en"], t["company_zh"]) + ' <span class="req" aria-hidden="true">*</span></label>'
        '<input id="company" name="company" type="text" autocomplete="organization" required maxlength="140" aria-describedby="err-company" data-msg-required-en="Please enter your company name." data-msg-required-zh="請輸入您的公司名稱。"><p class="field-error" id="err-company" role="alert"></p></div>'
        '<div class="field"><label for="email">' + sp(t["email_en"], t["email_zh"]) + ' <span class="req" aria-hidden="true">*</span></label>'
        '<input id="email" name="email" type="email" autocomplete="email" required maxlength="180" aria-describedby="err-email" data-msg-required-en="Please enter your business email." data-msg-required-zh="請輸入您的商務電子郵件。" data-msg-email-en="Please enter a valid email address." data-msg-email-zh="請輸入有效的電子郵件地址。"><p class="field-error" id="err-email" role="alert"></p></div></div>'
        '<div class="field"><label for="interest">' + sp(t["interest_en"], t["interest_zh"]) + ' <span class="req" aria-hidden="true">*</span></label>'
        '<div class="select-wrap"><select id="interest" name="interest" required aria-describedby="err-interest" data-msg-required-en="Please select a solution or industry." data-msg-required-zh="請選擇解決方案或產業應用。">'
        + option("", t["interest_placeholder_en"], t["interest_placeholder_zh"]) + interest_opts + '</select>' + icon("chevron", "select-chevron") + '</div><p class="field-error" id="err-interest" role="alert"></p></div>'
        '<div class="field"><label for="gpu">' + sp(t["gpu_en"], t["gpu_zh"]) + ' <span class="optional">' + sp(t["message_optional_en"], t["message_optional_zh"]) + '</span></label>'
        '<div class="select-wrap"><select id="gpu" name="gpu">' + option("", "Select a platform (optional)", "選擇平台（選填）") + gpu_opts + '</select>' + icon("chevron", "select-chevron") + '</div></div>'
        '<div class="field"><label for="message">' + sp(t["message_en"], t["message_zh"]) + ' <span class="optional">' + sp(t["message_optional_en"], t["message_optional_zh"]) + '</span></label>'
        '<textarea id="message" name="message" rows="4" maxlength="2000" placeholder="' + attr(t["message_placeholder_en"]) + '" data-placeholder-en="' + attr(t["message_placeholder_en"]) + '" data-placeholder-zh="' + attr(t["message_placeholder_zh"]) + '" aria-describedby="err-message"></textarea><p class="field-error" id="err-message" role="alert"></p></div>'
        '<div class="honeypot" aria-hidden="true"><label for="website">Leave this field empty</label><input id="website" name="website" type="text" tabindex="-1" autocomplete="off"></div>'
        '<div class="field field--consent"><label class="checkbox"><input id="consent" name="consent" type="checkbox" value="yes" required aria-describedby="err-consent" data-msg-required-en="Please confirm that we may use your information to respond." data-msg-required-zh="請確認我們可以使用您的資訊回覆此需求。"><span><span class="checkbox__box" aria-hidden="true">' + icon("check") + '</span><span class="checkbox__text">' + sp(t["consent_en"], t["consent_zh"]) + '</span></span></label>'
        '<p class="field-error" id="err-consent" role="alert"></p>'
        '<p class="consent-note">' + sp(t["privacy_note_en"], t["privacy_note_zh"]) + ' <a href="/privacy-policy/">' + sp(t["consent_link_en"], t["consent_link_zh"]) + '</a></p></div>'
        '<div class="form-actions"><button class="btn btn--primary form-submit" type="submit"><span class="form-submit__label">' + sp(t["submit_en"], t["submit_zh"]) + '</span>' + icon("arrow") + '</button>'
        '<p class="form-error-summary" data-form-summary role="alert" hidden></p></div>'
        '</div>'
        '<div class="form-success" data-form-success hidden tabindex="-1" role="status" aria-live="polite"><span class="form-success__icon">' + icon("check") + '</span>'
        '<div data-success-panel="sent"><h3>' + sp(t["success_title_en"], t["success_title_zh"]) + '</h3>'
        '<p>' + sp(t["success_body_en"], t["success_body_zh"]) + '</p></div>'
        '<div data-success-panel="mailto" hidden><h3>' + sp("Your email is ready to send.", "您的郵件已準備好送出。") + '</h3>'
        '<p>' + sp("Your email app should open with your inquiry filled in. Send it to hello@antares.cloud to reach our team.", "您的郵件應用程式應已開啟並填入需求內容。請寄至 hello@antares.cloud，即可送達我們的團隊。") + '</p>'
        '<p class="form-success__mail"><a class="text-link" data-mailto-link href="mailto:' + EMAIL + '"><span>' + sp("Reopen the email", "再次開啟郵件") + '</span>' + icon("mail") + '</a></p></div>'
        '<button class="text-link" type="button" data-reset-form><span>' + sp(t["success_again_en"], t["success_again_zh"]) + '</span>' + icon("arrow") + '</button></div>'
        '</form></div>'
        '</div></div></section>'
        '<section class="section faq-section"><div class="container"><div class="faq-layout">'
        '<div class="faq-intro reveal"><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp(t["faq_eyebrow_en"], t["faq_eyebrow_zh"]) + '</p>'
        '<h2>' + sp(t["faq_title_en"], t["faq_title_zh"]) + '</h2><p>' + sp(t["faq_lead_en"], t["faq_lead_zh"]) + '</p>'
        '<div class="faq-intro__mail">' + icon("mail") + '<a href="mailto:' + EMAIL + '">' + EMAIL + '</a></div></div>'
        '<div class="faq-list">' + faqs + '</div></div></div></section>'
        '<section class="section contact-bottom"><div class="container"><div class="contact-bottom__panel reveal">'
        '<div class="contact-bottom__lead"><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp("Talk to a person", "與真人對話") + '</p>'
        '<h2>' + sp(t["bottom_title_en"], t["bottom_title_zh"]) + '</h2><p>' + sp(t["bottom_body_en"], t["bottom_body_zh"]) + '</p>'
        '<a class="btn btn--primary" href="mailto:' + EMAIL + '"><span>' + sp(t["direct_cta_en"], t["direct_cta_zh"]) + '</span>' + icon("mail") + '</a></div>'
        '<dl class="contact-details"><div><dt>' + sp(t["email_label_en"], t["email_label_zh"]) + '</dt><dd><a href="mailto:' + EMAIL + '">' + EMAIL + '</a></dd></div>'
        '<div><dt>' + sp(t["privacy_email_en"], t["privacy_email_zh"]) + '</dt><dd><a href="mailto:' + PRIVACY_EMAIL + '">' + PRIVACY_EMAIL + '</a></dd></div>'
        '<div><dt>' + sp(t["address_en"], t["address_zh"]) + '</dt><dd>' + sp(t["address_val_en"], t["address_val_zh"]) + '</dd></div>'
        '<div><dt>' + sp("Where we work", "服務範圍") + '</dt><dd>' + sp(t["region_en"], t["region_zh"]) + '</dd></div></dl>'
        '</div></div></section>'
        '</main>'
    )
    return page(
        slug="contact", current="contact",
        title_en="Contact — Let's talk about your next workload | Antares", title_zh="聯絡我們 — 談談您的下一個工作負載 | Antares 安塔里斯",
        desc_en="Tell Antares about your AI, HPC, or data center requirements. Reach our team by form or at hello@antares.cloud.",
        desc_zh="告訴安塔里斯您的 AI、HPC 或資料中心需求。透過表單或 hello@antares.cloud 與我們聯繫。",
        body=body,
    )


# ---------------------------------------------------------------------------
# Privacy and 404
# ---------------------------------------------------------------------------
def privacy_page() -> str:
    t = H.PRIVACY_PAGE
    labels = {1: "01", 2: "02", 3: "03", 4: "04", 5: "05", 6: "06", 7: "07", 8: "08", 9: "09", 10: "10", 11: "11", 12: "12", 13: "13"}
    def policy(lang: str) -> str:
        toc = "".join(f'<li><a href="#policy-{lang}-{i+1}"><span>{labels[i+1]}</span>{html.escape(p["title_" + lang])}</a></li>' for i, p in enumerate(P.PRIVACY))
        sections = "".join(f'<section class="policy-section" id="policy-{lang}-{i+1}"><span class="policy-section__num">{labels[i+1]}</span><h2>{html.escape(p["title_" + lang])}</h2>{p["html_" + lang]}</section>' for i, p in enumerate(P.PRIVACY))
        return f'<div class="policy-lang" data-lang="{lang}"><aside class="policy-toc"><div class="policy-toc__inner"><p class="eyebrow">{html.escape(t["toc_" + lang])}</p><ol>{toc}</ol></div></aside><div class="policy-body">{sections}</div><div class="policy-help"><div><h2>{html.escape(t["questions_" + lang])}</h2><a href="mailto:{PRIVACY_EMAIL}">{PRIVACY_EMAIL}</a></div>{icon("mail")}</div></div>'
    body = (
        '<main id="main">'
        '<section class="legal-hero"><div class="container">'
        + breadcrumb([("/", "Home", "首頁"), ("/privacy-policy/", "Privacy Policy", "隱私權政策")])
        + '<div class="legal-hero__row"><div><p class="eyebrow"><i class="eyebrow__mark"></i>' + sp(t["eyebrow_en"], t["eyebrow_zh"]) + '</p>'
        + '<h1 class="legal-hero__title">' + sp(t["title_en"], t["title_zh"]) + '</h1>'
        + '<p class="legal-hero__lead">' + sp(t["lead_en"], t["lead_zh"]) + '</p></div>'
        + '<div class="legal-meta"><span class="legal-meta__label">' + sp(t["updated_en"], t["updated_zh"]) + '</span><time datetime="2026-12-18">' + sp(P.PRIVACY_UPDATED_EN, P.PRIVACY_UPDATED_ZH) + '</time></div></div>'
        '</div></section>'
        '<div class="container policy-wrap">' + policy("en") + policy("zh") + '</div></main>'
    )
    return page(
        slug="privacy", current="",
        title_en="Privacy Policy — Antares", title_zh="隱私權政策 — Antares 安塔里斯",
        desc_en="Understand how Antares collects, uses, shares, protects, and retains personal information.",
        desc_zh="了解安塔里斯如何蒐集、使用、分享、保護與保留個人資訊。",
        body=body,
    )


def not_found_page() -> str:
    body = (
        '<main id="main"><section class="not-found"><div class="not-found__glow" aria-hidden="true"></div><div class="container not-found__inner">'
        '<p class="not-found__code" aria-hidden="true">404</p><p class="eyebrow">' + sp("Signal lost", "訊號遺失") + '</p>'
        '<h1>' + sp("This path doesn't compute.", "這條路徑無法運算。") + '</h1>'
        '<p>' + sp("The page may have moved, or the address may be incomplete. Let's get you back to solid ground.", "頁面可能已移動，或網址不完整。讓我們帶您回到穩定的地方。") + '</p>'
        '<div class="not-found__actions"><a class="btn btn--primary" href="/"><span>' + sp("Back to home", "回到首頁") + '</span>' + icon("arrow") + '</a>'
        '<a class="text-link" href="/contact/"><span>' + sp("Contact our team", "聯絡我們的團隊") + '</span>' + icon("arrow_up_right") + '</a></div>'
        '</div></section></main>'
    )
    return page(
        slug="not-found", current="",
        title_en="Page not found — Antares", title_zh="找不到頁面 — Antares 安塔里斯",
        desc_en="The page you requested could not be found.", desc_zh="找不到您所請求的頁面。",
        body=body,
    )


def write(rel: str, text: str) -> None:
    target = SITE / rel
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(text, encoding="utf-8", newline="\n")


_ATTR_URL_RE = re.compile(r'\b(href|src|action)=(["\'])(/(?!/)[^"\']*)\2')
_SRCSET_RE = re.compile(r'\b(srcset)=(["\'])([^"\']*)\2')
_META_REFRESH_RE = re.compile(r'(content="0;url=)/(?!/)([^"\']*)"')
_SCRIPT_REDIRECT_RE = re.compile(r'(location\.replace\(")/(?!/)([^"\']*)"\)')


def _relative_root(depth: int) -> str:
    """Prefix that reaches the deployed site root from a page at `depth`."""
    return "../" * depth


def _relativize_url(value: str, prefix: str) -> str:
    """Turn a generator-authored root URL into one that survives a subpath deploy."""
    if not value.startswith("/") or value.startswith("//"):
        return value
    return (prefix or "./") if value == "/" else prefix + value[1:]


def relativize_html(text: str, depth: int) -> str:
    """Make internal URLs relative so a project GitHub Pages URL works everywhere.

    The site is generated with root URLs for readability. Rewriting here keeps
    that authoring style while making every page portable to a sub-path such as
    https://<user>.github.io/<repo>/ without a build-time domain constant.
    """
    prefix = _relative_root(depth)

    def fix_attr(match: re.Match) -> str:
        return f'{match.group(1)}={match.group(2)}{_relativize_url(match.group(3), prefix)}{match.group(2)}'

    def fix_srcset(match: re.Match) -> str:
        candidates = []
        for part in match.group(3).split(","):
            bits = part.strip().split(None, 1)
            if not bits:
                continue
            bits[0] = _relativize_url(bits[0], prefix)
            candidates.append(" ".join(bits))
        return f'{match.group(1)}={match.group(2)}{", ".join(candidates)}{match.group(2)}'

    text = _ATTR_URL_RE.sub(fix_attr, text)
    text = _SRCSET_RE.sub(fix_srcset, text)
    text = _META_REFRESH_RE.sub(
        lambda m: m.group(1) + _relativize_url("/" + m.group(2), prefix) + '"', text
    )
    text = _SCRIPT_REDIRECT_RE.sub(
        lambda m: m.group(1) + _relativize_url("/" + m.group(2), prefix) + '")', text
    )
    return text


def relativize_site() -> None:
    for file in sorted(SITE.rglob("*.html")):
        rel = file.relative_to(SITE).as_posix()
        depth = rel.count("/")
        file.write_text(relativize_html(file.read_text(encoding="utf-8"), depth), encoding="utf-8", newline="\n")


def main() -> None:
    write("index.html", build_home())
    write("solutions/index.html", solutions_overview())
    for key in H.SOLUTION_ORDER:
        write(f"solutions/{key}/index.html", solution_detail(key))
    write("industries/index.html", industries_overview())
    for i, ind in enumerate(C.INDUSTRIES):
        write(f"industries/{ind['slug']}/index.html", industry_detail(ind, i))
    write("about/index.html", company_page())
    write("about/team/index.html", redirect_page("/about/#our-team", "Our Team — Antares"))
    write("about/partners/index.html", redirect_page("/about/#partnerships", "Partnerships — Antares"))
    write("contact/index.html", contact_page())
    write("privacy-policy/index.html", privacy_page())
    write("404.html", not_found_page())
    write("robots.txt", "User-agent: *\nAllow: /\n")
    write(".nojekyll", "")
    relativize_site()


if __name__ == "__main__":
    main()
