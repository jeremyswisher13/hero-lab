// Run with node --test scripts/test_trip.cjs. All examples use fixed data, offline.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', 'app', file), 'utf8');
const html = read('index.html');
const script = read('sample-trip.js');
const style = read('landing.css');
const options = [...html.matchAll(/name="sample-route" value="([^"]+)"( checked)?> ([^<]+) <small>(\d+)h ahead/g)];

function node(tag) {
  return {
    tag, children: [], textContent: '',
    append(...parts) { this.children.push(...parts); },
    replaceChildren(...parts) { this.children = parts; }
  };
}

function itinerary() {
  let value = options.find(match => match[2])[1];
  const picker = {
    hidden: true,
    querySelector: selector => selector === 'input:checked' ? {value} : null,
    addEventListener(name, fn) { assert.equal(name, 'change'); this.change = fn; }
  };
  const summary = node('div');
  summary.hidden = true;
  const panels = [...html.matchAll(/<section class="day-panel \w+-panel">([\s\S]+?)<\/section>/g)].map(match => {
    const panel = node('section');
    panel.append({textContent: match[1]});
    return panel;
  });
  const elements = {
    '.route-picker': picker, '.flight-summary': summary, '.prepare-panel .day-place': {},
    '.fly-panel .plan-rows div:first-child small': {}, '.fly-panel .plan-rows div:last-child small': {}
  };
  const sample = {
    querySelector: selector => elements[selector],
    querySelectorAll: selector => selector === '.day-panel' ? panels : []
  };
  const document = {getElementById: id => id === 'sample-trip' ? sample : null, createElement: node};
  vm.runInNewContext(script, {document});
  assert.equal(picker.hidden, false);
  assert.equal(summary.hidden, false);
  return {summary, panels, choose(key) { value = key; picker.change(); }};
}

test('the app adds a local route picker while the shared New York itinerary works without scripts', () => {
  assert.deepEqual(options.map(match => match[1]), ['new-york', 'london', 'tokyo', 'paris']);
  assert.match(html, /class="route-picker" hidden/);
  assert.match(html, /src="sample-trip.js\?v=[0-9a-f]+" defer/);
  assert.match(html.split('id="app-reel"')[0], /href="#sample-trip" data-analytics="app-sample" data-analytics-id="hero">Try a sample trip/);
  const shared = html.split('<div class="itinerary">')[1].split('\n    </section>')[0];
  assert.doesNotMatch(shared, /sample-route|route-picker|flight-summary/);
  for (const id of ['prepare', 'fly', 'arrive']) {
    assert.ok(shared.includes('id="' + id + '" name="trip-day"'));
    assert.ok(shared.includes('class="day-panel ' + id + '-panel"'));
    assert.ok(style.includes(':has(#' + id + ':checked)) .' + id + '-panel'));
  }
  assert.match(shared, /value="fly" checked/);
  assert.match(shared, /5:45&nbsp;PM[\s\S]*2:45&nbsp;AM to 10:45&nbsp;AM[\s\S]*1:15 AM[\s\S]*1:30 PM/);
  assert.doesNotMatch(script, /\b(?:location|history|fetch|XMLHttpRequest|navigator|analytics|gtag|sessionStorage|localStorage|cookie|innerHTML)\b/);
});

test('flight times, date changes and all day panels agree with the local clocks in November 2026', () => {
  const {choose, summary, panels} = itinerary();
  const zones = {'Los Angeles': 'America/Los_Angeles', 'New York': 'America/New_York',
    London: 'Europe/London', Tokyo: 'Asia/Tokyo', Paris: 'Europe/Paris'};
  // Independent UTC departure and arrival fixtures for Nov 21 or 22.
  const instants = {
    'new-york': ['22T01:00', '22T06:15'], london: ['22T01:00', '22T11:30'],
    tokyo: ['21T19:00', '22T07:15'], paris: ['22T00:00', '22T07:30']
  };
  const clock = (date, city) => date.toLocaleTimeString('en-US', {timeZone: zones[city], hour: 'numeric', minute: '2-digit'});
  const calendar = (date, city) => date.toLocaleDateString('en-US', {timeZone: zones[city], weekday: 'short', month: 'short', day: 'numeric'});
  for (const [,key,, label, ahead] of options) {
    choose(key);
    const [from, to] = label.split(' to ');
    const [start, end] = instants[key].map(text => new Date('2026-11-' + text + ':00Z'));
    const minutes = (end - start) / 60000;
    const [departure, duration, arrival] = summary.children;
    const values = stop => stop.children.slice(1).map(item => item.textContent);
    assert.deepEqual(values(departure), [from, clock(start, from), calendar(start, from)]);
    assert.deepEqual(values(arrival), [to, clock(end, to), calendar(end, to)]);
    assert.equal(duration.textContent, Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm');
    assert.equal(clock(new Date(+start + Number(ahead) * 3600000), from), clock(start, to));
    if (key === 'new-york') continue;

    const [before, travel, after] = panels.map(panel => panel.children);
    assert.equal(before[0].textContent, 'Friday, November 20 · ' + from + ' time');
    assert.equal(travel[0].textContent, 'Saturday, November 21 · ' + from + ' time');
    assert.equal(after[0].textContent, 'Sunday, November 22 · ' + to + ' time');
    for (const day of [before, travel, after]) assert.ok(day[2].children.length >= 3);
    const takeoff = travel[2].children[1].children;
    const landing = after[2].children[0].children;
    assert.equal(takeoff[0].textContent, clock(start, from));
    assert.ok(takeoff[1].children[0].textContent.includes(clock(start, to) + ' Sunday'));
    assert.equal(landing[0].textContent, clock(end, to));
    assert.ok(landing[1].children[0].textContent.includes(clock(end, from)));
    assert.ok(landing[1].children[0].textContent.includes(end.toLocaleDateString('en-US', {timeZone: zones[from], weekday: 'long'})));
  }
});

test('changing routes restores the original panels and leaves both planner links outside the swaps', () => {
  const {choose, panels} = itinerary();
  const original = panels.map(panel => panel.children[0]);
  choose('tokyo');
  choose('paris');
  choose('new-york');
  panels.forEach((panel, index) => assert.equal(panel.children[0], original[index]));
  const apple = 'https://apps.apple.com/app/apple-store/id6826496101?pt=129108088&amp;ct=hero_web&amp;mt=8';
  assert.equal(html.split('href="' + apple + '"').length, 3);
  const actions = html.split('class="sample-actions"')[1].split('</div>')[0];
  assert.ok(actions.includes('href="' + apple + '" data-analytics="app-store" data-analytics-id="sample"'));
  assert.ok(actions.includes('href="https://app.herolabsportsmedicine.com/" data-analytics="app-web" data-analytics-id="sample"'));
});
