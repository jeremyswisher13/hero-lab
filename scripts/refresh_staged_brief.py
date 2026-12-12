"""Pre-commit update for HERO Brief web editions, using only staged site data."""
from difflib import unified_diff
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from build_newsletter import EDITION, GUIDES, build

PAGES = ('index.html', 'newsletter.html', 'newsletter-archive.html', *GUIDES, 'sitemap.xml')


def editions(*args):
    paths = subprocess.check_output(['git', *args, '-z', '--', 'hero-brief-*.html'])
    return [path for path in paths.decode(errors='replace').split('\0') if EDITION.fullmatch(path)]


def refresh():
    if not editions('diff', '--cached', '--name-only', '--no-renames'):
        return
    with TemporaryDirectory() as directory:
        root = Path(directory)
        files = ('CNAME', 'scripts/hero-brief-legacy.json', *editions('ls-files'), *PAGES)
        subprocess.run(['git', 'checkout-index', f'--prefix={root}/', '--', *files], check=True)
        if any((root / name).is_symlink() for name in files):
            raise ValueError('Expected regular files for HERO Brief pages and sources')
        before = {page: (root / page).read_text().splitlines(True) for page in PAGES}
        changed = build(root)
        if not changed:
            return
        # Git discards a path-limited commit's temporary index afterwards,
        # leaving generated pages staged for reversal in the regular index.
        if Path(os.environ.get('GIT_INDEX_FILE', '')).name.startswith('next-index-'):
            raise ValueError('Stage the issue and run git commit without a path list.')
        patch = ''.join(
            line for page in changed
            for line in unified_diff(before[page], (root / page).read_text().splitlines(True),
                                     fromfile=f'a/{page}', tofile=f'b/{page}'))
        # One apply checks every affected page against the index before writing.
        # Never sweep unrelated or partially staged work into the commit.
        subprocess.run(['git', 'apply', '--index', '--whitespace=nowarn', '-'],
                       input=patch.encode(), check=True)
        print('Updated and staged HERO Brief links in ' + ', '.join(changed))


if __name__ == '__main__':
    try:
        refresh()
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        raise SystemExit(f'HERO Brief refresh stopped: {error}\n'
                         'Resolve any unstaged edits first. To update manually, run '
                         'python3 scripts/build_newsletter.py, review the pages and stage the changes.')
