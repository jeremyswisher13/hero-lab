// Native disclosures keep the links accessible when scripts are unavailable.
(() => {
  const nav = document.querySelector('.lab-nav');
  if (!nav) return;
  const toggle = nav.querySelector('.lab-toggle');
  const links = nav.querySelector('.lab-links');
  const groups = [...links.querySelectorAll('details')];
  const compact = window.matchMedia('(max-width: 67em)');
  const setOpen = open => {
    // A mobile consent notice can push a sticky header below the viewport top.
    if (open && compact.matches && nav.classList.contains('lab-sticky')) {
      const top = nav.getBoundingClientRect().top;
      if (top > 0) window.scrollBy({top, behavior: 'instant'});
    }
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
    if (!open) groups.forEach(group => { group.open = false; });
  };
  nav.classList.add('lab-ready');
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  for (const group of groups) {
    group.addEventListener('toggle', () => {
      if (!group.open) return;
      for (const other of groups) if (other !== group) other.open = false;
      if (compact.matches) {
        const summary = group.querySelector('summary');
        if (summary.getBoundingClientRect().top < links.getBoundingClientRect().top) {
          links.scrollTop += summary.getBoundingClientRect().top - links.getBoundingClientRect().top;
        }
      }
    });
  }
  document.addEventListener('click', event => {
    if (!nav.contains(event.target) || event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target)) setOpen(false);
    // Collapsing a compact group on pointer focus moves the next target before click.
    else if (!compact.matches) {
      for (const group of groups) if (!group.contains(event.target)) group.open = false;
    }
  });
  nav.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const group = groups.find(item => item.open);
    if (group) {
      group.open = false;
      group.querySelector('summary').focus();
    } else if (toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
  compact.addEventListener('change', () => {
    const refocus = nav.contains(document.activeElement);
    setOpen(false);
    if (refocus) (compact.matches ? toggle : nav.querySelector('summary')).focus({preventScroll:true});
  });
})();
