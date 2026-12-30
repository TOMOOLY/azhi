#!/usr/bin/env python3
"""Builds all static HTML pages in preview/ from the single source of truth preview/data/studio.json."""
import glob
import html
import json
import os
import re

PREVIEW = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(PREVIEW, 'data', 'studio.json')

LOGO_SVG = '''<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" stroke="currentColor" stroke-width="1.8"/>
          <path d="M6.5 8h11l-11 8h11" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="round"/>
        </svg>'''


def esc(s):
    return html.escape('' if s is None else str(s), quote=True)


def rel(root, p):
    if not p:
        return ''
    if p.startswith(('http://', 'https://', 'data:', '/')):
        return p
    if root == './':
        return p
    return root + p


def head_html(data, root, title, desc, og_img=None, is_home=False, noindex=True):
    ver = data.get('version', '20261226-v7')
    st = data['studio']
    og = og_img or st.get('ogImage', 'assets/img/covers/l-dao-cheng.jpg')
    pre_script = (
        'var d=document.documentElement;d.classList.add("js");'
        'try{if(sessionStorage.getItem("zw_nav")){d.classList.add("pt-in");sessionStorage.removeItem("zw_nav");}'
        + ('else{d.classList.add("first");}' if is_home else '')
        + '}catch(e){}'
    )
    robots = '\n  <meta name="robots" content="noindex" />' if noindex else ''
    return f'''<!doctype html>
<html lang="zh-CN" data-root="{esc(root)}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />{robots}
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(desc)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="{esc(st['fullName'])}" />
  <meta property="og:title" content="{esc(title)}" />
  <meta property="og:description" content="{esc(desc)}" />
  <meta property="og:image" content="https://tomooly.github.io/azhi/preview/{esc(og)}" />
  <meta name="theme-color" content="#000000" />
  <link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="{root}assets/apple-touch-icon.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600&family=Noto+Sans+SC:wght@400;500;700&family=Roboto+Serif:ital,opsz,wght@0,8..144,400;1,8..144,400&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="{root}assets/site.css?v={esc(ver)}" />
  <script>{pre_script}</script>
</head>'''


def chrome_top(data, root, active, is_home=False):
    st = data['studio']
    ct = data['contact']
    works_cnt = len(data['works'])

    def cur(k):
        return ' aria-current="page"' if active == k else ''

    pre_html = f'''
  <div class="pl" aria-hidden="true">
    <div class="pl-word"><span>Z</span><span>A</span><span>O</span><span>W</span><span>U</span></div>
    <div class="pl-meta">
      <span>SHANGHAI · BRAND DESIGN STUDIO · {esc(st['cn'])}®</span>
      <span class="pl-num">000%</span>
    </div>
    <div class="pl-bar"></div>
  </div>''' if is_home else ''

    return f'''<body>
  <a class="skip" href="#main">跳到主要内容</a>{pre_html}
  <div class="pt" aria-hidden="true"><span>{esc(st['en'])}</span></div>
  <div class="cur" aria-hidden="true"><div class="cur-c"></div><div class="cur-l">VIEW</div><div class="cur-i"></div></div>

  <header class="hd">
    <div class="wrap hd-in">
      <a class="hd-logo" href="{root}index.html" data-pt="{esc(st['en'])}">
        {LOGO_SVG}
        <span class="hd-logo-en">{esc(st['en'])}</span>
        <span class="hd-logo-cn">{esc(st['cn'])}</span>
      </a>
      <nav class="hd-nav" aria-label="主导航">
        <a href="{root}works/index.html"{cur('works')} data-pt="WORK">WORK</a>
        <a href="{root}services/index.html"{cur('services')} data-pt="SERVICES">SERVICES</a>
        <a href="{root}about/index.html"{cur('about')} data-pt="ABOUT">ABOUT</a>
        <a href="{root}faq/index.html"{cur('faq')} data-pt="FAQ">FAQ</a>
      </nav>
      <button type="button" class="hd-burger" data-nav-toggle aria-expanded="false" aria-label="打开菜单">
        <span></span><span></span>
      </button>
    </div>
  </header>

  <div class="menu" aria-hidden="true">
    <div class="wrap menu-top">
      <a class="hd-logo" href="{root}index.html" data-pt="{esc(st['en'])}">
        {LOGO_SVG}
        <span class="hd-logo-en">{esc(st['en'])}</span>
        <span class="hd-logo-cn" style="color:rgba(255,255,255,.78)">{esc(st['cn'])}</span>
      </a>
      <button type="button" class="menu-close" data-nav-close aria-label="关闭菜单">×</button>
    </div>
    <nav class="wrap menu-links" aria-label="移动导航">
      <a href="{root}index.html" data-pt="HOME"><span>HOME <small>01</small></span></a>
      <a href="{root}works/index.html" data-pt="WORK"><span>WORK <small>{works_cnt:02d}</small></span></a>
      <a href="{root}services/index.html" data-pt="SERVICES"><span>SERVICES <small>03</small></span></a>
      <a href="{root}about/index.html" data-pt="ABOUT"><span>ABOUT <small>04</small></span></a>
      <a href="{root}faq/index.html" data-pt="FAQ"><span>FAQ <small>05</small></span></a>
      <a href="#contact"><span>CONTACT <small>06</small></span></a>
    </nav>
    <div class="wrap menu-foot">
      <div>
        <p>Contact us</p>
        <p><a href="tel:+86{esc(ct['phoneRaw'])}">{esc(ct['phoneDisplay'])}</a></p>
      </div>
      <div>
        <p>Get in touch</p>
        <p><a href="mailto:{esc(ct['email'])}">{esc(ct['email'])}</a></p>
      </div>
    </div>
  </div>'''


def footer_html(data, root):
    ver = data.get('version', '20261226-v7')
    st = data['studio']
    ct = data['contact']
    works_cnt = len(data['works'])
    return f'''  <footer class="ft" id="contact">
    <div class="wrap">
      <div class="sec-rule" data-rv></div>
      <div class="ft-grid">
        <div class="ft-left">
          <div>
            <h2 class="ft-t" data-rv>Contact</h2>
            <p class="ft-lead" data-rv>{esc(ct['lead'])}</p>
            <div class="ft-sublinks" data-rv>
              <a class="ul" href="{root}faq/index.html" data-pt="FAQ">合作与交付 FAQ →</a>
              <a class="ul" href="{root}services/index.html" data-pt="SERVICES">全案服务与流程 →</a>
            </div>
          </div>
        </div>
        <div class="ft-cols" data-rv>
          <div>
            <div class="ft-k">Find us</div>
            <div class="ft-v">
              {esc(ct['location'])}<br />
              {esc(ct['hours'])}
            </div>
          </div>
          <div>
            <div class="ft-k">Directory</div>
            <div class="ft-v">
              <a class="ul" href="{root}works/index.html" data-pt="WORK">Work Archive ({works_cnt})</a>
              <a class="ul" href="{root}services/index.html" data-pt="SERVICES">Capabilities &amp; Services</a>
              <a class="ul" href="{root}about/index.html" data-pt="ABOUT">About Studio</a>
              <a class="ul" href="{root}faq/index.html" data-pt="FAQ">FAQ</a>
            </div>
          </div>
          <div>
            <div class="ft-k">Contact us</div>
            <div class="ft-v">
              <button type="button" class="copy" data-copy="{esc(ct['phoneRaw'])}"><span>{esc(ct['phoneDisplay'])}</span><small>COPY</small></button>
              <button type="button" class="copy" data-copy="{esc(ct['wechat'])}" style="margin-top:6px;"><span>微信 {esc(ct['wechat'])}</span><small>COPY</small></button>
            </div>
          </div>
          <div>
            <div class="ft-k">Get in touch</div>
            <div class="ft-v">
              <a class="ul" href="mailto:{esc(ct['email'])}">{esc(ct['email'])}</a>
              <button type="button" class="copy" data-copy="{esc(ct['email'])}" style="margin-top:6px;"><span>复制邮箱</span><small>COPY</small></button>
            </div>
          </div>
          <div class="ft-bottom">
            <span>{esc(st['footerCopyright'])}</span>
            <span>{esc(st['footerLocation'])} <a class="ft-cv" href="{root}../job.html">Resume</a></span>
          </div>
        </div>
      </div>
    </div>
  </footer>
  <script src="{root}assets/localdb.js?v={esc(ver)}" defer></script>
  <script src="{root}assets/builder.js?v={esc(ver)}" defer></script>
  <script src="{root}assets/site.js?v={esc(ver)}" defer></script>
</body>
</html>'''


def work_card_html(w, root, portrait=False):
    cls = 'pc pc--p' if portrait else 'pc'
    img_path = rel(root, w['portraitCover'] if portrait and w.get('portraitCover') else w['cover'])
    cats = ' '.join(w.get('cats', []))
    return f'''          <a class="{cls}" href="{root}works/{esc(w['slug'])}/index.html" data-pt="{esc(w['name'])}" data-cat="{esc(cats)}" data-cursor="VIEW" data-rv>
            <div class="pc-media"><img src="{esc(img_path)}" alt="{esc(w['name'])}" loading="eager" decoding="async" /></div>
            <div class="pc-cap">
              <h3 class="pc-name">{esc(w['name'])}</h3>
              <p class="pc-desc">{esc(w['desc'])}</p>
            </div>
          </a>'''


def logos_marquee_html(data, root):
    def row_items(items):
        imgs = ''.join(
            f'<div class="lm-item"><img src="{esc(rel(root, item["src"]))}" alt="{esc(item["name"])}" loading="eager" decoding="async" /></div>'
            for item in items
        )
        return imgs + imgs
    return f'''      <div class="lm" data-rv="fade">
        <div class="lm-row">{row_items(data['marqueeRow1'])}</div>
        <div class="lm-row lm-row--r">{row_items(data['marqueeRow2'])}</div>
      </div>'''


def is_video_slide(s):
    if s.get('type') == 'video':
        return True
    src = str(s.get('src', '')).lower().split('?', 1)[0]
    return src.startswith('data:video/') or src.endswith(('.mp4', '.webm', '.mov', '.m4v', '.ogg'))


def build_home_html(data):
    wmap = {w['slug']: w for w in data['works']}
    slides = data['heroSlides']
    hm = data['home']
    fb_list = []
    for i, s in enumerate(slides):
        on_cls = ' is-on' if i == 0 else ''
        dur_attr = f' data-duration="{esc(s["duration"])}"' if s.get('duration') else ''
        href = f'works/{esc(s["slug"])}/index.html'
        src_url = rel('./', s['src'])
        if is_video_slide(s):
            poster_attr = f' poster="{esc(rel("./", s["poster"]))}"' if s.get('poster') else ''
            auto_attr = ' autoplay' if i == 0 else ''
            fb_list.append(
                f'        <video class="reel-slide{on_cls}" src="{esc(src_url)}"{poster_attr} muted playsinline loop preload="metadata"{auto_attr} '
                f'data-type="video" data-title="{esc(s["title"])}" data-sub="{esc(s["sub"])}" data-href="{href}"{dur_attr}></video>'
            )
        else:
            fb_list.append(
                f'        <img class="reel-slide{on_cls}" src="{esc(src_url)}" alt="{esc(s["title"])}" '
                f'data-type="image" data-title="{esc(s["title"])}" data-sub="{esc(s["sub"])}" data-href="{href}"{dur_attr} />'
            )
    fb_imgs = '\n'.join(fb_list)
    first_slide = slides[0] if slides else {'slug': 'dao-cheng', 'title': '', 'sub': ''}
    selected_cards = '\n'.join(
        work_card_html(wmap[slug], './')
        for slug in hm['selectedSlugs'] if slug in wmap
    )
    return f'''{head_html(data, './', hm['title'], hm['desc'], is_home=True)}
{chrome_top(data, './', 'home', is_home=True)}
  <main id="main">
    <section class="reel" data-reel aria-label="代表品牌视觉展播">
      <canvas class="reel-gl" aria-hidden="true"></canvas>
      <div class="reel-fb">
{fb_imgs}
      </div>
      <div class="reel-shade" aria-hidden="true"></div>
      <div class="wrap reel-ui">
        <div class="reel-left">
          <span class="reel-meta" data-reel-num>01 / {len(slides):02d}</span>
          <a class="reel-title" href="works/{esc(first_slide['slug'])}/index.html" data-reel-title data-pt="{esc(first_slide['title'])}">{esc(first_slide['title'])}</a>
          <span class="reel-sub" data-reel-sub>{esc(first_slide['sub'])}</span>
        </div>
        <div class="reel-right">
          <div class="reel-bars" role="group" aria-label="切换代表案例"></div>
          <button type="button" class="reel-toggle" data-reel-toggle aria-label="暂停或继续展播"></button>
        </div>
      </div>
    </section>

    <section class="intro">
      <div class="wrap">
        <h1 class="intro-t" data-scrub>{esc(hm['introStatement'])}</h1>
      </div>
    </section>

    <section class="sec" id="work">
      <div class="wrap">
        <div class="sec-rule" data-rv></div>
        <div class="sec-hd sec-hd--solo">
          <h2 class="sec-t" data-rv>Selected Work</h2>
        </div>
        <div class="grid2">
{selected_cards}
        </div>
        <div class="pill-row" data-rv>
          <a class="pill" href="works/index.html" data-pt="WORK ({len(data['works'])})" data-mag><span>View More</span></a>
        </div>
      </div>
    </section>

    <section class="sec" id="clients">
      <div class="wrap">
        <div class="sec-rule" data-rv></div>
        <div class="sec-hd">
          <h2 class="sec-t" data-rv>{esc(hm['clientsTitle'])}</h2>
          <p class="sec-aside" data-rv>{esc(hm['clientsCopy'])}</p>
        </div>
      </div>
{logos_marquee_html(data, './')}
      <div class="wrap">
        <div class="pill-row" data-rv>
          <a class="pill" href="about/index.html" data-pt="ABOUT" data-mag><span>View More</span></a>
        </div>
      </div>
    </section>
  </main>
{footer_html(data, './')}'''


def build_works_index_html(data):
    wp = data['worksPage']
    works = data['works']
    wmap = {w['slug']: w for w in works}
    ordered = [wmap[s] for s in data.get('bentoOrder', []) if s in wmap]
    seen = {w['slug'] for w in ordered}
    for w in works:
        if w['slug'] not in seen:
            ordered.append(w)

    bento_html = []
    idx = 0
    g_i = 0
    while idx < len(ordered):
        chunk = ordered[idx:idx + 3]
        idx += 3
        is_flip = (g_i % 2 == 1)
        g_cls = 'bento-g bento-g--flip' if is_flip else 'bento-g'
        if len(chunk) < 3:
            g_cls = 'bento-g'
            cards = '\n'.join(work_card_html(w, '../', portrait=False) for w in chunk)
        else:
            cards = '\n'.join(work_card_html(w, '../', portrait=(i == 0)) for i, w in enumerate(chunk))
        bento_html.append(f'          <div class="{g_cls}">\n{cards}\n          </div>')
        g_i += 1

    hs_items = '\n'.join(
        f'          <button type="button" class="hs-item" data-deck="fonts" data-start="{i}" data-cursor="ZOOM">\n'
        f'            <img src="{esc(rel("../", item["src"]))}" alt="{esc(item["label"])}" loading="eager" decoding="async" />\n'
        f'            <figcaption>{esc(item["label"])}</figcaption>\n'
        f'          </button>'
        for i, item in enumerate(data['lettering'])
    )

    marks_grid = '\n'.join(
        f'''          <button type="button" class="hs-item" data-deck="marks" data-start="{i}" data-cursor="ZOOM" data-rv>
            <img src="{esc(rel('../', m['src']))}" alt="{esc(m['name'])}" loading="eager" decoding="async" />
            <figcaption>{esc(m['name'])}</figcaption>
          </button>'''
        for i, m in enumerate(data['marks'])
    )

    filter_defs = [
        ('all', 'ALL WORKS'),
        ('catering', '餐饮连锁'),
        ('tea', '茶饮咖啡'),
        ('identity', '品牌全案 & VI'),
        ('ip', 'IP 角色 & 插画'),
        ('proposal', '方向提案'),
    ]
    filter_btns = []
    for key, label in filter_defs:
        cnt = len(ordered) if key == 'all' else sum(1 for w in ordered if key in w.get('cats', []))
        cls = ' class="is-on"' if key == 'all' else ''
        filter_btns.append(f'          <button type="button"{cls} data-cat="{esc(key)}">{esc(label)} <sup>{cnt}</sup></button>')

    return f'''{head_html(data, '../', wp['title'], wp['introStatement'])}
{chrome_top(data, '../', 'works')}
  <main id="main">
    <section class="page-intro page-intro--compact">
      <div class="wrap">
        <h1 class="intro-t" data-scrub>{esc(wp['introStatement'])}</h1>
      </div>
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="filter" data-filter role="group" aria-label="按行业或专长筛选作品" data-rv>
{chr(10).join(filter_btns)}
        </div>

        <div class="bento">
{chr(10).join(bento_html)}
        </div>
      </div>
    </section>

    <section class="hs" id="lettering" data-hs aria-label="原创商业字形横向陈列">
      <div class="hs-sticky">
        <div class="wrap">
          <div class="sec-rule" data-rv></div>
          <div class="hs-hd">
            <div>
              <h2 class="sec-t" data-rv>{esc(wp['letteringTitle'])}</h2>
              <span class="hs-count"><b data-hs-num>01</b> / {len(data['lettering']):02d} · 原创定制中文标准字 · 点击放大检视</span>
            </div>
            <p class="sec-aside sec-aside--mute" data-rv>{esc(wp['letteringCopy'])}</p>
          </div>
        </div>
        <div class="hs-track">
{hs_items}
        </div>
        <div class="wrap"><div class="hs-progress"><i></i></div></div>
      </div>
    </section>

    <section class="sec" id="marks">
      <div class="wrap">
        <div class="sec-rule" data-rv></div>
        <div class="sec-hd sec-hd--tight">
          <h2 class="sec-t" data-rv>{esc(wp['marksTitle'])}</h2>
          <p class="sec-aside sec-aside--mute" data-rv>{esc(wp['marksCopy'])}</p>
        </div>
        <div class="marks-grid">
{marks_grid}
        </div>
      </div>
    </section>
  </main>
{footer_html(data, '../')}'''


def build_case_html(data, w, prev_w, next_w, more_list):
    root = '../../'
    title = w['name']
    hero_sub = w.get('leadSummary') or w['headline']
    scope_str = ' / '.join(w.get('scope', []))
    pages = max(w.get('pages', 1), len(w.get('deckSlides', [])) or 1)

    chap_blocks = []
    fig_counter = 0
    for ci, ch in enumerate(w.get('chapters', []), 1):
        figs_html = []
        for fg in ch.get('figs', []):
            fig_counter += 1
            cls = 'fig fig--full' if fg.get('full') else 'fig'
            src_url = rel(root, fg['src'])
            figs_html.append(f'''          <figure class="{cls}" data-rv>
            <button type="button" class="fig-frame" data-zoom data-zoom-group="case" data-zoom-title="{esc(title)}" data-zoom-caption="{esc(fg.get('caption', ''))}" data-cursor="ZOOM">
              <img src="{esc(src_url)}" alt="{esc(title)} {esc(fg.get('caption', ''))}" loading="eager" decoding="async" />
            </button>
            <figcaption><span>{fig_counter:02d}</span>{esc(fg.get('caption', ''))}</figcaption>
          </figure>''')

        chap_blocks.append(f'''    <section class="chap">
      <div class="wrap">
        <div class="chap-hd">
          <div>
            <div class="chap-label" data-rv><b>{ci:02d}</b> / {esc(ch.get('label', ''))}</div>
            <h2 class="chap-h" data-rv>{esc(ch.get('heading', ''))}</h2>
          </div>
          <p class="chap-body" data-rv>{esc(ch.get('body', ''))}</p>
        </div>
        <div class="chap-media">
{chr(10).join(figs_html)}
        </div>
      </div>
    </section>''')

    more_cards = '\n'.join(work_card_html(mw, root) for mw in more_list)

    return f'''{head_html(data, root, f'{title} · {data["studio"]["siteTitleSuffix"]}', hero_sub, og_img=w['hero'])}
{chrome_top(data, root, 'works')}
  <main id="main">
    <section class="ch-hero">
      <img src="{esc(rel(root, w['hero']))}" alt="{esc(title)} 品牌主视觉" loading="eager" decoding="async" />
      <a class="ch-hero-back" href="../index.html" data-pt="WORK">← Work</a>
      <button type="button" class="ch-hero-deck" data-deck="{esc(w['slug'])}">浏览完整 {pages} 页展板 ↗</button>
    </section>

    <section class="wrap cs-info">
      <h1 class="cs-name" data-rv>{esc(title)}</h1>
      <h2 class="cs-title" data-rv>{esc(w['headline'])}</h2>
      <dl class="cs-details" data-rv>
        <div><dt>Client</dt><dd>{esc(w['name'])}</dd></div>
        <div><dt>Year &amp; Discipline</dt><dd>{esc(w['year'])} · {esc(w['catLabel'])}</dd></div>
        <div><dt>Service</dt><dd>{esc(scope_str)}</dd></div>
      </dl>
      <div class="cs-summary-col" data-rv>
        <div class="cs-summary">
          <p>{esc(hero_sub)}</p>
          <p>{esc(w.get('extraStory', ''))}</p>
          <p>本案共收录 {pages} 页真实设计过程稿与落地展板。点击下方或任意展板即可开启全屏高清画册切换检验细节。</p>
        </div>
        <button type="button" class="pill cs-more-btn" data-more-btn aria-expanded="false" data-mag>View More</button>
      </div>
    </section>

{chr(10).join(chap_blocks)}

    <nav class="wrap turn" aria-label="相邻案例">
      <a href="../{esc(prev_w['slug'])}/index.html" rel="prev" data-pt="{esc(prev_w['name'])}">
        <small>← Previous</small>
        <span>{esc(prev_w['name'])}</span>
      </a>
      <a href="../{esc(next_w['slug'])}/index.html" rel="next" data-pt="{esc(next_w['name'])}">
        <small>Next →</small>
        <span>{esc(next_w['name'])}</span>
      </a>
    </nav>

    <section class="sec" style="padding-top:clamp(70px, 7vw, 110px);">
      <div class="wrap">
        <div class="sec-rule" data-rv></div>
        <div class="sec-hd sec-hd--tight">
          <h2 class="sec-t" data-rv>More</h2>
        </div>
        <div class="grid3">
{more_cards}
        </div>
      </div>
    </section>
  </main>
{footer_html(data, root)}'''


def build_about_html(data):
    ab = data['about']
    ct = data['contact']
    stats_html = '\n'.join(
        f'          <div class="stat"><b data-count="{st["num"]}" data-suffix="{esc(st["suffix"])}">{st["num"]}{esc(st["suffix"])}</b><span>{esc(st["label"])}</span></div>'
        for st in ab['stats']
    )
    strip_items = '\n'.join(
        f'''        <figure>
          <div><img src="{esc(rel('../', s['src']))}" alt="{esc(s['title'])}" loading="eager" decoding="async" /></div>
          <figcaption>{esc(s['title'])}<span>{esc(s['sub'])}</span></figcaption>
        </figure>'''
        for s in (ab['strip'] * 2)
    )
    disc_frames = '\n'.join(
        f'              <img class="{"is-on" if i == 0 else ""}" data-idx="{esc(d["num"])}" src="{esc(rel("../", d["img"]))}" alt="{esc(d["title"])}" loading="eager" />'
        for i, d in enumerate(ab['disciplines'])
    )
    disc_rows = '\n'.join(
        f'''            <div class="row{" is-active" if i == 0 else ""}" data-idx="{esc(d["num"])}" data-tag="{esc(d["num"] + " · " + d["en"])}">
              <button type="button" class="row-btn" aria-expanded="{"true" if i == 0 else "false"}">
                <span class="row-n">({esc(d["num"])})</span>
                <span>{esc(d["title"])}</span>
                <span class="row-b">{esc(d["en"])}</span>
              </button>
              <div class="row-body"><div><p>{esc(d["desc"])}</p></div></div>
            </div>'''
        for i, d in enumerate(ab['disciplines'])
    )
    ms_frames = '\n'.join(
        f'              <img class="{"is-on" if i == 0 else ""}" data-idx="{esc(m["year"])}" src="{esc(rel("../", m["img"]))}" alt="{esc(m["title"])}" loading="eager" />'
        for i, m in enumerate(ab['milestones'])
    )
    ms_rows = '\n'.join(
        f'''            <div class="row{" is-active" if i == 0 else ""}" data-idx="{esc(m["year"])}" data-tag="{esc(m["year"] + " · " + m["en"])}">
              <button type="button" class="row-btn" aria-expanded="{"true" if i == 0 else "false"}">
                <span class="row-n">{esc(m["year"])}</span>
                <span>{esc(m["title"])}</span>
                <span class="row-b">{esc(m["en"])}</span>
              </button>
              <div class="row-body"><div><p>{esc(m["desc"])}</p></div></div>
            </div>'''
        for i, m in enumerate(ab['milestones'])
    )

    catering_links = [w for w in data['works'] if 'catering' in w.get('cats', [])]
    tea_links = [w for w in data['works'] if 'tea' in w.get('cats', []) and w not in catering_links]
    space_links = [w for w in data['works'] if w not in catering_links and w not in tea_links]

    def dir_list(items):
        return ''.join(f'<li><a href="../works/{esc(w["slug"])}/index.html">{esc(w["name"])}</a></li>' for w in items)

    first_disc = ab['disciplines'][0] if ab['disciplines'] else {'num': '01', 'en': ''}
    first_ms = ab['milestones'][0] if ab['milestones'] else {'year': '2025', 'en': ''}
    bio_html = ''.join(f'<p>{p}</p>' for p in ab['bioParagraphs'])

    return f'''{head_html(data, '../', 'About · 石强强 · 造物设 ZAOWU DESIGN', ab['introStatement'])}
{chrome_top(data, '../', 'about')}
  <main id="main">
    <section class="page-intro">
      <div class="wrap">
        <h1 class="intro-t" data-scrub>{esc(ab['introStatement'])}</h1>
      </div>
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="stats" data-rv>
{stats_html}
        </div>
      </div>
    </section>

    <div class="reelstrip" data-rv="fade">
      <div class="reelstrip-track">
{strip_items}
      </div>
    </div>

    <section class="sec">
      <div class="wrap">
        <div class="sec-rule" data-rv></div>
        <div class="sec-hd sec-hd--tight">
          <h2 class="sec-t" data-rv>Principal</h2>
          <div class="prose" data-rv>{bio_html}</div>
        </div>
        <div class="split" data-split-list data-collapsible>
          <div class="split-l">
            <div class="split-frame" data-rv>
{disc_frames}
              <span class="split-frame-tag">{esc(first_disc['num'] + ' · ' + first_disc['en'])}</span>
            </div>
          </div>
          <div class="rows" data-rv>
{disc_rows}
          </div>
        </div>
      </div>
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="sec-rule" data-rv></div>
        <div class="sec-hd sec-hd--tight">
          <h2 class="sec-t" data-rv>Clients</h2>
          <div class="dir" data-rv>
            <div>
              <h3>Food &amp; Catering</h3>
              <ul>{dir_list(catering_links)}</ul>
            </div>
            <div>
              <h3>Tea, Coffee &amp; Bakery</h3>
              <ul>{dir_list(tea_links)}</ul>
            </div>
            <div>
              <h3>Lifestyle &amp; Beauty</h3>
              <ul>{dir_list(space_links)}</ul>
            </div>
            <div>
              <h3>Custom Lettering</h3>
              <ul>
                <li><a href="../works/index.html#lettering">全部商业定制标准字形 ({len(data['lettering'])}) ↗</a></li>
                <li><a href="../works/index.html#marks">全部品牌标志印记集 ({len(data['marks'])}) ↗</a></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
{logos_marquee_html(data, '../')}
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="sec-rule" data-rv></div>
        <div class="split" data-split-list data-collapsible>
          <div class="split-l">
            <h2 class="sec-t" data-rv>Timeline</h2>
            <div class="split-frame" data-rv>
{ms_frames}
              <span class="split-frame-tag">{esc(first_ms['year'] + ' · ' + first_ms['en'])}</span>
            </div>
          </div>
          <div class="rows" data-rv>
{ms_rows}
          </div>
        </div>
      </div>
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="sec-rule" data-rv></div>
        <div class="join">
          <h2 class="sec-t" data-rv>Start a Project</h2>
          <div class="join-links" data-rv>
            <p class="prose" style="margin-bottom:14px;">{esc(ab['joinCopy'])}</p>
            <a class="ul" href="mailto:{esc(ct['email'])}">{esc(ct['email'])}</a>
            <a class="ul" href="tel:+86{esc(ct['phoneRaw'])}">+86 {esc(ct['phoneDisplay'])}</a>
            <a class="ul" href="../services/index.html" data-pt="SERVICES">全案服务体系与流程 →</a>
          </div>
        </div>
      </div>
    </section>
  </main>
{footer_html(data, '../')}'''


def build_services_html(data):
    sv = data['services']
    caps = sv['capabilities']
    cap_frames = '\n'.join(
        f'              <img class="{"is-on" if i == 0 else ""}" data-idx="{esc(c["num"])}" src="{esc(rel("../", c["img"]))}" alt="{esc(c["title"])}" loading="eager" />'
        for i, c in enumerate(caps)
    )
    cap_rows = '\n'.join(
        f'''            <div class="row{" is-active" if i == 0 else ""}" data-idx="{esc(c["num"])}" data-tag="{esc(c["num"] + " · " + c["en"])}">
              <button type="button" class="row-btn" aria-expanded="{"true" if i == 0 else "false"}">
                <span class="row-n">({esc(c["num"])})</span>
                <span>{esc(c["title"])}</span>
                <span class="row-b">{esc(c["en"])}</span>
              </button>
              <div class="row-body"><div>
                <p><strong style="color:#fff">{esc(c["lead"])}</strong> — {esc(c["desc"])}</p>
                <ul class="tags">{"".join(f"<li>{esc(t)}</li>" for t in c["tags"])}</ul>
              </div></div>
            </div>'''
        for i, c in enumerate(caps)
    )
    step_cards = '\n'.join(
        f'''          <div class="stat" style="border-bottom:1px solid var(--line2); padding:28px 20px;" data-rv>
            <b>{esc(s["num"])}</b>
            <div style="margin-top:16px; font-size:20px; font-weight:500; color:#fff;">{esc(s["title"])}</div>
            <div style="font-size:12px; color:var(--accent); letter-spacing:.08em; text-transform:uppercase; margin-top:4px;">{esc(s["en"])}</div>
            <span>{esc(s["desc"])}</span>
          </div>'''
        for s in sv['steps']
    )
    first_c = caps[0] if caps else {'num': '01', 'en': ''}

    return f'''{head_html(data, '../', 'Services · 交付体系 · 造物设 ZAOWU DESIGN', sv['introStatement'])}
{chrome_top(data, '../', 'services')}
  <main id="main">
    <section class="page-intro">
      <div class="wrap">
        <h1 class="intro-t" data-scrub>{esc(sv['introStatement'])}</h1>
      </div>
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="sec-rule" data-rv></div>
        <div class="sec-hd sec-hd--tight">
          <h2 class="sec-t" data-rv>Two Pillars</h2>
          <div class="dir" data-rv>
            <div>
              <h3>Phase 01 · Brand Building</h3>
              <p class="prose" style="margin-bottom:14px;">先厘清品牌是谁、对谁说话、凭什么从整条街的竞争中跳脱而出。</p>
              <ul>
                <li>品牌诊断与差异定位 — 拆解赛道门头与货架心智</li>
                <li>语系与 Slogan 梳理 — 统筹中文气口与副标卖点</li>
                <li>视觉气质锚定 — 界定色彩、字体性格与材质情绪版</li>
                <li>连锁扩展评估 — 预留多城市复制与外卖扩展余地</li>
              </ul>
            </div>
            <div>
              <h3>Phase 02 · Brand Design</h3>
              <p class="prose" style="margin-bottom:14px;">把策略转化为可印刷、可立柱发光、可握持触摸的高识别资产。</p>
              <ul>
                <li>Logo 与专属标准字 — 手工推演笔画与网格制图</li>
                <li>CIS / VI 标准手册 — 色彩/工服/台卡/禁用规范全交付</li>
                <li>手绘插画与 IP 造型 — 吉祥物三视图及 3D 门头模具延展</li>
                <li>包装开发与门店导视 — 刀版结构、门头主招及印厂跟色</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="sec-rule" data-rv></div>
        <div class="split" data-split-list data-collapsible>
          <div class="split-l">
            <h2 class="sec-t" data-rv>Capabilities</h2>
            <div class="split-frame" data-rv>
{cap_frames}
              <span class="split-frame-tag">{esc(first_c['num'] + ' · ' + first_c['en'])}</span>
            </div>
          </div>
          <div class="rows" data-rv>
{cap_rows}
          </div>
        </div>
      </div>
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="sec-rule" data-rv></div>
        <div class="sec-hd sec-hd--tight">
          <h2 class="sec-t" data-rv>Workflow</h2>
          <p class="sec-aside" data-rv>六步透明推进节奏，每阶段均结合真实门店尺度或包装打样材质验收。</p>
        </div>
        <div class="grid3" style="border-top:1px solid var(--line2);">
{step_cards}
        </div>
        <div class="pill-row" data-rv>
          <a class="pill" href="../faq/index.html" data-pt="FAQ" data-mag><span>合作 FAQ</span></a>
        </div>
      </div>
    </section>
  </main>
{footer_html(data, '../')}'''


def build_faq_html(data):
    fq = data['faq']
    rows_html = '\n'.join(
        f'''          <div class="row{" is-active" if i == 0 else ""}" data-idx="{esc(f["num"])}">
            <button type="button" class="row-btn" aria-expanded="{"true" if i == 0 else "false"}">
              <span class="row-n">({esc(f["num"])})</span>
              <span>{esc(f["q"])}<span class="row-sub">{esc(f["en"])}</span></span>
              <span class="pm" aria-hidden="true"></span>
            </button>
            <div class="row-body"><div><p>{esc(f["a"])}</p></div></div>
          </div>'''
        for i, f in enumerate(fq['items'])
    )
    ct = data['contact']
    return f'''{head_html(data, '../', 'FAQ · 合作问答 · 造物设 ZAOWU DESIGN', fq['introStatement'])}
{chrome_top(data, '../', 'faq')}
  <main id="main">
    <section class="page-intro">
      <div class="wrap">
        <h1 class="intro-t" data-scrub>{esc(fq['introStatement'])}</h1>
      </div>
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="sec-rule" data-rv></div>
        <div class="sec-hd sec-hd--tight">
          <h2 class="sec-t" data-rv>FAQ</h2>
          <p class="sec-aside" data-rv>{esc(fq['lead'])}</p>
        </div>
        <div class="rows acc" data-split-list data-collapsible data-click-only data-rv>
{rows_html}
        </div>
        <div class="pill-row" style="gap:14px; flex-wrap:wrap;" data-rv>
          <a class="pill" href="../works/index.html" data-pt="WORK" data-mag><span>View More Work</span></a>
          <a class="pill pill--accent" href="mailto:{esc(ct['email'])}?subject=%E9%80%A0%E7%89%A9%E8%AE%BE%20%C2%B7%20%E9%A1%B9%E7%9B%AE%E5%92%A8%E8%AF%A2" data-mag><span>Email Inquiry</span></a>
        </div>
      </div>
    </section>
  </main>
{footer_html(data, '../')}'''


def write_file(rel_path, content):
    out = os.path.join(PREVIEW, rel_path)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(content)


def build_all():
    with open(DATA_PATH, encoding='utf-8') as f:
        data = json.load(f)

    seed_path = os.path.join(PREVIEW, 'data', 'studio.seed.json')
    if not os.path.exists(seed_path):
        with open(seed_path, 'w', encoding='utf-8') as sf:
            json.dump(data, sf, ensure_ascii=False, indent=2)

    write_file('index.html', build_home_html(data))
    write_file('works/index.html', build_works_index_html(data))

    works = data['works']
    for i, w in enumerate(works):
        prev_w = works[(i - 1) % len(works)]
        next_w = works[(i + 1) % len(works)]
        more_list = [works[(i + k) % len(works)] for k in (1, 2, 3)]
        write_file(f'works/{w["slug"]}/index.html', build_case_html(data, w, prev_w, next_w, more_list))

    # Universal dynamic shell for instant draft preview of newly created unsaved projects
    if works:
        write_file('works/view/index.html', build_case_html(data, works[0], works[-1], works[1 % len(works)], works[1:4]))

    write_file('about/index.html', build_about_html(data))
    write_file('services/index.html', build_services_html(data))
    write_file('faq/index.html', build_faq_html(data))

    missing = []
    for fpath in glob.glob(PREVIEW + '/**/*.html', recursive=True):
        if os.sep + 'admin' + os.sep in fpath:
            continue
        txt = open(fpath, encoding='utf-8').read()
        for m in re.finditer(r'(?:src|href|poster)="([^"]+)"', txt):
            u = m.group(1)
            if u.startswith(('http', '#', 'mailto:', 'tel:', 'javascript:', 'data:')):
                continue
            u_clean = u.split('?')[0].split('#')[0]
            target = os.path.normpath(os.path.join(os.path.dirname(fpath), u_clean))
            if not os.path.exists(target):
                missing.append((os.path.relpath(fpath, PREVIEW), u))
    if missing:
        raise RuntimeError(f'Missing assets detected: {missing[:10]}')
    print(f'Built all preview HTML pages cleanly from studio.json ({len(works)} works).')


if __name__ == '__main__':
    build_all()
