(() => {
  'use strict';

  const panel = document.getElementById('interest-form');
  const frame = document.getElementById('summit-frame');
  const hints = document.querySelectorAll('.form-hint');
  const joins = document.querySelectorAll('a[data-summit-interest]:not([data-summit-interest="fallback"])');

  // Keep the public form link for modified clicks, blocked scripts and new tabs.
  function openForm(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (panel.hidden) {
      let loads = 0;
      // Google's thank-you message loads at the top of the frame, far above the Submit button.
      frame.addEventListener('load', () => {
        if (++loads !== 2) return;
        document.getElementById('signup').classList.add('form-sent');
        panel.scrollIntoView({block: 'start'});
      });
      frame.src = frame.dataset.src;
      document.getElementById('signup-prompt').hidden = true;
      document.getElementById('signup').classList.add('form-open');
      panel.hidden = false;
      hints.forEach(hint => { hint.textContent = 'Go to the Google Form below.'; });
    }
    // Revisit the same frame without clearing a response in progress.
    panel.focus({preventScroll: true});
    panel.scrollIntoView({block: 'start'});
  }

  joins.forEach(link => {
    link.addEventListener('click', openForm);
    link.setAttribute('aria-controls', panel.id);
  });
  hints.forEach(hint => { hint.textContent = 'This loads a Google Form on this page.'; });

  const copy = document.getElementById('copy-invitation');
  const share = document.getElementById('share-invitation');
  const status = document.getElementById('invite-status');
  const manual = document.getElementById('manual-invitation');
  // Use the published address, never this visitor's URL or campaign parameters.
  const text = document.getElementById('invitation').textContent;
  const url = document.getElementById('summit-url').href;
  const invitation = text + '\n\n' + url;

  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(invitation);
      manual.hidden = true;
      status.textContent = 'Invitation and link copied.';
    } catch {
      manual.value = invitation;
      manual.hidden = false;
      status.textContent = 'Use your device’s Copy command for the selected invitation.';
      manual.focus();
      manual.select();
    }
  });

  if (typeof navigator.share === 'function') {
    share.hidden = false;
    document.getElementById('email-invitation').hidden = true;
    share.addEventListener('click', async () => {
      status.textContent = '';
      try {
        await navigator.share({title: 'HERO Summit 2028', text, url});
      } catch (error) {
        if (error.name === 'AbortError') return;
        status.textContent = 'Sharing is unavailable. Copy or email the invitation instead.';
        document.getElementById('email-invitation').hidden = false;
      }
    });
  }
})();
