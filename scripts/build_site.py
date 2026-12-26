#!/usr/bin/env python3
"""Build or check the lab site, including all generated page fragments."""
import argparse
import re
import subprocess
import sys

import build_newsletter
import build_styles
from build_resources import cards
from site_layout import ROOT, EXISTING, NEW_GUIDES, asset, render_page


def version_assets(check):
    """Keep shared assets current on bundled pages and standalone editions alike."""
    files = ('analytics.js', 'analytics-config.js', 'analytics-consent.css',
             'newsletter.css', 'newsletter-form.js', 'evidence-guide.css')
    versions = {name: asset(name).lstrip('/') for name in files}
    pattern = re.compile(r'(<(?:script|link)\b[^>]*?\s(?:src|href)="/?)('
                         + '|'.join(map(re.escape, files)) + r')(?:\?v=[^"]*)?"')
    stale = []
    editions = sorted(p.name for p in ROOT.glob('hero-brief-*.html') if build_newsletter.EDITION.fullmatch(p.name))
    for name in [*EXISTING, 'summit/index.html', 'app/index.html', *editions]:
        path = ROOT / name
        current = path.read_text()
        updated = pattern.sub(lambda m: m[1] + versions[m[2]] + '"', current)
        if updated != current:
            stale.append(name)
            if not check:
                path.write_text(updated)
    if check and stale:
        raise SystemExit('Run python3 scripts/build_site.py to update shared assets in ' + ', '.join(stale))


def sample_trip(html):
    app = (ROOT / 'app/index.html').read_text()
    start = app.index('<div class="itinerary">', app.index('id="sample-trip"'))
    end = app.index('\n    </section>', start)
    sample = app[start:end].rstrip()
    if not all(f'id="{key}"' in sample for key in ['fly', 'prepare', 'arrive']):
        raise ValueError('The sample trip controls have changed. Check app-feature.css.')
    html, count = re.subn(r'<!-- Sample itinerary -->.*?<!-- End sample itinerary -->',
                          lambda _: f'<!-- Sample itinerary -->\n      {sample}\n      <!-- End sample itinerary -->',
                          html, flags=re.S)
    if count != 1:
        raise ValueError('Missing home itinerary slot')
    return html


def build(check):
    build_styles.build(check)
    build_newsletter.build(check=check)
    stale = []
    for page in EXISTING + NEW_GUIDES + ['research/index.html', 'participate/index.html']:
        path = ROOT / page
        current = path.read_text()
        output = render_page(current, page, view_only=page == 'research/index.html' or page in NEW_GUIDES)
        if page == 'resources/index.html':
            output, count = re.subn(r'<!-- RESOURCE CARDS -->.*?<!-- END RESOURCE CARDS -->',
                                    lambda _: '<!-- RESOURCE CARDS -->\n' + cards() + '\n    <!-- END RESOURCE CARDS -->',
                                    output, flags=re.S)
            if count != 1:
                raise ValueError('Missing resource cards slot')
        if page == 'index.html':
            output = sample_trip(output)
        if page.startswith(('research/', 'participate/')) or page in NEW_GUIDES:
            output = re.sub(r'(/(?:research/library\.(?:css|js)|participate/participate\.css|learn/guide\.css|resources/guides\.css))(?:\?v=[a-f0-9]+)?',
                            lambda m: asset(m[1].lstrip('/')), output)
        if current != output:
            stale.append(page)
            if not check:
                path.write_text(output)
    if stale and check:
        raise SystemExit('Run python3 scripts/build_site.py to update ' + ', '.join(stale))
    subprocess.run([sys.executable, str(ROOT / 'scripts/build_profiles.py')] +
                   (['--check'] if check else []), check=True)
    version_assets(check)
    print('Site build verified.' if check else 'Static pages updated.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Fail on stale generated pages without writing')
    build(parser.parse_args().check)
