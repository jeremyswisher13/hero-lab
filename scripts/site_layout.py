"""Shared, server-independent navigation for the public research site."""
from hashlib import sha256
from html import escape
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
PLACEMENTS = {
    'index.html': 'home', 'newsletter-archive.html': 'archive',
    'sleep-extension-2026.html': 'sleep_extension', 'athlete-travel-2026.html': 'athlete_travel',
    'collegiate-athlete-sleep-2024.html': 'collegiate_sleep',
    'magnesium.html': 'magnesium', 'cold-water-immersion.html': 'cwi',
    'wearables.html': 'wearables', 'travel-circadian.html': 'travel', 'concussion.html': 'concussion',
}
# Existing pages reserve their own space behind a fixed bar.
FIXED = set(PLACEMENTS) - {'newsletter-archive.html'} | {
    'magnesium-formulation-study.html', 'faq.html', 'press.html', 'volunteers/index.html',
    'concussion-amssm-2026.html', 'mgt-amssm-2026.html', 'cwi-amssm-2025.html'
}
EXISTING = sorted(FIXED | {'newsletter.html', 'newsletter-archive.html'})
NEW_GUIDES = ['learn/wearable-sleep-tracking/index.html', 'learn/recovery-scores/index.html', 'resources/index.html']
FOOTER = """<footer class="lab-footer">
  <div><a class="lab-brand" href="/"><img width="30" height="30" src="/images/herolab-icon.png" alt="">HERO Lab</a>
    <p>Sports medicine research at UCLA and UCSF</p></div>
  <nav aria-label="Footer">
    <a href="/research/">Research library</a>
    <a href="/resources/">Free checklists</a>
    <a href="/#team">Investigators</a>
    <a href="/participate/">Participate in research</a>
    <a href="/summit/">HERO Summit 2028</a>
    <a href="/newsletter.html#subscribe">Subscribe to HERO Brief</a>
    <a href="/faq.html">FAQ</a>
    <a href="/#contact">Contact</a>
    <a href="/privacy.html">Privacy</a>{preferences}
  </nav>
</footer>"""


def asset(file):
    return '/' + file + '?v=' + sha256((ROOT / file).read_bytes()).hexdigest()[:12]


def navigation(path):
    home = '' if path == 'index.html' else '/'
    placement = PLACEMENTS.get(path)
    signup = '/newsletter.html'
    tracking = ''
    if placement:
        signup += '?hero_signup_placement=' + placement + '_nav'
        tracking = f' data-analytics="newsletter-cta" data-analytics-id="{placement}_nav"'
    elif path == 'newsletter.html':
        signup = ''
        tracking = ' data-analytics="newsletter-cta" data-analytics-id="newsletter_repeat"'
    menus = [
        ('Research', [('Research library', '/research/'), ('Selected publications', home+'#research'),
                      ('Current studies', home+'#studies'), ('All publications', home+'#publications'),
                      ('Conference archive', home+'#conferences')]),
        ('Evidence', [('All evidence guides', home+'#evidence'), ('Magnesium & sleep', '/magnesium.html'),
                      ('Cold water immersion', '/cold-water-immersion.html'), ('Concussion recovery', '/concussion.html'),
                      ('Sleep & wearables', '/wearables.html'), ('Athlete travel', '/travel-circadian.html'),
                      ('Free checklists', '/resources/')]),
        ('Our Team', [('Investigators', home+'#team'), ('Research volunteers', '/volunteers/'),
                      ('Volunteer with the lab', home+'#contact-research-team')]),
        ('HERO App', [('App overview', '/app/'), ('Try a sample trip', '#sample-trip' if not home else '/app/#sample-trip'),
                      ('Watch the app reel', '/app/#app-reel')]),
        ('HERO Brief', [('Subscribe for free', signup+'#subscribe'), ('Past issues', '/newsletter-archive.html')]),
        ('HERO Summit', '/summit/'),
        ('Collaborate', [('All opportunities', home+'#contact'), ('Research inquiries', home+'#contact-researchers'),
                         ('Industry partnerships', home+'#contact-partners'), ('Volunteer opportunities', home+'#contact-research-team'),
                         ('Press & media', '/press.html')]),
    ]
    sections = []
    current = '/' + path.removesuffix('index.html')
    for title, entries in menus:
        if isinstance(entries, str):
            extra = ' data-analytics="summit-link" data-analytics-id="nav"' if path in EXISTING else ''
            sections.append(f'      <a class="lab-link" href="{entries}"{extra}>{title}</a>')
            continue
        links = []
        for label, url in entries:
            extra = tracking if url == signup+'#subscribe' else ''
            if path in EXISTING:
                action = {'/app/': 'app-overview',
                          '#sample-trip': 'app-sample', '/app/#sample-trip': 'app-sample'}.get(url)
                if action:
                    extra += f' data-analytics="{action}" data-analytics-id="nav"'
            if current == url:
                extra += ' aria-current="page"'
            links.append(f'          <a href="{escape(url)}"{extra}>{escape(label)}</a>')
        active = any('aria-current' in link for link in links)
        active |= title == 'Our Team' and path.startswith('team/')
        active |= title == 'HERO Brief' and path == 'newsletter.html'
        active |= title == 'Research' and path.endswith(('-2024.html', '-2025.html', '-2026.html', '-study.html'))
        mark = ' class="lab-current"' if active else ''
        sections.append(f'''      <details name="lab-sections"{mark}>
        <summary>{title}</summary>
        <div class="lab-options">
{chr(10).join(links)}
        </div>
      </details>''')
    kind = 'lab-fixed' if path in FIXED else 'lab-sticky'
    here = ' aria-current="page"' if current == '/participate/' else ''
    study_tracking = ' data-analytics="study-cta" data-analytics-id="nav-participate"' if path in EXISTING else ''
    return f'''<nav class="lab-nav {kind}" id="navbar" aria-label="Primary">
  <div class="lab-inner">
    <a class="lab-brand" href="{home}#home"><img src="/images/herolab-icon.png" alt="" width="30" height="30">HERO Lab</a>
    <button class="lab-toggle" type="button" aria-expanded="false" aria-controls="lab-links">Menu</button>
    <div class="lab-links" id="lab-links">
{chr(10).join(sections)}
      <a class="lab-join" href="/participate/"{study_tracking}{here}>Participate in Research</a>
    </div>
  </div>
</nav>'''


def render_page(html, path, *, view_only=False):
    """Idempotent. New pages use LAB_NAV and LAB_FOOTER, legacy pages keep local footers."""
    path = str(path)
    new = path not in EXISTING
    if new:
        skip = '<a class="lab-skip" href="#main-content">Skip to main content</a>'
        html = html.replace('<!-- LAB_NAV -->', skip + '\n' + '<!-- LAB_BAR -->')
        preferences = '\n    <button type="button" data-analytics-preferences hidden>Analytics preferences</button>'
        footer = FOOTER.format(preferences=preferences if view_only else '')
        html = html.replace('<!-- LAB_FOOTER -->', footer)
        html = re.sub(r'<footer class="lab-footer">.*?</footer>', lambda _: footer, html, flags=re.S)
        html = re.sub(r'  <!-- Page analytics -->.*?  <!-- End page analytics -->\n', '', html, flags=re.S)
    nav_pattern = r'<!-- LAB_BAR -->|<nav class="(?:navbar|lab-nav [^"]+)" id="navbar".*?</nav>'
    if path in ('newsletter.html', 'newsletter-archive.html'):
        nav_pattern += r'|<header class="(?:newsletter-header|site-header)">.*?</header>'
    notice = '\n<div id="lab-consent"></div>'
    html = html.replace(notice, '')
    bar = navigation(path) + (notice if view_only else '')
    html, count = re.subn(nav_pattern, lambda _: bar, html, flags=re.S)
    if count != 1:
        raise ValueError(f'{path} has {count} primary navigation slots')
    # Reserve just the collapsed header during loading. Leave native details
    # usable if JavaScript is disabled or the deferred script fails to load.
    pending = """  <script>
    document.documentElement.classList.add('lab-pending');
    document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.remove('lab-pending'));
  </script>
"""
    html = html.replace(pending, '')
    assets = pending + f'''  <link rel="stylesheet" href="{asset('lab-navigation.css')}">
  <script src="{asset('lab-navigation.js')}" defer></script>'''
    if view_only:
        assets += f'''
  <!-- Page analytics -->
  <link rel="stylesheet" href="{asset('analytics-consent.css')}">
  <script src="{asset('analytics-config.js')}" defer></script>
  <script src="{asset('analytics.js')}" defer></script>
  <!-- End page analytics -->'''
    html = re.sub(r'  <link rel="stylesheet" href="/lab-navigation.css[^"]*">\n  <script src="/lab-navigation.js[^"]*" defer></script>\n', '', html)
    html = html.replace('</head>', assets+'\n</head>')
    for script in ('script.js','premium.js'):
        html = re.sub(r'src="/?'+re.escape(script)+r'\?v=[^"]+"', lambda _: f'src="{asset(script)}"', html)
    return html
