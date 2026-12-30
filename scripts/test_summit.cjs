// Offline checks for Summit signup and invitations. No Google Form is requested.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '..', 'summit', name), 'utf8');
const html = read('index.html');
const script = read('summit.js');
const form = 'https://docs.google.com/forms/d/e/1FAIpQLScW73wTo-y7QrfkWksfaBFM2bTVXdXcJMDpBX958PjF4515jA/viewform';
const url = 'https://herolabsportsmedicine.com/summit/';
const text = html.match(/<p id="invitation">([^<]+)<\/p>/)[1];
const invitation = text + '\n\n' + url;
const frameTag = html.match(/<iframe\b[^>]*>/)[0];
const links = [...html.matchAll(/<a\b[^>]*data-summit-interest="(\w+)"[^>]*>/g)];

function element(tag = '') {
  return {
    hidden: /\shidden\b/.test(tag),
    href: tag.match(/\shref="([^"]+)"/)?.[1],
    addEventListener(type, listener) { this[type] = listener; },
    querySelector() { return {}; },
    setAttribute(name, value) { this[name] = value; },
    classList: {add() {}},
    focus() { this.focused = true; },
    select() { this.selected = true; },
    scrollIntoView() { this.scrolled = true; }
  };
}

function boot(navigator = {}) {
  const ids = Object.fromEntries([...html.matchAll(/<[^>]*\sid="([^"]+)"[^>]*>/g)].map(([tag, id]) => [id, element(tag)]));
  const actions = Object.fromEntries(links.map(([tag, placement]) => [placement, element(tag)]));
  const hints = [element(), ids['signup-hint']];
  const loads = [];
  ids.invitation.textContent = text;
  ids['summit-frame'].dataset = {src: frameTag.match(/data-src="([^"]+)"/)[1]};
  Object.defineProperty(ids['summit-frame'], 'src', {set(value) { loads.push(value); }});
  const document = {
    getElementById: id => ids[id],
    querySelectorAll(selector) {
      if (selector === '.form-hint') return hints;
      assert.equal(selector, 'a[data-summit-interest]:not([data-summit-interest="fallback"])');
      return [actions.header, actions.hero, actions.footer];
    }
  };
  vm.runInNewContext(script, {document, navigator});
  return {ids, actions, hints, loads};
}

test('the embed waits for activation and signup links have direct Google Forms destinations', () => {
  assert.doesNotMatch(frameTag, /\ssrc=/);
  assert.match(frameTag, /referrerpolicy="no-referrer"/);
  assert.match(frameTag, /title="[^"]+Google Forms"/);
  assert.deepEqual(links.map(([, placement]) => placement), ['header', 'hero', 'footer', 'fallback']);
  for (const [tag] of links) {
    assert.equal(element(tag).href, form);
    assert.match(tag, /target="_blank" rel="noopener noreferrer"/);
  }
  const {ids, actions, hints, loads} = boot();
  assert.equal(actions.fallback.click, undefined);
  assert.ok(ids['interest-form'].hidden);
  for (const hint of hints) assert.match(hint.textContent, /Google Form on this page/);
  for (const modifier of [{button: 1}, {shiftKey: true}, {metaKey: true}, {ctrlKey: true}, {altKey: true}]) {
    actions.header.click({button: 0, ...modifier, preventDefault: assert.fail});
  }
  assert.deepEqual(loads, []);
});

test('each join link opens and focuses the existing form once, preserving responses on repeat visits', () => {
  for (const placement of ['header', 'hero', 'footer']) {
    const {ids, actions, loads} = boot();
    for (const action of [placement, 'header']) {
      let prevented = false;
      actions[action].click({button: 0, preventDefault() { prevented = true; }});
      assert.ok(prevented);
      assert.ok(ids['signup-prompt'].hidden);
      assert.equal(ids['interest-form'].hidden, false);
      assert.ok(ids['interest-form'].focused && ids['interest-form'].scrolled);
      assert.deepEqual(loads, [form + '?embedded=true']);
    }
  }
});

test('the thank-you message comes back into view once, after the form is sent', () => {
  const {ids, actions} = boot();
  const sent = [];
  ids.signup.classList = {add(name) { sent.push(name); }};
  actions.hero.click({button: 0, preventDefault() {}});
  const panel = ids['interest-form'];
  assert.deepEqual(sent, ['form-open']);
  for (const [load, moved] of [[1, false], [2, true], [3, false]]) {
    panel.scrolled = false;
    ids['summit-frame'].load();
    assert.equal(panel.scrolled, moved, 'load ' + load);
  }
  assert.deepEqual(sent, ['form-open', 'form-sent']);
});

test('copy, native sharing and the email link use the same invitation and public URL', async () => {
  const email = new URL(html.match(/id="email-invitation" href="([^"]+)"/)[1].replace('&amp;', '&'));
  assert.equal(email.protocol, 'mailto:');
  assert.equal(email.pathname, '');
  assert.equal(email.searchParams.get('body'), invitation);
  let shared, copied;
  const {ids} = boot({share(data) { shared = data; }, clipboard: {writeText(value) { copied = value; }}});
  await ids['copy-invitation'].click();
  assert.equal(copied, invitation);
  assert.match(ids['invite-status'].textContent, /copied/);
  assert.ok(ids['manual-invitation'].hidden);
  assert.equal(ids['share-invitation'].hidden, false);
  await ids['share-invitation'].click();
  assert.deepEqual({...shared}, {title: email.searchParams.get('subject'), text, url});
});

test('unavailable permissions leave a selected invitation, an email link and no false success', async () => {
  for (const navigator of [{}, {
    share: async () => { throw new Error('Permission denied'); },
    clipboard: {writeText: async () => { throw new Error('Permission denied'); }}
  }]) {
    const {ids} = boot(navigator);
    if (navigator.share) await ids['share-invitation'].click();
    else assert.ok(ids['share-invitation'].hidden);
    assert.equal(ids['email-invitation'].hidden, false);
    await ids['copy-invitation'].click();
    const manual = ids['manual-invitation'];
    assert.equal(manual.hidden, false);
    assert.ok(manual.focused && manual.selected);
    assert.equal(manual.value, invitation);
    assert.doesNotMatch(ids['invite-status'].textContent, /copied/);
  }
});
