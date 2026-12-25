#!/usr/bin/env python3
"""Refresh static HERO Brief links, archive cards, structured data and sitemap."""
import argparse
from dataclasses import dataclass
from datetime import date, datetime
from html import escape, unescape
import json
from pathlib import Path
import re
from zoneinfo import ZoneInfo

from check_link_previews import Head, has_em_dash

ROOT = Path(__file__).resolve().parent.parent
GUIDES = ('cold-water-immersion.html', 'concussion.html', 'magnesium.html',
          'travel-circadian.html', 'wearables.html')
EDITION = re.compile(r'hero-brief-(\d{4}-\d{2}-\d{2})\.html')
SCHEMA = r'<script type="application/ld\+json">(.+?)</script>'


@dataclass(frozen=True)
class Issue:
    sent: date
    modified: date
    number: int
    url: str
    title: str
    description: str
    topics: list
    excerpt: str
    fragment: str

    @property
    def filename(self):
        return self.url.rsplit('/', 1)[1]

    @property
    def label(self):
        return f'{self.sent:%B} {self.sent.day}, {self.sent.year}'


def one(matches, label):
    if len(matches) != 1:
        raise ValueError(f'Expected one {label}, found {len(matches)}')
    return matches[0]


def schema(source):
    return json.loads(one(re.findall(SCHEMA, source, re.S), 'JSON-LD script'))


def public_text(value):
    if not isinstance(value, str) or not value.strip() or has_em_dash(value) or '--' in unescape(value):
        raise ValueError('Expected nonempty HERO Brief copy without prohibited punctuation')
    return value.strip()


def read_issue(path, sent, base, legacy, today):
    source = path.read_text()
    if has_em_dash(source):
        raise ValueError('Prohibited punctuation in web edition')
    head = Head()
    head.feed(source)
    status = head.meta['hero-brief-status']
    # Only the two original, already sent pages predate the publication marker.
    if status != ['published'] and (status or not legacy):
        raise ValueError('Missing published status. Keep drafts out of the public site.')
    if head.meta['robots'] != ['index,follow'] or sent > today:
        raise ValueError('Issue must be public and already sent')
    url = base + path.name
    article = one([item for item in schema(source)['@graph'] if item['@type'] == 'Article'], 'Article')
    if head.links['canonical'] != [url] or article['url'] != url:
        raise ValueError('Canonical and Article URLs must match the public filename')
    label = f'{sent:%B} {sent.day}, {sent.year}'
    if (head.meta['article:published_time'] != [str(sent)] or article['datePublished'] != str(sent)
            or not re.search(rf'<p class="issue-meta">Sent\s+<time datetime="{sent}">{label}</time>', source)):
        raise ValueError('The publication dates and visible Sent date must match the filename')
    if not legacy and not re.search(
            r'<div id="editorial-body">\s*<p class="subscribe-row">\s*<a [^>]*'
            r'href="(?:https://herolabsportsmedicine\.com/|/)?newsletter\.html(?:[?#][^"]*)?"'
            r'[^>]*>Subscribe to The HERO Brief</a>', source):
        raise ValueError('Missing top Subscribe to The HERO Brief button before the greeting')
    for href, label in re.findall(r'<a [^>]*href="([^"]*newsletter\.html[^"]*)"[^>]*>(.*?)</a>', source, re.S):
        if re.search(r'\b(?:subscribe|get the next|sign up)\b', label, re.I) and not href.endswith('#subscribe'):
            raise ValueError('Web signup actions must link directly to #subscribe')
    number = int(one(re.findall(r'The HERO Brief · Issue (\d+)', unescape(source)), 'issue number'))
    title = public_text(article['headline']).removeprefix('The HERO Brief: ')
    description = public_text(legacy.get('description', article['description']))
    topics = legacy.get('keywords', article.get('keywords', []))
    if not isinstance(topics, list):
        raise ValueError('Article keywords must be a list of topics')
    excerpt = escape(public_text(legacy.get('abstract', article.get('abstract', description))))
    if 'lead' in legacy:
        excerpt = f'<strong>{escape(public_text(legacy["lead"]))}</strong> {excerpt}'
    fragment = legacy.get('fragment', '')
    if fragment and f'id="{fragment[1:]}"' not in source:
        raise ValueError('Missing linked excerpt section')
    modified = date.fromisoformat(article.get('dateModified', str(sent)))
    if not sent <= modified <= today:
        raise ValueError('Web edition revision must be between publication and today')
    return Issue(sent, modified, number, url,
                 title, description, [public_text(topic) for topic in topics], excerpt, fragment)


def discover(root, today):
    base = 'https://' + (root / 'CNAME').read_text().strip() + '/'
    legacy = json.loads((root / 'scripts/hero-brief-legacy.json').read_text())
    issues = []
    for path in sorted(root.glob('hero-brief-*.html'), reverse=True):
        match = EDITION.fullmatch(path.name)
        if not match:
            continue
        try:
            sent = date.fromisoformat(match[1])
            issues.append(read_issue(path, sent, base, legacy.get(str(sent), {}), today))
        except (KeyError, TypeError, ValueError) as error:
            raise ValueError(f'{path.name}: {error}') from error
    if not issues or any(issue.number < 1 for issue in issues) or len({issue.number for issue in issues}) != len(issues):
        raise ValueError('Expected published issues with unique issue numbers')
    return issues


def card(issue):
    topics = ''
    if issue.topics:
        items = ''.join(f'<li>{escape(topic)}</li>' for topic in issue.topics)
        topics = f'<ul class="topic-list" aria-label="Issue topics">{items}</ul>'
    return (
        f'<article class="issue-card"><div class="issue-card-date"><span class="eyebrow">Issue {issue.number:02}</span>'
        f'<span class="date-month">{issue.sent.strftime("%b").upper()}</span><span class="date-day">{issue.sent.day}</span>'
        f'<span class="date-year">{issue.sent.year}</span></div><div class="issue-card-content">'
        f'<p class="status">Sent · <time datetime="{issue.sent}">{issue.label}</time></p>'
        f'<h3><a href="{issue.filename}">{escape(issue.title)}</a></h3><p>{escape(issue.description)}</p>{topics}'
        f'<a class="read-link" href="{issue.filename}" aria-label="Read the issue from {issue.label}">Read the issue <span aria-hidden="true">→</span></a></div></article>')


def build(root=ROOT, *, check=False, today=None):
    issues = discover(root, today or datetime.now(ZoneInfo('America/Los_Angeles')).date())
    latest = issues[0]
    pages = {}

    def replace(name, pattern, text):
        original = pages[name] if name in pages else (root / name).read_text()
        pages[name], count = re.subn(pattern, lambda _: text, original, flags=re.S)
        if count != 1:
            raise ValueError(f'{name}: expected one newsletter slot for {pattern}, found {count}')

    link = f'Read the {latest.sent:%B} {latest.sent.day} issue'
    arrow = '<span aria-hidden="true">&rarr;</span>'
    replace('index.html', r'<a class="newsletter-archive-link" [^>]*>.*?</a>',
            f'<a class="newsletter-archive-link" href="{latest.filename}">{link} {arrow}</a>')
    replace('newsletter.html', r'<section class="newsletter-issue-preview" [^>]*>.*?</section>',
            f'''<section class="newsletter-issue-preview" aria-labelledby="newsletter-preview-title">
        <p class="newsletter-eyebrow">Latest issue &middot; <time datetime="{latest.sent}">{latest.label}</time></p>
        <h2 id="newsletter-preview-title">{escape(latest.title)}</h2>
        <blockquote>
          <p>{latest.excerpt}</p>
        </blockquote>
        <a class="newsletter-preview-link" href="{latest.filename}{latest.fragment}">{link} {arrow}</a>
      </section>''')
    replace('newsletter.html', r'<a data-brief="sample" [^>]*>.*?</a>',
            f'<a data-brief="sample" href="{latest.filename}">{link}</a>')
    for guide in GUIDES:
        replace(guide, r'<p data-brief="latest"[^>]*>.*?</p>',
                f'<p data-brief="latest" class="evidence-sources"><a href="{latest.filename}">{link} {arrow}</a></p>')

    archive = 'newsletter-archive.html'
    data = schema((root / archive).read_text())
    collection = one([item for item in data['@graph'] if item['@type'] == 'CollectionPage'], 'CollectionPage')
    collection['mainEntity']['itemListElement'] = [
        {'@type': 'ListItem', 'position': i, 'url': issue.url, 'name': 'The HERO Brief: ' + issue.title}
        for i, issue in enumerate(issues, 1)]
    structured = json.dumps(data, ensure_ascii=False, indent=2).replace('<', r'\u003c')
    replace(archive, SCHEMA, f'<script type="application/ld+json">\n{structured}\n</script>')
    for name, contents in [
        (archive, '\n'.join(card(issue) for issue in issues)),
        ('sitemap.xml', '\n'.join(
            f'  <url>\n    <loc>{issue.url}</loc>\n    <lastmod>{issue.modified}</lastmod>\n  </url>'
            for issue in reversed(issues))),
    ]:
        start, end = '<!-- HERO Brief issues -->', '<!-- End HERO Brief issues -->'
        indent = '  ' if name == 'sitemap.xml' else ''
        replace(name, start + '.*?' + end, f'{start}\n{contents}\n{indent}{end}')

    changed = [name for name, page in pages.items() if page != (root / name).read_text()]
    if check and changed:
        raise ValueError(f'Stale HERO Brief pages: {", ".join(changed)}. Run python3 scripts/build_newsletter.py')
    for name in changed:
        (root / name).write_text(pages[name])
    return changed


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='report stale pages without writing')
    try:
        updated = build(check=parser.parse_args().check)
    except (ValueError, OSError) as error:
        raise SystemExit(str(error))
    print('Updated ' + ', '.join(updated) if updated else 'HERO Brief pages are current.')
