"""Build static HERO Lab profiles with python3 scripts/build_profiles.py [--check].

The directory supplies the lab roles. Institutional profiles are linked on
each page. Study credits below come from the linked investigator lists and
registry. Journal bylines come from the full article metadata on this site.
"""
import argparse
from dataclasses import dataclass
from html import escape
import json
from pathlib import Path
import re

from site_layout import asset, render_page

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://' + (ROOT / 'CNAME').read_text().strip()
ART = BASE + '/images/social/lab-20261106.png'
ALT = 'Editorial illustration of intertwined waveform arcs for HERO Lab sports medicine research.'


@dataclass(frozen=True)
class Profile:
    name: str
    credentials: str
    role: str
    institution: str
    appointment: str
    interests: str
    background: str
    links: dict
    height: int
    byline: str = ''  # Only needed if journal bylines include middle initials.

    @property
    def slug(self):
        return self.name.lower().replace(' ', '-')


PROFILES = (
    Profile(
        'Jeremy Swisher', 'MD', 'Principal Investigator', 'UCLA',
        'Health Sciences Assistant Clinical Professor, Department of Orthopaedic Surgery',
        'Dr. Swisher studies concussion recovery, injury prevention and how wearable devices capture changes in athletes’ physiology.',
        'He cares for UCLA women’s volleyball and swimming and diving athletes. In the clinic, he uses ultrasound to evaluate and treat sports injuries.',
        {'UCLA Health': 'https://www.uclahealth.org/providers/jeremy-swisher',
         'UCLA Athletics': 'https://uclabruins.com/staff/dr-jeremy-swisher'}, 1049,
    ),
    Profile(
        'Joshua Goldman', 'MD, MBA', 'Principal Investigator', 'UCLA',
        'Associate Clinical Professor, Departments of Family Medicine and Orthopaedic Surgery',
        'Dr. Goldman studies sleep and athletic performance, youth sports and concussion recovery.',
        'He directs UCLA’s Primary Care Sports Medicine Fellowship and serves as associate director of the Steve Tisch BrainSPORT Program. He is a team physician for UCLA beach volleyball and the Los Angeles Chargers.',
        {'UCLA Health': 'https://www.uclahealth.org/providers/joshua-goldman',
         'UCLA Athletics': 'https://uclabruins.com/staff/dr-joshua-goldman'}, 1049, 'Joshua T. Goldman',
    ),
    Profile(
        'Kimberly Burbank', 'MD', 'Principal Investigator', 'UCLA',
        'Assistant Clinical Professor, Department of Orthopaedic Surgery',
        'Dr. Burbank studies sleep, recovery and performance in competitive athletes. Her clinical interests include concussion and overuse injuries.',
        'A former Division I soccer player, she serves as an assistant team physician for UCLA track and field. She presented the lab’s magnesium L-threonate pilot trial in Seattle in 2026.',
        {'UCLA Health': 'https://www.uclahealth.org/providers/kimberly-burbank',
         'UCLA Athletics': 'https://uclabruins.com/staff/dr-kimberly-burbank'}, 1049,
    ),
    Profile(
        'Brian Donohoe', 'MD', 'Co-Investigator', 'UCLA',
        'Health Sciences Assistant Clinical Professor, Department of Family Medicine',
        'Dr. Donohoe studies sleep in college athletes and how travel can disrupt recovery. His clinical specialty is musculoskeletal ultrasound.',
        'He played NCAA water polo at UC San Diego before training in family medicine and sports medicine at UCLA.',
        {'UCLA Health': 'https://www.uclahealth.org/providers/brian-donohoe',
         'UCLA Profiles': 'https://profiles.ucla.edu/brian.donohoe'}, 1048,
    ),
    Profile(
        'Calvin Duffaut', 'MD', 'Co-Investigator', 'UCLA',
        'Associate Clinical Professor, Departments of Family Medicine and Orthopaedic Surgery',
        'Dr. Duffaut studies sleep, athletic performance and mental health in college athletes.',
        'He trained in both internal medicine and pediatrics. He is a team physician for UCLA men’s basketball, the Los Angeles Sparks and USA Basketball.',
        {'UCLA Health': 'https://www.uclahealth.org/providers/calvin-duffaut',
         'UCLA Athletics': 'https://uclabruins.com/staff/dr-cj-duffaut'}, 1048,
    ),
    Profile(
        'Nelson Boland', 'MD', 'Co-Investigator', 'UCLA',
        'Sports Medicine and Family Medicine Physician, UCLA Health Malibu',
        'Dr. Boland studies sleep and athletic performance in college athletes and injury risk in young distance runners.',
        'He treats joint and tendon injuries without surgery and uses musculoskeletal ultrasound in his practice. During his UCLA fellowship, he cared for baseball, tennis and golf teams.',
        {'UCLA Health': 'https://www.uclahealth.org/providers/nelson-boland'}, 1048, 'Nelson F. Boland',
    ),
    Profile(
        'Nicolas Hatamiya', 'DO', 'Collaborating Investigator', 'UCSF',
        'Associate Professor, Department of Orthopaedic Surgery',
        'Dr. Hatamiya studies how wearable devices can track athlete health. His work also spans travel fatigue, youth sports safety and ultrasound.',
        'He directs UCSF’s Primary Care Sports Medicine Fellowship and completed his own sports medicine fellowship at UCLA.',
        {'UCSF Health': 'https://www.ucsfhealth.org/providers/nicolas-hatamiya'}, 932,
    ),
    Profile(
        'Jeremy Vail', 'PT, SCS, OCS', 'Director of Rehabilitation', 'UCLA Athletics',
        'Physical Therapist and Board-Certified Sports and Orthopedic Clinical Specialist',
        'Jeremy Vail directs rehabilitation at UCLA Athletics. He works with athletes on injury prevention, performance testing and return to play.',
        'His research with the team includes sleep in college athletes, recovery after training and resistance exercise during concussion rehabilitation.',
        {'UCLA Athletics': 'https://uclabruins.com/staff/jeremy-vail'}, 1049,
    ),
)


@dataclass(frozen=True)
class Study:
    path: str
    title: str
    context: str
    caveat: str
    roles: dict
    registry: str = ''


# Preserve lab leadership, trial roles, presentation credits and publication
# authorship separately. Inclusion in the lab alone never implies a credit.
STUDIES = (
    Study(
        '/magnesium-formulation-study.html', 'Comparing magnesium formulations for sleep',
        'Three-group trial',
        'The team plans a spring 2027 cohort to compare magnesium glycinate, magnesium L-threonate and placebo. Results are pending.',
        {'jeremy-swisher': 'Principal investigator', 'joshua-goldman': 'Study director'},
        'NCT07640685',
    ),
    Study(
        '/concussion.html#hero-concussion', 'Tracking recovery after concussion',
        'Prospective study',
        'The study compares wearable measurements and eye movement tests with clinical milestones. No results are available yet.',
        {'joshua-goldman': 'Principal investigator'},
    ),
    Study(
        '/mgt-amssm-2026.html', 'Magnesium L-threonate in college athletes',
        'AMSSM 2026 poster',
        'The original pilot trial examined sleep and recovery. The poster findings are preliminary and the analysis remains under review.',
        {'kimberly-burbank': 'Presenting author', 'jeremy-swisher': 'Principal investigator',
         'joshua-goldman': 'Principal investigator', 'brian-donohoe': 'Co-investigator',
         'calvin-duffaut': 'Co-investigator', 'nelson-boland': 'Co-investigator',
         'nicolas-hatamiya': 'Collaborating investigator', 'jeremy-vail': 'Co-investigator'},
        'NCT07015047',
    ),
    Study(
        '/concussion-amssm-2026.html', 'Early resistance exercise after concussion',
        'AMSSM 2026 presentation',
        'This preliminary study followed 11 athletes without a comparison group. It cannot show whether exercise sped up recovery.',
        {'jeremy-swisher': 'Coauthor', 'jeremy-vail': 'Coauthor', 'joshua-goldman': 'Senior author'},
    ),
    Study(
        '/cwi-amssm-2025.html', 'Cold water immersion and recovery after training',
        'AMSSM 2025 presentation',
        'The preliminary presentation covered 37 athletes. The registry reports a larger group, and researchers still need to reconcile its results with the manuscript.',
        {'jeremy-swisher': 'First and presenting author', 'joshua-goldman': 'Senior author and principal investigator',
         'brian-donohoe': 'Coauthor', 'calvin-duffaut': 'Coauthor', 'nelson-boland': 'Coauthor',
         'nicolas-hatamiya': 'Coauthor', 'jeremy-vail': 'Coauthor'},
        'NCT06565468',
    ),
)


def publications():
    """Use the full journal bylines checked against PubMed, including initials."""
    for path in ('sleep-extension-2026.html', 'athlete-travel-2026.html', 'collegiate-athlete-sleep-2024.html'):
        source = (ROOT / path).read_text()
        scripts = re.findall(r'<script type="application/ld\+json">(.*?)</script>', source, re.S)
        article, = (node for script in scripts for node in json.loads(script).get('@graph', [])
                    if node.get('@type') == 'ScholarlyArticle')
        yield '/' + path, article


def portrait(slug, width):
    """Use the same three responsive portrait sizes as the team directory."""
    suffix = f'-{width}' if width != 600 else ''
    optimized = f'/images/team-2026/{slug}-{width}-optimized.webp'
    source = optimized if (ROOT / optimized[1:]).is_file() else f'/images/team-2026/{slug}{suffix}.webp'
    if not (ROOT / source[1:]).is_file():
        raise FileNotFoundError(source)
    return source


def external_link(text, url):
    return f'<a href="{escape(url)}">{escape(text)} <span aria-hidden="true">↗</span></a>'


def entry(path, title, credit, detail='', source=''):
    note = f'\n          <p class="profile-note">{escape(detail)}</p>' if detail else ''
    link = f' · {source}' if source else ''
    return f'''        <li>
          <p class="profile-credit">{escape(credit)}{link}</p>
          <h3><a href="{escape(path)}">{escape(title)} <span aria-hidden="true">→</span></a></h3>{note}
        </li>'''


def section(heading, items):
    if not items:
        return ''
    return f'''    <section class="profile-work">
      <h2>{heading}</h2>
      <ul>
{chr(10).join(items)}
      </ul>
    </section>'''


def profile_html(person, articles):
    slug = person.slug
    full_name = f'{person.name}, {person.credentials}'
    title = escape(full_name + ' | HERO Lab')
    url = f'{BASE}/team/{slug}/'
    description = escape(person.interests)
    image = portrait(slug, 600)
    srcset = ', '.join(f'{portrait(slug, w)} {w}w' for w in (360, 480, 600))
    links = [external_link(label, target) for label, target in person.links.items()]
    first, last = person.name.split()
    query = 'Goldman+JT' if slug == 'joshua-goldman' else f'{last}+{first}'
    links.append(external_link('PubMed search', f'https://pubmed.ncbi.nlm.nih.gov/?term={query}%5BAuthor%5D'))

    link_list = '\n            '.join(links)
    studies = []
    for study in STUDIES:
        if slug not in study.roles:
            continue
        source = ''
        if study.registry:
            source = external_link(study.registry, f'https://clinicaltrials.gov/study/{study.registry}')
        credit = f'{study.roles[slug]} · {study.context}'
        studies.append(entry(study.path, study.title, credit, study.caveat, source))

    papers = []
    for path, article in articles:
        authors = [a['name'] for a in article['author']]
        byline = person.byline or person.name
        if byline in authors:
            role = 'First author' if byline == authors[0] else 'Coauthor'
            credit = f"{role} · {article['isPartOf']['name']} · {article['datePublished'][:4]}"
            papers.append(entry(path, article['headline'], credit))

    schema = {
        '@context': 'https://schema.org', '@type': 'ProfilePage', 'url': url,
        'name': f'{full_name} | HERO Lab', 'isPartOf': {'@id': BASE + '/#website'},
        'mainEntity': {
            '@type': 'Person', '@id': BASE + '/#person-' + slug, 'url': url,
            'name': person.name, 'honorificSuffix': person.credentials,
            'jobTitle': person.role, 'description': person.interests,
            'affiliation': {'@type': 'Organization', 'name': person.institution},
            'memberOf': {'@id': BASE + '/#organization'}, 'image': BASE + image,
            'sameAs': list(person.links.values()),
        },
    }
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="referrer" content="no-referrer">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <link rel="canonical" href="{url}">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="/fonts.css">
  <link rel="stylesheet" href="{asset('team/profile.css')}">
  <link rel="icon" type="image/png" sizes="32x32" href="/images/favicon-32x32.png">
  <link rel="icon" type="image/png" sizes="16x16" href="/images/favicon-16x16.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/images/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <meta name="theme-color" content="#1a7a8a">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{description}">
  <meta property="og:image" content="{ART}">
  <meta property="og:image:secure_url" content="{ART}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="{ALT}">
  <meta property="og:url" content="{url}">
  <meta property="og:type" content="profile">
  <meta property="og:site_name" content="HERO Lab Sports Medicine">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{title}">
  <meta name="twitter:description" content="{description}">
  <meta name="twitter:image" content="{ART}">
  <meta name="twitter:image:alt" content="{ALT}">
  <script type="application/ld+json">
{json.dumps(schema, indent=2, ensure_ascii=False)}
  </script>
</head>
<body>
<!-- LAB_NAV -->
<main id="main-content" tabindex="-1" class="profile">
  <header class="profile-header">
    <div class="profile-wrap">
      <a class="profile-back" href="/#team"><span aria-hidden="true">←</span> All team members</a>
      <div class="profile-grid">
        <img class="profile-photo" src="{image}" srcset="{srcset}"
          sizes="(max-width: 40rem) 28vw, (max-width: 70rem) 30vw, 336px"
          width="600" height="{person.height}" alt="{escape(full_name)}" fetchpriority="high" decoding="async">
        <div class="profile-identity">
          <p class="profile-role">{escape(person.role)} · {escape(person.institution)}</p>
          <h1>{escape(person.name)}, <span>{escape(person.credentials)}</span></h1>
        </div>
        <div class="profile-about">
          <p class="profile-appointment">{escape(person.appointment)}</p>
          <p>{description} {escape(person.background)}</p>
          <div class="profile-links">
            {link_list}
          </div>
        </div>
      </div>
    </div>
  </header>
  <div class="profile-wrap profile-research">
{section('HERO Lab studies', studies)}
{section('Selected publications', papers)}
    <a class="profile-library" href="/research/">Explore the research library <span aria-hidden="true">→</span></a>
  </div>
</main>
<!-- LAB_FOOTER -->
</body>
</html>
'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Report outdated profiles without writing files.')
    args = parser.parse_args()
    articles = list(publications())
    stale = []
    for person in PROFILES:
        path = f'team/{person.slug}/index.html'
        target = ROOT / path
        html = render_page(profile_html(person, articles), path, view_only=True)
        if not target.is_file() or html != target.read_text():
            if args.check:
                stale.append(path)
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(html)
    if stale:
        raise SystemExit('Run python3 scripts/build_profiles.py to update ' + ', '.join(stale))
    print(f'{len(PROFILES)} investigator profiles up to date.')


if __name__ == '__main__':
    main()
