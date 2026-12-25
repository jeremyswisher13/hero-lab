// Run with node --test scripts/test_library.cjs. No browser, server or network.
// Use the actual static entries and filter values with a small DOM fixture.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const page = read('research/index.html');
const script = read('research/library.js');

function element(properties = {}) {
  const events = {};
  return {
    value: '', hidden: false,
    addEventListener(name, listener) { events[name] = listener; },
    send(name) { events[name]({preventDefault() {}}); },
    focus() { this.focused = true; },
    ...properties
  };
}

function library(query = '') {
  const entries = Array.from(page.matchAll(/<article id="([^"]+)"([^>]*)>([\s\S]*?)<\/article>/g),
    ([, id, attrs, html]) => element({
      id,
      dataset: Object.fromEntries(Array.from(attrs.matchAll(/data-(\w+)="([^"]*)"/g), m => [m[1], m[2]])),
      textContent: html.replace(/<[^>]*>/g, ''),
    }));
  const filters = Array.from(page.matchAll(/<select name="(\w+)"[^>]*>([\s\S]*?)<\/select>/g),
    ([, name, html]) => element({
      name,
      options: Array.from(html.matchAll(/<option value="([^"]*)"/g), ([, value]) => ({value}))
    }));
  const search = element(), count = element(), empty = element(), clear = element();
  const form = element({
    hidden: true,
    querySelectorAll: () => filters,
    reset() { for (const field of [search, ...filters]) field.value = ''; }
  });
  const location = new URL('https://herolabsportsmedicine.com/research/' + query);
  const history = {replaceState(state, title, url) { location.href = url.href; }};
  const window = element();
  const document = {
    getElementById: id => ({'library-query': search, 'library-count': count, 'library-clear': clear})[id],
    querySelector: selector => ({'.library-filters': form, '.library-empty': empty})[selector],
    querySelectorAll: selector => selector === '#results article' ? entries : []
  };
  vm.runInNewContext(script, {window, document, location, history, URL, URLSearchParams});
  return {
    filters, entries, count, empty, clear, form, search, location, window,
    ids: () => entries.filter(entry => !entry.hidden).map(entry => entry.id),
    find(value) { search.value = value; search.send('input'); },
    set(key, value) {
      const filter = filters.find(field => field.name === key);
      assert.ok(filter.options.some(option => option.value === value));
      filter.value = value;
      filter.send('change');
    }
  };
}

test('all publications, presentations, manuscripts and studies are readable without JS', () => {
  const home = read('index.html');
  const titles = [...home.matchAll(/<article class="pub-card">[\s\S]*?<h3>(.*?)<\/h3>/g)].map(m => m[1]);
  assert.ok(titles.length >= 7);
  for (const title of titles) assert.ok(page.includes('>' + title + '</h2>'), title);
  const {entries, filters, count} = library();
  assert.equal(entries.filter(e => e.dataset.type.includes('study')).length, 5);
  assert.equal(entries.length, 11);
  assert.equal(new Set(entries.map(e => e.id)).size, entries.length);
  assert.ok(page.includes('>' + count.textContent + '</p>'));
  assert.doesNotMatch(page, /<article[^>]*\bhidden\b/);
  assert.match(page, /<form class="library-filters"[^>]*hidden/);
  for (const filter of filters) {
    const values = new Set(entries.flatMap(e => e.dataset[filter.name].split(' ')));
    assert.deepEqual(values, new Set(filter.options.map(o => o.value).filter(Boolean)));
  }
});

test('shared filters combine with local search, preserve unrelated URL values and clear', () => {
  const lib = library('?type=presentation&ref=home#results');
  assert.equal(lib.ids().length, 3);
  assert.equal(lib.form.hidden, false);
  lib.set('year', '2026');
  lib.set('status', 'presented');
  lib.set('topic', 'magnesium');
  lib.find('Burbank  L-threonate');
  assert.deepEqual(lib.ids(), ['magnesium-poster']);
  assert.equal(lib.count.textContent, '1 entry');
  assert.equal(lib.location.search, '?type=presentation&ref=home&year=2026&status=presented&topic=magnesium');
  lib.find('incompatible query');
  assert.equal(lib.empty.hidden, false);
  assert.equal(lib.count.textContent, '0 entries');
  lib.clear.send('click');
  assert.equal(lib.ids().length, 11);
  assert.equal(lib.location.search, '?ref=home');
  assert.equal(lib.location.hash, '#results');
  assert.equal(lib.search.focused, true);
  assert.equal(lib.empty.hidden, true);
  assert.equal(lib.clear.hidden, true);
});

test('trial IDs, archive records and study years remain distinct', () => {
  const lib = library('?topic=magnesium&year=bogus&type=study');
  assert.deepEqual(lib.ids(), ['magnesium-formulation', 'magnesium-original']);
  lib.find('nct07015047');
  assert.deepEqual(lib.ids(), ['magnesium-original']);
  lib.clear.send('click');
  lib.set('year', '2027');
  assert.deepEqual(lib.ids(), ['magnesium-formulation']);
  lib.set('year', 'undated');
  assert.deepEqual(lib.ids(), ['concussion-recovery', 'sleep-questionnaires', 'magnesium-original']);
  lib.location.search = '?topic=cold-water-immersion&type=manuscript';
  lib.window.send('popstate');
  assert.deepEqual(lib.ids(), ['cold-water-results']);
  lib.set('type', 'presentation');
  assert.deepEqual(lib.ids(), ['cold-water-presentation']);
});

test('nutrition and ongoing group related records without changing enrollment status', () => {
  const lib = library('?topic=nutrition');
  assert.deepEqual(lib.ids(), ['magnesium-formulation', 'magnesium-original', 'magnesium-poster']);
  lib.set('topic', '');
  lib.set('status', 'ongoing');
  assert.deepEqual(lib.ids(), ['concussion-recovery', 'sleep-questionnaires']);
  lib.set('status', 'enrolling');
  assert.deepEqual(lib.ids(), ['concussion-recovery']);
});

test('Division I spellings find the same records and stay local', () => {
  const lib = library();
  lib.find('Division I');
  const reference = lib.ids();
  assert.equal(reference.length, 6);
  for (const query of ['D1', 'D-I', 'D-1', 'd i', 'Division 1', 'DⅠ']) {
    lib.find(query);
    assert.deepEqual(lib.ids(), reference, query);
    assert.equal(lib.location.search, '');
  }
  lib.clear.send('click');
  assert.equal(lib.ids().length, 11);
});
