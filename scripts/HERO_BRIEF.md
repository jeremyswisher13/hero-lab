# Publish a HERO Brief web edition

The published web editions are the issue list. The site build reads them newest
first and updates the homepage, newsletter preview and FAQ, five evidence guides,
archive cards and structured data, and issue URLs in the sitemap. All links work
without JavaScript.

1. Keep drafts outside the public site. After confirming the email was sent,
   add the public web edition at the site root as `hero-brief-YYYY-MM-DD.html`.
   Follow the [November edition](../hero-brief-2026-11-10.html) markup, including
   the full-width subscribe button before the greeting. Give it a new issue number.
2. Add `<meta name="hero-brief-status" content="published">` to the head. Use
   `index,follow`, matching canonical and Article URLs, and the same send date
   in the filename, `article:published_time`, Article `datePublished`, and visible
   Sent line. The build rejects future dates in Los Angeles. The marker records
   editorial confirmation. The build never contacts MailerLite.
3. Supply the Article JSON-LD `headline` and `description`. A plain-text `abstract`
   can replace the description in the signup preview. A `keywords` array supplies
   optional topic tags. Leave `hero-brief-legacy.json` unchanged. It preserves
   archive copy for the two original editions, which predate the status marker.
4. For approved public analytics, add the edition's exact path and fixed public
   label to `pages` in [analytics.js](../analytics.js). Keep the shared consent
   assets and footer preferences. Review any campaign labels separately. The
   newsletter build never enables analytics on a new path.
5. Run the [site build](README.md), review the social preview and include the
   refreshed pages with the edition. Run `node --test scripts/test_analytics.cjs`
   to check each web edition's consent controls, refusal and canonical page view.

For an isolated refresh run `python3 scripts/build_newsletter.py`. Add `--check`
to detect stale output without writing. Run `python3 scripts/test_build_newsletter.py`
to rehearse an issue addition and removal in a temporary site. Run
`python3 scripts/check_public_copy.py` before release.

## Optional automatic refresh on commit

In a publishing clone with no other hooks, opt in once with
`git config --local core.hooksPath .githooks`. This setting applies to every
linked worktree in that clone. If you already use hooks, invoke
`python3 -B scripts/refresh_staged_brief.py` from your existing pre-commit hook
and propagate its exit status.

Stage a new, edited or removed web edition and run `git commit` without a path
list. The hook builds from a temporary checkout of staged site files. It adds
only the generated changes to the same commit. Untracked editions and unstaged
edits to issue sources stay out. If any affected page has unstaged edits,
Git stops before updating the pages. Reconcile those edits, then retry or
run `python3 scripts/build_newsletter.py` and review and stage the results.

Run `python3 scripts/test_staged_brief.py` to exercise the hook in temporary
repositories. To undo the opt-in setting, run
`git config --local --unset core.hooksPath`.
