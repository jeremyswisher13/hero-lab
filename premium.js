document.addEventListener('DOMContentLoaded', () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const video = document.getElementById('home-allocation');
  const button = document.querySelector('[data-home-allocation]');
  if (video && button) {
    video.controls = false;
    button.hidden = false;
    const idleLabel = () => {
      button.textContent = video.currentTime > 0 ? 'Replay capsule sequence ↻' : 'Play capsule sequence ↻';
      button.setAttribute('aria-label', button.textContent);
    };
    button.addEventListener('click', async () => {
      if (!video.paused) { video.pause(); idleLabel(); return; }
      try {
        video.currentTime = 0;
        await video.play();
        button.textContent = 'Pause capsule sequence';
        button.setAttribute('aria-label','Pause capsule sequence');
      } catch {
        video.controls = true;
        button.hidden = true;
      }
    });
    video.addEventListener('ended', idleLabel);
    video.addEventListener('pause', idleLabel);
    reducedMotion.addEventListener('change', () => { video.pause(); idleLabel(); });
  }

  // Open archives on direct entry, Back/Forward, and a repeat click after collapse.
  function revealHashTarget() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (!target) return;
    const archive = id === 'publications' || id === 'conferences';
    const disclosure = id === 'publications'
      ? target.querySelector('.archive-disclosure')
      : target.closest('details');
    if (!disclosure) return;
    disclosure.open = true;
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    if (archive || disclosure.classList.contains('research-disclosure')) {
      requestAnimationFrame(() => {
        if (location.hash.slice(1) !== encodeURIComponent(id)) return;
        target.focus({preventScroll: true});
        target.scrollIntoView({behavior: 'instant', block: 'start'});
      });
    }
  }
  window.addEventListener('hashchange', revealHashTarget);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link && !event.defaultPrevented && !event.metaKey && !event.ctrlKey &&
        !event.shiftKey && !event.altKey && link.hash === location.hash) {
      revealHashTarget();
    }
  });
  revealHashTarget();

  const videos = Array.from(document.querySelectorAll('video'));
  videos.forEach(active => active.addEventListener('play', () => {
    videos.forEach(other => { if (other !== active) other.pause(); });
  }));
  document.querySelectorAll('details').forEach(details => {
    details.addEventListener('toggle', () => {
      if (!details.open) details.querySelectorAll('video').forEach(item => item.pause());
    });
  });
});
