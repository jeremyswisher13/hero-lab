/* Optional HERO public-site analytics. Google loads only after consent.
 * Custom event values come from the constants below. See privacy.html.
 */
(function () {
  'use strict';

  var config = window.HERO_ANALYTICS_CONFIG;
  if (!config || config.enabled !== true || window.__heroAnalyticsStarted) return;
  if (typeof config.measurementId !== 'string' || !/^G-[A-Z0-9]{6,16}$/.test(config.measurementId)) return;

  var hosts = ['herolabsportsmedicine.com', 'www.herolabsportsmedicine.com'];
  var pages = {
    '/': ['home', 'HERO Lab home'],
    '/index.html': ['home', 'HERO Lab home'],
    '/magnesium-formulation-study.html': ['magnesium-formulation-study', 'Magnesium formulation study'],
    '/magnesium.html': ['magnesium', 'Magnesium and sleep evidence'],
    '/cold-water-immersion.html': ['cold-water-immersion', 'Cold water immersion evidence'],
    '/concussion.html': ['concussion', 'Concussion evidence'],
    '/wearables.html': ['wearables', 'Wearable technology evidence'],
    '/travel-circadian.html': ['travel-circadian', 'Athlete travel and circadian evidence'],
    '/sleep-extension-2026.html': ['sleep-extension-2026', 'Sleep extension in collegiate athletes'],
    '/athlete-travel-2026.html': ['athlete-travel-2026', 'Optimizing athlete travel for performance'],
    '/collegiate-athlete-sleep-2024.html': ['collegiate-athlete-sleep-2024', 'Baseline sleep in collegiate athletes'],
    '/cwi-amssm-2025.html': ['cwi-amssm-2025', 'Cold water immersion AMSSM 2025'],
    '/mgt-amssm-2026.html': ['mgt-amssm-2026', 'MgT athlete trial results'],
    '/concussion-amssm-2026.html': ['concussion-amssm-2026', 'Early resistance exercise in concussion'],
    '/press.html': ['press', 'HERO Lab press and media'],
    '/faq.html': ['faq', 'HERO Lab frequently asked questions'],
    '/newsletter.html': ['newsletter', 'The HERO Brief newsletter'],
    '/newsletter-archive.html': ['newsletter-archive', 'The HERO Brief archive'],
    '/hero-brief-2026-10-13.html': ['hero-brief-2026-10', 'The HERO Brief October 2026'],
    '/hero-brief-2026-11-10.html': ['hero-brief-2026-11', 'The HERO Brief November 2026'],
    '/hero-brief-2026-12-08.html': ['hero-brief-2026-12', 'The HERO Brief December 2026'],
    '/resources/': ['resources', 'HERO Lab free checklists'],
    '/app/': ['app', 'HERO app overview'],
    '/summit/': ['summit', 'HERO Summit 2028']
  };
  pages['/resources/index.html'] = pages['/resources/'];
  pages['/app/index.html'] = pages['/app/'];
  pages['/summit/index.html'] = pages['/summit/'];
  // These public pages report just a canonical page view. Keep the list
  // explicit so participant pages and new routes stay excluded by default.
  var viewPages = {
    '/learn/recovery-scores/': ['recovery-scores', 'Understanding recovery scores'],
    '/learn/wearable-sleep-tracking/': ['sleep-trackers', 'Comparing wearable sleep trackers'],
    '/research/': ['research-library', 'HERO Lab research library'],
    '/team/jeremy-swisher/': ['team-jeremy-swisher', 'Jeremy Swisher | HERO Lab'],
    '/team/joshua-goldman/': ['team-joshua-goldman', 'Joshua Goldman | HERO Lab'],
    '/team/kimberly-burbank/': ['team-kimberly-burbank', 'Kimberly Burbank | HERO Lab'],
    '/team/brian-donohoe/': ['team-brian-donohoe', 'Brian Donohoe | HERO Lab'],
    '/team/calvin-duffaut/': ['team-calvin-duffaut', 'Calvin Duffaut | HERO Lab'],
    '/team/nelson-boland/': ['team-nelson-boland', 'Nelson Boland | HERO Lab'],
    '/team/nicolas-hatamiya/': ['team-nicolas-hatamiya', 'Nicolas Hatamiya | HERO Lab'],
    '/team/jeremy-vail/': ['team-jeremy-vail', 'Jeremy Vail | HERO Lab']
  };
  var summitInterestForm = 'https://docs.google.com/forms/d/e/1FAIpQLScW73wTo-y7QrfkWksfaBFM2bTVXdXcJMDpBX958PjF4515jA/viewform';
  var marketingEvents = {
    'app-store': 'hero_app_store_click',
    'app-web': 'hero_app_web_click',
    'app-sample': 'hero_app_sample_click',
    'app-overview': 'hero_app_overview_click',
    'summit-link': 'hero_summit_click'
  };
  var marketingPlacements = ['header', 'hero', 'body', 'sample', 'footer', 'nav', 'banner'];
  // Accept only these public subjects and MailerLite's exact campaign labels.
  var newsletterCampaigns = {
    'The HERO Brief: What helps recovery?': 'hero_brief_2026_10',
    'The HERO Brief What helps recovery': 'hero_brief_2026_10',
    'The HERO Brief What helps recovery ': 'hero_brief_2026_10',
    'The HERO Brief: More sleep, smarter fueling': 'hero_brief_2026_11',
    'The HERO Brief More sleep smarter fueling': 'hero_brief_2026_11',
    'The HERO Brief: More sleep, smarter recovery': 'hero_brief_2026_11',
    'The HERO Brief More sleep smarter recovery': 'hero_brief_2026_11',
    'The HERO Brief: Travel well this holiday season': 'hero_brief_2026_12',
    'The HERO Brief Travel well this holiday season': 'hero_brief_2026_12'
  };
  // These constants are the only recruitment values that can leave this page.
  var signupSources = [
    ['instagram', 'social', 'story', 'instagram_story'],
    ['instagram', 'social', 'bio', 'instagram_bio'],
    ['email', 'signature', 'signature', 'email_signature'],
    ['event', 'qr', 'talk', 'event_talk'],
    ['event', 'qr', 'print', 'event_print']
  ];
  // Internal link placement is separate from external acquisition evidence.
  var signupPlacements = [
    'home_hero', 'home_nav', 'home_section', 'home_footer',
    'wearables_nav', 'wearables_inline', 'wearables_footer',
    'magnesium_nav', 'magnesium_inline', 'magnesium_footer',
    'cwi_nav', 'cwi_inline', 'cwi_footer',
    'concussion_nav', 'concussion_inline', 'concussion_footer',
    'travel_nav', 'travel_inline', 'travel_footer',
    'archive_nav', 'archive_body', 'archive_footer',
    'issue_nav', 'issue_body', 'issue_footer',
    'resources_body', 'sleep_trackers_body', 'recovery_scores_body',
    'sleep_extension_nav', 'sleep_extension_inline', 'sleep_extension_footer',
    'athlete_travel_nav', 'athlete_travel_inline', 'athlete_travel_footer',
    'collegiate_sleep_nav', 'collegiate_sleep_inline', 'collegiate_sleep_footer'
  ];
  var clicks = {
    'study-cta': {
      'nav-participate': 'Navigation participation link',
      'banner-study': 'Study announcement link',
      'hero-study': 'Home study link',
      'study-timeline': 'Study timeline link',
      'study-outcomes': 'Study outcomes link',
      'study-explore': 'Explore study link',
      'study-participate': 'Study participation section link',
      'contact-study': 'Contact section study link',
      'evidence-participate': 'Evidence page participation link'
    },
    inquiry: {
      'study-participation': 'Study participation inquiry click',
      'athlete-participation': 'Athlete participation inquiry click',
      'concussion-participation': 'Concussion research inquiry click',
      'research-collaboration': 'Research collaboration inquiry click',
      partnership: 'Partnership inquiry click'
    },
    download: {
      'study-film-web': 'Website film download click',
      'study-film-vertical': 'Vertical film download click'
    },
    'newsletter-cta': {
      newsletter_repeat: 'Newsletter page signup link'
    },
    'publication-source': {
      'sleep-extension-2026': 'Sleep extension publication source',
      'athlete-travel-2026': 'Athlete travel publication source',
      'collegiate-athlete-sleep-2024': 'Collegiate athlete sleep publication source'
    }
  };
  signupPlacements.forEach(function (placement) {
    clicks['newsletter-cta'][placement] = 'Newsletter signup link: ' + placement;
  });
  var films = {
    'app-reel': 'HERO app reel',
    'study-film-web': 'Website study film',
    'study-film-vertical': 'Vertical study film'
  };
  var has = function (obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); };
  var initialPath = window.location.pathname;
  var pageOpenedAt = Date.now();
  var pagePath = initialPath.replace(/\/index\.html$/, '/');
  var viewOnly = has(viewPages, pagePath);
  if (!viewOnly && !has(pages, initialPath)) return;
  var page = viewOnly ? viewPages[pagePath] : pages[initialPath];
  var appOverview = pagePath === '/app/';
  var signupSessionKey = 'hero-signup-source-v1';
  var signupSessionLifetime = 30 * 60 * 1000;

  function clearSignupSession() {
    try { window.sessionStorage.removeItem(signupSessionKey); } catch (_) {}
  }

  function permitted() {
    var nav = window.navigator;
    var dnt = [nav.doNotTrack, window.doNotTrack, nav.msDoNotTrack];
    return config.enabled === true && window.location.protocol === 'https:' &&
      hosts.indexOf(window.location.hostname) !== -1 && !window.location.port &&
      window.location.pathname === initialPath && window.top === window.self &&
      !nav.webdriver && nav.globalPrivacyControl !== true &&
      !dnt.some(function (value) { return value === '1' || value === 'yes'; }) &&
      !document.prerendering && document.visibilityState !== 'prerender';
  }
  if (!permitted()) { clearSignupSession(); return; }
  window.__heroAnalyticsStarted = true;
  var seen = Object.create(null);
  var consentKey = 'hero-analytics-consent-v1';
  var choiceExpires = 0;
  var consentEpoch = 0;
  var choice = readChoice();
  var loaded = false;
  var loading = false;
  var active = false;
  var campaignDefaults = {campaign_id: '', campaign_name: '', campaign_source: '', campaign_medium: '', campaign_term: '', campaign_content: ''};
  var campaign = campaignDefaults;
  var pageReferrer = '';
  var signupContext = null;
  var landingAttributionEvaluated = false;
  var consentGeneration = 0;
  var preferencesOpener = null;
  var expiry = 180 * 24 * 60 * 60 * 1000;
  var disableKey = 'ga-disable-' + config.measurementId;
  window[disableKey] = true;

  function readChoice() {
    choiceExpires = 0;
    consentEpoch = 0;
    try {
      var saved = JSON.parse(window.localStorage.getItem(consentKey));
      if (saved && (saved.choice === 'granted' || saved.choice === 'denied') &&
          Number.isFinite(saved.expires) && saved.expires > Date.now()) {
        choiceExpires = saved.expires;
        consentEpoch = saved.expires;
        return saved.choice;
      }
    } catch (_) { /* Storage is optional; no stored choice means no analytics. */ }
    return '';
  }
  function consented() { return choice === 'granted' && choiceExpires > Date.now(); }
  function gtag() { window.dataLayer.push(arguments); }
  // Only the GA tag uses this value. Never pass through a raw URL, store it
  // in the tab's signup attribution or infer a campaign from a referring host.
  function approvedReferrer(context) {
    if (!context.validQuery || context.explicitUtm) return '';
    try {
      var raw = document.referrer;
      // Match the whole HTTPS authority before the path. Reject userinfo,
      // nonstandard ports, encoded hosts and URL parser normalization tricks.
      if (typeof raw !== 'string' || /[\s\\]/.test(raw)) return '';
      var authority = /^https:\/\/([a-z0-9.-]+)(?::443)?(?:[/?#]|$)/i.exec(raw);
      if (!authority) return '';
      switch (authority[1].toLowerCase()) {
        case 'google.com':
        case 'www.google.com':
          return 'https://www.google.com/';
        case 'instagram.com':
        case 'www.instagram.com':
        case 'm.instagram.com':
        case 'l.instagram.com':
        case 'lm.instagram.com':
          return 'https://www.instagram.com/';
        case 'ucla.edu':
        case 'www.ucla.edu':
        case 'profiles.ucla.edu':
        case 'medschool.ucla.edu':
          return 'https://www.ucla.edu/';
      }
    } catch (_) { /* Browsers may withhold the referrer. */ }
    return '';
  }
  function campaignContext() {
    // Read only after consent. Subjects identify approved public campaigns;
    // only fixed labels below reach Google, never any query value or date.
    try {
      var query = window.location.search;
      if (typeof query !== 'string' || query.length > 8192) return emptyContext();
      // URLSearchParams alone tolerates malformed encodings. Fail closed.
      decodeURIComponent(query.replace(/\+/g, ' '));
      var params = new URLSearchParams(query);
      var context = emptyContext();
      context.validQuery = true;
      params.forEach(function (_, key) { if (/^utm_/i.test(key)) context.explicitUtm = true; });
      if (initialPath === '/newsletter.html' && params.getAll('hero_signup_placement').length === 1 &&
          signupPlacements.indexOf(params.get('hero_signup_placement')) !== -1) {
        context.placement = params.get('hero_signup_placement');
      }
      var keys = ['utm_source', 'utm_medium', 'utm_campaign'];
      if (keys.some(function (key) { return params.getAll(key).length !== 1; })) return context;
      if (params.get('utm_campaign') === 'hero_brief_signup') {
        if (params.getAll('utm_content').length !== 1) return context;
        var approved = signupSources.find(function (tuple) {
          return params.get('utm_source') === tuple[0] && params.get('utm_medium') === tuple[1] && params.get('utm_content') === tuple[2];
        });
        if (!approved) return context;
        context.source = approved[3];
        context.campaign = {
          campaign_id: 'hero_brief_signup', campaign_name: 'hero_brief_signup',
          campaign_source: approved[0], campaign_medium: approved[1],
          campaign_term: '', campaign_content: approved[2]
        };
        return context;
      }
      if (params.get('utm_source') !== 'newsletter' || params.get('utm_medium') !== 'email') return context;
      var subject = params.get('utm_campaign');
      if (!has(newsletterCampaigns, subject)) return context;
      context.campaign = {
        campaign_id: newsletterCampaigns[subject], campaign_name: newsletterCampaigns[subject],
        campaign_source: 'newsletter', campaign_medium: 'email',
        campaign_term: '', campaign_content: ''
      };
      return context;
    } catch (_) { return emptyContext(); }
  }
  function emptyContext() {
    return {source: 'not_recorded', placement: 'not_recorded', campaign: campaignDefaults,
      validQuery: false, explicitUtm: false, sourceExpires: 0};
  }
  function readSignupSession() {
    try {
      var raw = window.sessionStorage.getItem(signupSessionKey);
      if (raw === null) return null;
      var saved = JSON.parse(raw);
      if (saved && Object.keys(saved).length === 3 &&
          signupSources.some(function (tuple) { return tuple[3] === saved.source; }) &&
          Number.isFinite(saved.expires) && saved.expires > Date.now() &&
          saved.expires <= Date.now() + signupSessionLifetime &&
          consentEpoch !== 0 && saved.consentExpires === consentEpoch) return saved;
    } catch (_) { /* No session persistence when storage is unavailable. */ }
    clearSignupSession();
    return null;
  }
  function currentContext() {
    if (!consented() || !permitted()) {
      signupContext = null;
      clearSignupSession();
      return emptyContext();
    }
    // The public app overview uses only its fixed page identity. Do not read
    // landing queries, signup attribution or referral data on that route.
    if (appOverview) return emptyContext();
    if (!signupContext) {
      // Capture once after consent, independently of Google's loading state.
      // Only a fixed source, fixed expiry and consent epoch cross page loads.
      signupContext = campaignContext();
      var recoverSession = landingAttributionEvaluated || (signupContext.validQuery && !signupContext.explicitUtm);
      landingAttributionEvaluated = true;
      if (!recoverSession && signupContext.source !== 'not_recorded') {
        signupContext.sourceExpires = pageOpenedAt + signupSessionLifetime;
        clearSignupSession();
        if (consentEpoch !== 0 && signupContext.sourceExpires > Date.now()) {
          try {
            window.sessionStorage.setItem(signupSessionKey, JSON.stringify({
              source: signupContext.source, expires: signupContext.sourceExpires, consentExpires: consentEpoch
            }));
          } catch (_) { /* The current page's approved source still applies. */ }
        }
      } else if (!recoverSession) {
        clearSignupSession();
      } else {
        // A restored document or new consent choice is not a new tagged landing.
        // Do not recreate a source that a later visit or withdrawal cleared.
        signupContext.source = 'not_recorded';
        var saved = readSignupSession();
        if (saved) {
          signupContext.source = saved.source;
          signupContext.sourceExpires = saved.expires;
        }
      }
    }
    if (signupContext.sourceExpires && signupContext.sourceExpires <= Date.now()) {
      signupContext.source = 'not_recorded';
      signupContext.sourceExpires = 0;
      clearSignupSession();
    }
    return signupContext;
  }
  function notifySignup() {
    if (initialPath === '/newsletter.html') window.dispatchEvent(new Event('hero-newsletter-analytics-change'));
  }
  function clearCookies() {
    // Only our prefixed GA cookies; never touch other site cookies.
    document.cookie.split(';').forEach(function (part) {
      var name = part.trim().split('=')[0];
      if (!/^hero_ga(?:_|$)/.test(name)) return;
      ['', '; domain=' + window.location.hostname, '; domain=.' + window.location.hostname].forEach(function (domain) {
        document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax; Secure' + domain;
      });
    });
  }
  function stop() {
    active = false;
    pageReferrer = '';
    consentGeneration += 1;
    signupContext = null;
    clearSignupSession();
    window[disableKey] = true;
    seen = Object.create(null);
    notifySignup();
    clearCookies();
    // Unload Google's lifecycle listeners after withdrawal, including in another tab.
    if (loaded) window.location.reload();
  }
  function choose(value) {
    choice = value;
    // A fresh choice gets a fresh epoch, including choices in the same millisecond.
    choiceExpires = Math.max(Date.now() + expiry, choiceExpires + 1);
    consentEpoch = 0;
    signupContext = null;
    try {
      window.localStorage.setItem(consentKey, JSON.stringify({choice: value, expires: choiceExpires}));
      consentEpoch = choiceExpires;
    } catch (_) {}
    panel.hidden = true;
    if (preferencesOpener) preferencesOpener.focus();
    if (value === 'granted') { currentContext(); start(); notifySignup(); } else stop();
  }
  function start() {
    if (!consented() || !permitted() || loading || loaded) return;
    loading = true;
    var script = document.createElement('script');
    script.id = 'hero-google-analytics';
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + config.measurementId;
    // Queue privacy settings before the external script runs.
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    gtag('set', 'ads_data_redaction', true);
    script.onload = function () {
      loading = false;
      loaded = true;
      if (!consented() || !permitted()) { stop(); return; }
      window[disableKey] = false;
      gtag('consent', 'update', {analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
      gtag('js', new Date());
      var context = currentContext();
      campaign = context.campaign;
      pageReferrer = approvedReferrer(context);
      gtag('config', config.measurementId, Object.assign({
        send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
        page_location: 'https://herolabsportsmedicine.com' + pagePath,
        page_title: page[1], page_referrer: pageReferrer, cookie_prefix: 'hero',
        cookie_domain: 'none', cookie_expires: 15552000, cookie_update: false
      }, campaign));
      active = true;
      pageview();
      if (!viewOnly) instrumentFilms();
    };
    script.onerror = function () { loading = false; script.remove(); };
    document.head.appendChild(script);
  }
  var panel = document.createElement('section');
  panel.id = 'hero-analytics-panel';
  panel.className = 'hero-analytics-panel';
  panel.setAttribute('aria-labelledby', 'hero-analytics-title');
  panel.innerHTML = '<h2 id="hero-analytics-title">Optional website analytics</h2>' +
    '<p>With your permission, HERO Lab uses Google Analytics cookies to count visits, referrals, video plays, resource download clicks, newsletter signup requests and clicks on app and Summit links.</p>' +
    (viewOnly ? '<p>On this page we count visits and referrals only. Library searches and filters stay out of analytics.</p>' : '') +
    (appOverview ? '<p>This choice covers the public website. It does not enable tracking inside the app.</p>' : '') +
    '<p id="hero-analytics-status"></p><div class="hero-analytics-actions"><button type="button" id="hero-analytics-allow">Allow analytics</button>' +
    '<button type="button" id="hero-analytics-decline">Decline</button></div>' +
    '<a class="hero-analytics-details" href="/privacy.html#analytics">Analytics privacy details</a>';
  panel.hidden = !!choice;
  var inlineNotice = viewOnly && document.getElementById('lab-consent');
  if (inlineNotice) {
    inlineNotice.appendChild(panel);
  } else {
    var skipLink = document.querySelector('body > .skip-link, body > .lab-skip');
    if (skipLink) skipLink.after(panel);
    else document.body.prepend(panel);
  }

  function revealFocusedControl(target) {
    if (panel.hidden || target.tabIndex < 0 || !target.matches(':focus-visible') ||
        target.closest('#navbar, #newsBanner, .skip-link, .lab-skip')) return;
    var floating = window.getComputedStyle(panel).position === 'fixed';
    if (floating && panel.contains(target)) return;
    var control = target.getBoundingClientRect();
    var navbar = document.getElementById('navbar');
    // On a narrow screen the notice sits above the sticky lab navigation.
    var aboveNav = !inlineNotice && !floating && panel.contains(target) && navbar && navbar.classList.contains('lab-sticky');
    var top = navbar && !aboveNav ? navbar.getBoundingClientRect().bottom + 8 : 8;
    var bottom = window.innerHeight - 8;
    if (floating) {
      var notice = panel.getBoundingClientRect();
      if (control.right > notice.left && control.left < notice.right) bottom = notice.top - 8;
    }
    var offset = 0;
    if (control.top < top || control.height > bottom - top) offset = control.top - top;
    else if (control.bottom > bottom) offset = control.bottom - bottom;
    if (offset) window.scrollBy({top: offset, behavior: 'instant'});
  }
  // Let the browser scroll first, then keep keyboard focus clear of fixed UI.
  document.addEventListener('focusin', function (event) {
    if (panel.hidden) return;
    window.requestAnimationFrame(function () {
      if (document.activeElement === event.target) revealFocusedControl(event.target);
    });
  });
  // Reserve room below the footer so its last controls can scroll above the notice.
  if (window.ResizeObserver) {
    new window.ResizeObserver(function () {
      document.documentElement.style.setProperty('--hero-analytics-height', panel.offsetHeight + 'px');
      revealFocusedControl(document.activeElement);
    }).observe(panel);
  }
  document.getElementById('hero-analytics-allow').addEventListener('click', function () { choose('granted'); });
  document.getElementById('hero-analytics-decline').addEventListener('click', function () { choose('denied'); });
  document.querySelectorAll('[data-analytics-preferences]').forEach(function (button) {
    button.hidden = false;
    button.addEventListener('click', function () {
      preferencesOpener = button;
      document.getElementById('hero-analytics-status').textContent = choice === 'granted' ? 'Analytics is on.' : 'Analytics is off.';
      panel.hidden = false;
      document.getElementById('hero-analytics-decline').focus();
    });
  });
  window.addEventListener('storage', function (event) {
    if (event.key !== consentKey && event.key !== null) return;
    choice = readChoice();
    panel.hidden = !!choice;
    signupContext = null;
    if (!consented()) stop(); else { currentContext(); start(); notifySignup(); }
  });
  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    // BFCache restores JavaScript memory, but consent and this tab's source may
    // have changed on a later page. Reconcile without replaying the old landing.
    choice = readChoice();
    signupContext = null;
    landingAttributionEvaluated = true;
    consentGeneration += 1;
    panel.hidden = !!choice;
    if (!consented() || !permitted()) { stop(); return; }
    currentContext();
    start();
    notifySignup();
  });

  // Only approved campaign tuples are read from page queries after consent.
  // Payloads use fixed labels, never link destinations, dynamic titles,
  // raw referrers or form values. Google also collects standard session information.
  function send(path, title, event, signupPlacement) {
    if (viewOnly && event) return;
    // A consented signup can finish while its reader switches to their inbox.
    // Only that request's acceptance callback may finish in a hidden tab.
    if (!active || !consented() || !permitted() ||
        (document.visibilityState === 'hidden' && path !== 'newsletter:accepted') || seen[path]) return;
    seen[path] = true;
    var params = Object.assign({ send_to: config.measurementId, page_id: page[0],
      page_location: 'https://herolabsportsmedicine.com' + pagePath, page_title: page[1], page_referrer: pageReferrer }, campaign);
    var name = 'page_view';
    if (event) {
      var parts = path.split(':');
      if (parts[0] === 'film') {
        params.film_id = parts[1];
        name = parts[2] === 'play' ? 'hero_film_play' : parts[2] === 'complete' ? 'hero_film_complete' : 'hero_film_progress';
        if (name === 'hero_film_progress') params.percent_watched = Number(parts[2]);
      } else if (parts[0] === 'newsletter') {
        name = parts[1] === 'submit' ? 'hero_newsletter_submit' : 'hero_newsletter_accepted';
        params.signup_placement = signupPlacements.indexOf(signupPlacement) !== -1 ? signupPlacement : 'not_recorded';
      } else if (parts[0] === 'newsletter-cta') {
        name = 'hero_newsletter_cta';
        params.action_id = parts[1];
        if (signupPlacements.indexOf(parts[1]) !== -1) params.signup_placement = parts[1];
      } else if (parts[0] === 'summit-interest') {
        name = 'hero_summit_form_click';
        params.action_id = parts[1];
      } else if (parts[0] === 'resource-download') {
        name = 'hero_resource_download';
        params.action_id = parts[1];
      } else if (has(marketingEvents, parts[0])) {
        name = marketingEvents[parts[0]];
        params.action_id = parts[1];
      } else if (parts[0] === 'publication-source') {
        name = 'hero_publication_click';
        params.publication_id = parts[1];
      } else {
        name = {'study-cta':'hero_study_cta', inquiry:'hero_inquiry_click', download:'hero_film_download'}[parts[0]];
        params.action_id = parts[1];
      }
    }
    gtag('event', name, params);
  }

  if (initialPath === '/newsletter.html') {
    // No event bus carries requests, responses or form values. The form gets a
    // one-request callback only if analytics was ready when AJAX actually began.
    window.HERO_NEWSLETTER_ANALYTICS = Object.freeze({
      source: function () { return currentContext().source; },
      placement: function () { return currentContext().placement; },
      beginSubmission: function () {
        if (!active || !consented() || !permitted() || document.visibilityState === 'hidden') return null;
        var generation = consentGeneration;
        var finished = false;
        // Keep both stages tied to the same approved placement at request start.
        var placement = currentContext().placement;
        send('newsletter:submit', page[1], true, placement);
        return function () {
          if (finished) return;
          finished = true;
          if (generation !== consentGeneration) return;
          send('newsletter:accepted', page[1], true, placement);
        };
      }
    });
    notifySignup();
  }

  function pageview() {
    if ((!permitted() || !consented()) && active) { stop(); return; }
    send(pagePath, page[1], false);
  }
  document.addEventListener('visibilitychange', pageview);

  function linkedSignupPlacement(target) {
    // Existing links already carry fixed placement labels. Read only after
    // consent, validate our signup destination, and discard every other value.
    if (target.tagName !== 'A') return '';
    try {
      var href = target.getAttribute('href');
      if (!href || href.length > 8192) return '';
      var url = new URL(href, 'https://herolabsportsmedicine.com' + pagePath);
      if (url.protocol !== 'https:' || hosts.indexOf(url.hostname) === -1 ||
          url.port || url.username || url.password || url.pathname !== '/newsletter.html') return '';
      decodeURIComponent(url.search.replace(/\+/g, ' '));
      var values = url.searchParams.getAll('hero_signup_placement');
      if (values.length !== 1) return '';
      var index = signupPlacements.indexOf(values[0]);
      return index === -1 ? '' : signupPlacements[index];
    } catch (_) { return ''; }
  }

  // Verify the static destination separately from the event payload. Apple
  // campaign parameters belong only to Apple and never become GA parameters.
  function approvedMarketingLink(target, kind) {
    if (target.tagName !== 'A') return false;
    var href = target.getAttribute('href');
    if (!href || href.length > 256 || /\s/.test(href)) return false;
    if (kind === 'app-store') {
      return /^https:\/\/apps\.apple\.com\/app\/apple-store\/id6826496101\?pt=129108088&ct=hero_(?:web|brief|qr|social)&mt=8$/.test(href) ||
        /^https:\/\/apps\.apple\.com\/us\/app\/hero-recovery-performance\/id6826496101(?:\?pt=\d+&ct=hero_(?:web|brief|qr|social)&mt=8)?$/.test(href);
    }
    if (kind === 'app-web') return href === 'https://app.herolabsportsmedicine.com/';
    if (kind === 'app-sample' && href === '#sample-trip') return appOverview || pagePath === '/';
    var path = href.replace(/^https:\/\/herolabsportsmedicine\.com(?=\/)/, '');
    if (kind === 'app-sample') return path === '/app/#sample-trip' || path === '/#sample-trip';
    if (kind === 'app-overview') return path === '/app/';
    return kind === 'summit-link' && (path === '/summit/' || path === '/summit/#signup');
  }

  function click(event) {
    if (!active || !consented() || !permitted() || document.visibilityState === 'hidden') return;
    if (event.isTrusted === false || (event.type === 'auxclick' && event.button !== 1)) return;
    var node = event.target;
    if (!node || typeof node.closest !== 'function') return;
    var target = node.closest('[data-analytics][data-analytics-id],a[href]');
    if (!target || !/^(A|BUTTON)$/.test(target.tagName) || target.disabled) return;
    if (page[0] === 'summit' && target.tagName === 'A' && target.getAttribute('href') === summitInterestForm) {
      var placement = target.getAttribute('data-summit-interest');
      if (placement === 'header' || placement === 'hero' || placement === 'footer' || placement === 'fallback') send('summit-interest:' + placement, page[1], true);
      return;
    }
    var kind = target.getAttribute('data-analytics');
    var id = target.getAttribute('data-analytics-id');
    if (kind === 'resource-download') {
      var guides = ['travel-checklist', 'wearable-guide', 'team-checklist', 'sleep-playbook'];
      if (page[0] === 'resources' && event.isTrusted === true && guides.indexOf(id) !== -1 &&
          target.tagName === 'A' && target.getAttribute('href') === '/resources/files/' + id + '.pdf') {
        send('resource-download:' + id, page[1], true);
      }
      return;
    }
    if (has(marketingEvents, kind)) {
      if (event.isTrusted === true && marketingPlacements.indexOf(id) !== -1 && approvedMarketingLink(target, kind)) {
        send(kind + ':' + id, page[1], true);
      }
      return;
    }
    if (appOverview) return;
    if (!kind && !id) {
      id = linkedSignupPlacement(target);
      kind = 'newsletter-cta';
    }
    if (!has(clicks, kind) || !has(clicks[kind], id)) return;
    send(kind + ':' + id + ':' + page[0], clicks[kind][id] + ' | ' + page[1], true);
  }
  if (!viewOnly) {
    document.addEventListener('click', click, true);
    document.addEventListener('auxclick', click, true);
  }

  function instrumentFilms() {
  document.querySelectorAll('video[data-analytics-video]').forEach(function (video) {
    var id = video.getAttribute('data-analytics-video');
    if (!has(films, id) || (id === 'app-reel') !== appOverview) return;
    var started = false;

    function filmEvent(milestone, label) {
      send('film:' + id + ':' + milestone + ':' + page[0], films[id] + ' ' + label + ' | ' + page[1], true);
    }

    // TimeRanges records actual played segments, excluding skipped content.
    // Count unique footage watched; looping a quarter cannot become completion.
    function watchedSeconds(duration) {
      var ranges = video.played;
      if (!ranges || ranges.length > 256) return 0;
      var seconds = 0;
      var previousEnd = 0;
      for (var i = 0; i < ranges.length; i += 1) {
        var start = ranges.start(i);
        var end = ranges.end(i);
        if (!Number.isFinite(start) || !Number.isFinite(end) ||
            start < 0 || end < start || end > duration + 0.5) return 0;
        seconds += Math.max(0, Math.min(end, duration) - Math.max(start, previousEnd));
        previousEnd = Math.max(previousEnd, end);
      }
      return seconds;
    }
    // Capture old footage even if duration metadata is not available yet.
    var baselineSeconds = watchedSeconds(7200);
    // The overview reel must be deliberately started after consent. Merely
    // loading the tag during a playing video is not a new play.
    var requested = false;
    if (appOverview) {
      if (video.id !== 'app-film' || video.hasAttribute('autoplay') || !video.hasAttribute('controls')) return;
      var launch = document.querySelector('.study-film-launch[aria-controls="app-film"]');
      var requestPlay = function (event) {
        if (event.isTrusted !== true || !active || !consented() || !permitted() ||
            document.visibilityState === 'hidden' || started) return;
        if (event.type === 'keydown' && [' ', 'Enter', 'k', 'K'].indexOf(event.key) === -1) return;
        requested = true;
        baselineSeconds = watchedSeconds(7200);
      };
      if (launch) launch.addEventListener('click', requestPlay, true);
      video.addEventListener('click', requestPlay);
      video.addEventListener('keydown', requestPlay);
    }
    function fractionWatched() {
      var duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0 || duration > 7200) return 0;
      return Math.max(0, watchedSeconds(duration) - baselineSeconds) / duration;
    }

    video.addEventListener('playing', function (event) {
      if (document.visibilityState === 'hidden') return;
      if (appOverview && (!requested || event.isTrusted !== true || video.autoplay || !consented() || !permitted())) return;
      started = true;
      filmEvent('play', 'first play');
    });
    // Playback can already be active when the consented Google tag finishes loading.
    // The baseline above still excludes footage played before instrumentation.
    if (!appOverview && !video.paused && !video.ended && video.readyState >= 2 && document.visibilityState !== 'hidden') {
      started = true;
      filmEvent('play', 'playback active');
    }
    function progress(event) {
      if (!started || video.seeking) return;
      var fraction = fractionWatched();
      [25, 50, 75].forEach(function (percent) {
        if (fraction >= percent / 100) filmEvent(String(percent), percent + '% watched');
      });
      // Ended alone can result from seeking. Require almost all footage too;
      // 5% tolerance accommodates the browser's media-range rounding.
      if (event.type === 'ended' && fraction >= 0.95) filmEvent('complete', 'completed');
    }
    video.addEventListener('timeupdate', progress);
    video.addEventListener('ended', progress);
  });
  }
  currentContext();
  if (consented()) start();
}());
