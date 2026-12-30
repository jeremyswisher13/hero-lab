# Public site

Run `python3 scripts/build_site.py` after editing the site and include the
regenerated files with your change. Use `python3 scripts/build_site.py --check`
to check for stale pages without writing. Use Python 3.10 or later.
Preview locally with `python3 scripts/preview.py` and open
[the homepage](http://127.0.0.1:8512/). Root-relative links need a web server.

- Edit the shared navigation and new-page footer in `scripts/site_layout.py`.
  The lab uses static HTML so visitors can follow these links even without scripts.
- Edit the sample trip in `app/index.html`. The build copies its itinerary to the
  homepage. Home styling lives in `app-feature.css`.
- Edit the homepage's HERO Summit card in `index.html` and `summit-feature.css`.
  Its artwork matches `/summit/`. The ridge may cover the blue edge of the lab
  logo, never the white ring. Keep Los Angeles and 2028 apart in the copy.
- Edit the investigator directory on the homepage and profile information in
  `scripts/build_profiles.py`. The profile builder reuses the directory
  portraits and checks that each image exists. Only list studies and papers with documented investigator credit.
- Maintain the library entries and filter values in `research/index.html`.
  Keep the study descriptions and dates consistent with `participate/index.html`.
  Run `node --test scripts/test_library.cjs` to verify search, filters and links.
- See [HERO Brief publication](HERO_BRIEF.md) for adding published web editions,
  testing automatic updates and optionally refreshing staged files on commit.
- Run `python3 scripts/check_site.py` to inspect links and section targets, and
  `python3 scripts/check_link_previews.py` to check the social preview manifest.

## Library and investigator page views

The library and eight named investigator pages count one page view per document
after permission. The routes and public titles are listed in `viewPages` in
`analytics.js`. Use the canonical path for each directory and its index file.
These pages do not register HERO click, film or form tracking. The participation
page has no analytics scripts. Keep new routes outside the list unless approved.

The library keeps search text in the browser. Its shareable filter parameters
stay out of the canonical page location sent to GA4. Keep Enhanced Measurement
off on the web stream, including history changes, site search and form events.
These automatic settings are independent of the site's manual page views.

Use the GA4 Pages and screens report with Page path and screen class to review
`/research/` and the eight `/team/` paths. Count these visits from deployment
onward. Approved campaign and referral rules continue to apply.

## Referral tracking

On eligible pages, the Google tag loads only after analytics consent. At tag
initialization HERO checks the referrer once if the landing query is valid and
contains no UTM parameters. The GA4 configuration and events share the same
fixed `page_referrer` for that page. Google assigns the traffic channel.

| Accepted HTTPS hosts | Fixed referral sent to GA4 |
| --- | --- |
| google.com, www.google.com | `https://www.google.com/` |
| instagram.com, www.instagram.com, m.instagram.com, l.instagram.com, lm.instagram.com | `https://www.instagram.com/` |
| ucla.edu, www.ucla.edu, profiles.ucla.edu, medschool.ucla.edu | `https://www.ucla.edu/` |

An unknown or internal site, a missing referrer, a malformed query, or an
explicit UTM parameter leaves the field empty. Approved campaign tags still
set their normal campaign fields. Never add a wildcard or forward a raw URL.
The referral does not populate MailerLite fields or HERO's signup storage.
The public privacy page describes these controls.

Run `python3 scripts/build_site.py` when changing analytics. It refreshes the
version on existing script references, including published web editions. It
does not add tracking to additional pages. Verify changes with
`node --test scripts/test_analytics.cjs` before release. These tests check
what HERO queues for Google and send no hits. After release, check real
visits in GA4 under Traffic acquisition, using Session source / medium.
Browser privacy controls and apps can suppress the source. Keep Search
Console clicks and consented sessions separate when comparing reports.

## Stylesheet bundles

Public website and newsletter copy must not use em dashes. Use periods,
commas, colons, or parentheses as appropriate. Run
`python3 scripts/check_public_copy.py` before publication. CI also scans
public text, including encoded punctuation in email links and metadata.
The embedded MailerLite form must be checked separately in its editor.

Run `node --test scripts/test_analytics.cjs` for offline analytics consent,
campaign attribution, and event privacy checks. The tests do not download the
Google tag or send analytics. Campaign attribution accepts only approved HERO
Brief links and maps their subjects to fixed labels after analytics consent.
Signup recruitment attribution and request stages use the same consent guards.
See [the signup measurement operator notes](../HERO_BRIEF_SIGNUP_MEASUREMENT.md)
for approved URLs, the native source field, and reporting limits.

Run `node --test scripts/test_newsletter.cjs` for offline checks of newsletter
email validation, consent, provider readiness, and errors. The tests execute
the production script against a small DOM fixture and never send a signup.
They do not verify email delivery or the provider's accepted address formats.

The homepage, formulation study, magnesium evidence page, and wearables
evidence page load one CSS bundle each. The original
stylesheets remain the editing sources and retain their exact cascade order.
The bundle files stay in the site root so relative asset URLs still resolve.

After editing any source in `build_styles.py`, run:

```sh
python3 scripts/build_styles.py
python3 scripts/build_styles.py --check
```

Commit the generated CSS files and the updated HTML cache keys. Do not edit
`home-bundle.css`, `study-bundle.css`, `magnesium-bundle.css`,
`wearables-bundle.css`, or `publication-bundle.css` directly. Other pages use
the original stylesheets.
The existing styles workflow checks all committed bundles.

`magnesium-evidence.css` and `wearables-evidence.css` preserve the page styles
previously embedded inline. Each evidence bundle keeps the original order:
font declarations, `styles.css`, page-specific styles, then the existing
override stylesheets. `evidence-footer.css` gives the footer's semantic `h2`
headings the same appearance as the former `h4` headings. Do not move page
styles after their overrides when changing the bundle source lists.

`fonts.css` preserves the Inter declarations returned by Google Fonts on
September 7, 2026 for the existing `400;500;600;700;800;900&display=swap` request,
using an Android Chrome 151 user agent. It retains the same font URLs, weights,
unicode ranges, and swap behavior, removing the external CSS request. Font
binaries continue to be served by fonts.gstatic.com. No font binaries are
copied into this repository. Source request:
https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap


# Responsive photograph copies

The homepage and AMSSM magnesium gallery use smaller WebP copies selected
with `srcset` and layout-specific `sizes`. Original photographs remain in
place. Every derivative is encoded directly from its original, without
cropping, at quality 80 and method 6; embedded metadata is stripped.

To rebuild the 33 copies, install libwebp 1.6.0 (`cwebp`) and run:

```sh
python3 scripts/build_responsive_images.py
python3 scripts/build_responsive_images.py --check
```

Commit the generated `*-optimized.webp` files and
`scripts/responsive-images.json` with any source update. The manifest records
source and output hashes, dimensions, and byte sizes. The check requires only
Python 3 and verifies the committed assets without re-encoding them. New
image filenames keep cached original copies from masking the update.

The three standalone publication summaries share `publication-bundle.css`. Its source order is fonts, base styles, premium styles, publication styles, research navigation, evidence footer, and analytics consent. The bundle builder updates all three HTML cache keys together.
