"""Check internal links and anchor targets in the lab pages without using the network."""
from collections import Counter
from functools import lru_cache
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, unquote
from xml.etree import ElementTree

from build_profiles import BASE, PROFILES
from site_layout import ROOT, EXISTING


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = Counter()
        self.links = set()
        self.headings = 0
        self.primary = 0
        self.labels = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get('id'):
            self.ids[attrs['id']] += 1
        if tag == 'h1':
            self.headings += 1
        if tag == 'nav' and attrs.get('aria-label') == 'Primary':
            self.primary += 1
        if tag == 'label' and attrs.get('for'):
            self.labels.add(attrs['for'])
        if tag == 'a' and attrs.get('href'):
            self.links.add(attrs['href'])
        for attribute in ('src', 'poster'):
            if attrs.get(attribute):
                self.links.add(attrs[attribute])
        if tag == 'link' and attrs.get('rel') in ('icon', 'stylesheet', 'preload'):
            self.links.add(attrs['href'])


@lru_cache(None)
def parse(path):
    page = Page()
    page.feed(path.read_text())
    page.close()
    return page


def main():
    profiles = [f'team/{person.slug}/index.html' for person in PROFILES]
    files = [*EXISTING, 'research/index.html', 'participate/index.html', *profiles]
    sitemap = ElementTree.parse(ROOT / 'sitemap.xml')
    urls = Counter(loc.text for loc in sitemap.findall('{*}url/{*}loc'))
    errors = []
    checked = 0
    for filename in files:
        current = BASE + '/' + filename.removesuffix('index.html')
        page = parse(ROOT / filename)
        if urls[current] != 1:
            errors.append(f'{filename}: expected exactly one sitemap entry')
        if page.headings != 1 or page.primary != 1:
            errors.append(f'{filename}: expected one primary navigation and one h1')
        for name, count in page.ids.items():
            if count > 1:
                errors.append(f'{filename}: duplicate id {name}')
        for label in page.labels - page.ids.keys():
            errors.append(f'{filename}: label without matching control {label}')
        for href in sorted(page.links):
            url = urlsplit(urljoin(current, href))
            if url.netloc != urlsplit(BASE).netloc:
                continue
            target = ROOT / unquote(url.path).lstrip('/')
            if target.is_dir():
                target /= 'index.html'
            checked += 1
            if not target.is_file() or not target.resolve().is_relative_to(ROOT):
                errors.append(f'{filename}: missing local destination {href}')
            elif url.fragment and target.suffix == '.html' and unquote(url.fragment) not in parse(target).ids:
                errors.append(f'{filename}: missing anchor {href}')
    for filename in profiles:
        path = '/' + filename.removesuffix('index.html')
        if path not in parse(ROOT / 'index.html').links:
            errors.append(f'Missing profile link on homepage: {path}')
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'Checked {len(files)} lab pages and {checked} internal links and assets.')


if __name__ == '__main__':
    main()
