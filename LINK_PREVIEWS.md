# Website link previews

The public pages in `scripts/link-previews.json` use static Open Graph and Twitter
metadata, short page-specific titles and versioned preview images. Each PNG is
1200 by 630 pixels. Apple touch icons provide a fallback.

The Summit card uses the HERO Summit logo and the lab bolt over a ridge. Keep
Los Angeles and 2028 apart on the card. January 2028 is planned.
Keep the timing qualified and point readers to the interest list until the
organizers confirm dates and registration.

## HERO Brief issues

Give each published edition a web title and description that name its main
topic. Keep the original email, article headline, sent date and editorial copy
intact. The signup page and archive index use the general HERO Brief artwork.
Each issue has its own card with a topic, issue number and full send date.

| Web edition | Topic | Illustration |
| --- | --- | --- |
| [October 13, 2026](hero-brief-2026-10-13.html) | Magnesium and sleep | Capsule |
| [November 10, 2026](hero-brief-2026-11-10.html) | A 10-hour sleep goal | Moon and waves |
| [December 8, 2026](hero-brief-2026-12-08.html) | Holiday travel and jet lag | Globe and flight path |

For the next issue, use `images/social/source/brief-YYYY-MM-DD.svg` with the
send date and give its PNG a separate render date, as in
`brief-2026-11-10-20261225.png`. Update the manifest, both social titles,
descriptions and image alt texts, all social image URLs and the Article JSON-LD
`image` field. Keep the canonical URL unchanged. Review the card at thumbnail
size and confirm the date and subject are legible.

## Edit and render

Edit the native SVGs in `images/social/source/`. The Summit lettering uses
Fraunces and Inter.
The issue cards use Inter and Instrument Serif from the site. Convert the
lettering to paths and keep the SVG title, description and path labels in sync.
The renderer uses no system fonts. Use a new dated PNG filename when revising
published artwork, then update its HTML metadata and manifest entry together.

Install the pinned renderer outside the repository and run these commands.

```sh
npm install --prefix /tmp/hero-preview-renderer --no-audit --no-fund @resvg/resvg-js@2.6.2
NODE_PATH=/tmp/hero-preview-renderer/node_modules node scripts/build_social_images.cjs
python3 scripts/check_link_previews.py
python3 scripts/check_public_copy.py
```

Commit the SVGs and rendered PNGs together. CI reads image dimensions and
validates the metadata without network access or rendering packages.

## Release verification

After deployment, check that the public HTML and images match the release. On
macOS, Apple's `LPMetadataProvider` can fetch the page title and preview image
without sending an iMessage. Previously sent messages may retain cached images.

Share the [main website](https://herolabsportsmedicine.com/), the
[Summit interest list](https://herolabsportsmedicine.com/summit/), the
[HERO Brief signup page](https://herolabsportsmedicine.com/newsletter.html)
or the specific study, evidence page or web edition.

Google controls the preview of direct Google Form and Google Sheet links. Their
metadata is separate from the website. Share the Summit page for the HERO Summit
preview. Keep private response-sheet links for authorized users.

The noindex newsletter preview and historical generic image remain unchanged.

See [Apple TN3156, Create rich previews for Messages](https://developer.apple.com/documentation/technotes/tn3156-create-rich-previews-for-messages).
