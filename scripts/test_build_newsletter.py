"""Offline publication rehearsal. No files in the working tree are changed."""
from datetime import date
from pathlib import Path
import re
import shutil
from tempfile import TemporaryDirectory
import unittest
from xml.etree import ElementTree

from build_newsletter import GUIDES, ROOT, build, schema

PAGES = ('index.html', 'newsletter.html', 'newsletter-archive.html', *GUIDES, 'sitemap.xml')
SAMPLE = 'hero-brief-2027-01-12.html'
TODAY = date(2027, 1, 12)
MARKER = '<meta name="hero-brief-status" content="published">'


class NewsletterTest(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.site = Path(temp.name)
        (self.site / 'scripts').mkdir()
        for name in (*PAGES, 'CNAME', 'scripts/hero-brief-legacy.json',
                     'hero-brief-2026-10-13.html', 'hero-brief-2026-11-10.html'):
            shutil.copyfile(ROOT / name, self.site / name)
        # Rebuild the two-issue baseline even after more issues have been added.
        build(self.site, today=TODAY)
        self.baseline = self.snapshot()
        self.sample = self.read('hero-brief-2026-11-10.html').replace(
            '</head>', MARKER + '</head>').replace('2026-11-10', str(TODAY)).replace(
            '2026-12-25', str(TODAY)).replace('November 10, 2026', 'January 12, 2027').replace(
            'Issue 02', 'Issue 03').replace('More sleep, smarter recovery', 'Example & research').replace(
            '"datePublished":', '"abstract": "Sample preview.", "keywords": ["One & two"], "datePublished":')

    def read(self, name):
        return (self.site / name).read_text()

    def snapshot(self):
        return {name: self.read(name) for name in PAGES}

    def test_next_sent_issue_updates_every_slot(self):
        (self.site / SAMPLE).write_text(self.sample)
        with self.assertRaisesRegex(ValueError, 'Stale HERO Brief'):
            build(self.site, check=True, today=TODAY)
        self.assertEqual(self.snapshot(), self.baseline)
        self.assertCountEqual(build(self.site, today=TODAY), PAGES)
        self.assertEqual(build(self.site, check=True, today=TODAY), [])
        self.assertEqual(self.read(SAMPLE), self.sample)
        for page in ('index.html', *GUIDES, 'newsletter.html'):
            html = self.read(page)
            self.assertEqual(html.count(f'href="{SAMPLE}"'), 2 if page == 'newsletter.html' else 1)
            self.assertIn('Read the January 12 issue', html)
            self.assertEqual(re.findall(r'href="[^"]*hero_signup_placement=[^"]*"', html),
                             re.findall(r'href="[^"]*hero_signup_placement=[^"]*"', self.baseline[page]))
        self.assertIn('Sample preview.', self.read('newsletter.html'))
        archive = self.read('newsletter-archive.html')
        self.assertIn('Example &amp; research', archive)
        self.assertIn('<li>One &amp; two</li>', archive)
        self.assertEqual(archive.count('class="issue-card"'), 3)
        items = schema(archive)['@graph'][0]['mainEntity']['itemListElement']
        self.assertEqual([item['position'] for item in items], [1, 2, 3])
        self.assertEqual([item['url'].split('/')[-1] for item in items],
                         [SAMPLE, 'hero-brief-2026-11-10.html', 'hero-brief-2026-10-13.html'])
        urls = ElementTree.fromstring(self.read('sitemap.xml')).findall('{*}url/{*}loc')
        self.assertEqual([node.text for node in urls].count(items[0]['url']), 1)
        (self.site / SAMPLE).unlink()
        build(self.site, today=TODAY)
        self.assertEqual(self.snapshot(), self.baseline)

    def test_draft_preview_and_unlisted_files_never_promoted(self):
        for file in ('newsletter-preview.html', 'hero-brief-2027-01-12-draft.html'):
            (self.site / file).write_text(self.sample)
        self.assertEqual(build(self.site, check=True, today=TODAY), [])

    def test_invalid_public_issue_stops_before_writing(self):
        for before, after in [
            (MARKER, ''), (MARKER, MARKER.replace('published', 'draft')),
            ('index,follow', 'noindex,nofollow'), ('Sent <time', 'Scheduled <time'),
            ('January 12, 2027', 'November 10, 2026'),
            ('issue_body#subscribe', 'issue_body'),
            ('Issue 03', 'Issue 02'), ('subscribe-row', 'removed'),
            ('"datePublished": "2027-01-12"', '"datePublished": "2027-01-11"'),
            ('Sample preview.', f'Sample &#x{0x2014:x}; preview.'),
            ('Sample preview.', 'Sample ' + '-' * 2 + ' preview.'),
        ]:
            with self.subTest(after=after):
                self.assertIn(before, self.sample)
                (self.site / SAMPLE).write_text(self.sample.replace(before, after))
                with self.assertRaises(ValueError):
                    build(self.site, today=TODAY)
                self.assertEqual(self.snapshot(), self.baseline)
        (self.site / SAMPLE).write_text(self.sample)
        with self.assertRaisesRegex(ValueError, 'already sent'):
            build(self.site, today=date(2027, 1, 11))
        self.assertEqual(self.snapshot(), self.baseline)


if __name__ == '__main__':
    unittest.main()
