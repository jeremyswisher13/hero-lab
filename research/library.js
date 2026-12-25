// The HTML is the catalog. Only public filter values go in the URL.
// Free-text searches stay on this page and never trigger a request.
(() => {
  'use strict';
  const form = document.querySelector('.library-filters');
  const search = document.getElementById('library-query');
  const filters = Array.from(form.querySelectorAll('select'));
  const count = document.getElementById('library-count');
  const clear = document.getElementById('library-clear');
  const empty = document.querySelector('.library-empty');

  function normalize(value) {
    return value.toLowerCase().normalize('NFKD').replace(/\p{M}+/gu, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
      .replace(/\b(?:d ?[1i]|division 1)\b/g, 'division i');
  }

  const entries = Array.from(document.querySelectorAll('#results article'), article => ({
    article,
    text: normalize([article.textContent, ...Object.values(article.dataset)].join(' '))
  }));

  function update() {
    const terms = normalize(search.value).split(' ');
    const selected = filters.filter(filter => filter.value);
    let matches = 0;
    for (const {article, text} of entries) {
      const relevant = terms.every(term => text.includes(term))
        && selected.every(({name, value}) => article.dataset[name].split(' ').includes(value));
      article.hidden = !relevant;
      if (relevant) matches++;
    }
    empty.hidden = matches !== 0;
    clear.hidden = !search.value && !selected.length;
    count.textContent = matches === 1 ? '1 entry' : matches + ' entries';
  }

  function applyFilters() {
    update();
    const url = new URL(location.href);
    for (const {name, value} of filters) {
      if (value) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    try {
      history.replaceState(history.state, '', url);
    } catch {
      // Filtering still works when a local preview blocks History API writes.
    }
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    for (const filter of filters) {
      const value = params.get(filter.name);
      filter.value = Array.from(filter.options).some(option => option.value === value) ? value : '';
    }
    update();
  }

  search.addEventListener('input', update);
  filters.forEach(filter => filter.addEventListener('change', applyFilters));
  form.addEventListener('submit', event => {
    event.preventDefault();
    update();
    count.focus();
  });
  clear.addEventListener('click', () => {
    form.reset();
    applyFilters();
    search.focus();
  });
  window.addEventListener('popstate', restore);
  window.addEventListener('pageshow', restore);
  restore();
  form.hidden = false;
})();
