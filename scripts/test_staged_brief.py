"""Rehearse the opt-in pre-commit hook in private, disposable Git repositories."""
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
import unittest

from build_newsletter import ROOT, build
from refresh_staged_brief import PAGES

SAMPLE = 'hero-brief-2026-11-11.html'


class StagedBriefTest(unittest.TestCase):
    def git(self, *args, check=True):
        # Never inherit an outer repository's gitdir, index, hooks or user config.
        env = {key: value for key, value in os.environ.items() if not key.startswith('GIT_')}
        env.update(GIT_CONFIG_NOSYSTEM='1', GIT_CONFIG_GLOBAL=os.devnull)
        return subprocess.run(['git', '-c', 'core.hooksPath=.githooks', '-c', 'user.name=Test',
                               '-c', 'user.email=test@example.invalid', *args],
                              cwd=self.repo, env=env, capture_output=True, text=True, check=check)

    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.repo = Path(temp.name)
        self.git('init', '--quiet')
        (self.repo / 'scripts').mkdir()
        (self.repo / '.githooks').mkdir()
        for name in (*PAGES, 'CNAME', 'hero-brief-2026-10-13.html', 'hero-brief-2026-11-10.html',
                     'scripts/hero-brief-legacy.json', 'scripts/build_newsletter.py',
                     'scripts/check_link_previews.py', 'scripts/refresh_staged_brief.py', '.githooks/pre-commit'):
            shutil.copy(ROOT / name, self.repo / name)
        build(self.repo)
        self.git('add', '.')
        self.git('commit', '--quiet', '-m', 'Baseline')
        self.baseline = self.snapshot()
        self.issue = self.repo / SAMPLE
        self.sample = (self.repo / 'hero-brief-2026-11-10.html').read_text().replace(
            '2026-11-10', '2026-11-11').replace('November 10, 2026', 'November 11, 2026').replace(
            'Issue 02', 'Issue 03').replace('</head>', '<meta name="hero-brief-status" content="published"></head>')

    def snapshot(self):
        return {page: (self.repo / page).read_bytes() for page in PAGES}

    def test_unrelated_commit_ignores_untracked_issue(self):
        self.issue.write_text(self.sample)
        (self.repo / 'notes.txt').write_text('unrelated')
        self.git('add', 'notes.txt')
        self.git('commit', '--quiet', '-m', 'Notes')
        self.assertEqual(self.snapshot(), self.baseline)
        self.assertEqual(self.git('diff', '--name-only', 'HEAD^', 'HEAD').stdout.strip(), 'notes.txt')

    def test_only_staged_source_drives_add_and_remove(self):
        self.issue.write_text(self.sample)
        self.git('add', SAMPLE)
        self.issue.write_text('unstaged draft')
        self.git('commit', '--quiet', '-m', 'Add issue')
        self.assertEqual(self.issue.read_text(), 'unstaged draft')
        self.assertEqual(self.git('show', f'HEAD:{SAMPLE}').stdout, self.sample)
        for content in self.snapshot().values():
            self.assertIn(SAMPLE.encode(), content)
        self.assertEqual(self.git('diff', '--name-only', 'HEAD', '--', *PAGES).stdout, '')
        self.git('rm', '--cached', SAMPLE)
        self.git('commit', '--quiet', '-m', 'Remove issue')
        self.assertEqual(self.snapshot(), self.baseline)
        self.assertEqual(self.git('diff', '--name-only', 'HEAD', '--', *PAGES).stdout, '')

    def test_no_generated_changes_leave_unstaged_pages_alone(self):
        source = self.repo / 'hero-brief-2026-11-10.html'
        source.write_text(source.read_text() + '\n')
        self.git('add', source.name)
        target = self.repo / 'index.html'
        target.write_text(target.read_text() + '<!-- Private edit -->\n')
        before = self.snapshot()
        self.git('commit', '--quiet', '-m', 'Formatting only')
        self.assertEqual(self.snapshot(), before)
        self.assertEqual(self.git('diff', '--name-only', 'HEAD^', 'HEAD').stdout.strip(), source.name)

    def test_path_limited_commit_does_not_desynchronize_index(self):
        self.issue.write_text(self.sample)
        self.git('add', SAMPLE)
        index = self.git('write-tree').stdout
        attempt = self.git('commit', '--quiet', '-m', 'Path only', '--', SAMPLE, check=False)
        self.assertNotEqual(attempt.returncode, 0)
        self.assertIn('without a path list', attempt.stderr)
        self.assertEqual(self.git('write-tree').stdout, index)
        self.assertEqual(self.snapshot(), self.baseline)

    def test_partial_output_edit_blocks_all_changes(self):
        self.issue.write_text(self.sample)
        target = self.repo / 'sitemap.xml'
        target.write_text(target.read_text() + '<!-- Staged -->\n')
        self.git('add', SAMPLE, target.name)
        target.write_text(target.read_text() + '<!-- Private edit -->\n')
        before = self.snapshot()
        index = self.git('write-tree').stdout
        attempt = self.git('commit', '--quiet', '-m', 'Partial', check=False)
        self.assertNotEqual(attempt.returncode, 0)
        self.assertIn('python3 scripts/build_newsletter.py', attempt.stderr)
        self.assertEqual(self.git('write-tree').stdout, index)
        self.assertEqual(self.snapshot(), before)

    def test_worktree_cannot_promote_staged_draft(self):
        self.issue.write_text(self.sample.replace('content="published"', 'content="draft"'))
        self.git('add', SAMPLE)
        self.issue.write_text(self.sample)
        attempt = self.git('commit', '--quiet', '-m', 'Draft', check=False)
        self.assertNotEqual(attempt.returncode, 0)
        self.assertIn('Missing published status', attempt.stderr)
        self.assertEqual(self.snapshot(), self.baseline)


if __name__ == '__main__':
    unittest.main()
