/* Accessible validation for the public MailerLite embed.
 * Valid submissions continue through MailerLite's own single opt-in flow.
 */
(() => {
  'use strict';

  const embed = document.querySelector('.ml-embedded[data-form="mWHwWK"]');
  if (!embed) return;

  function enhanceForm() {
    const form = embed.querySelector('form.ml-block-form');
    const email = form?.querySelector('input[type="email"]');
    const consent = form?.querySelector('.ml-form-checkboxRow.ml-validate-required input[type="checkbox"]');
    if (!form || !email || !consent) return false;

    // Our text errors replace browser bubbles, while retaining required semantics.
    form.noValidate = true;
    let attempted = false;
    let pendingRequest = null;
    let pendingAcceptance = null;
    let awaitingSubmission = false;
    let requestTimer;
    let observedProvider;
    // Keep this live region outside the busy form. MailerLite can hide its own
    // error element with an inline style while the request is still pending.
    const pendingStatus = document.createElement('p');
    pendingStatus.className = 'hero-newsletter-pending';
    pendingStatus.setAttribute('role', 'status');
    pendingStatus.setAttribute('aria-live', 'polite');
    pendingStatus.setAttribute('aria-atomic', 'true');
    embed.after(pendingStatus);

    function syncSignupSource() {
      // Use MailerLite's native hidden segmentation input. Cached embeds may
      // omit the newly configured field, so ensure exactly one documented input.
      // Set it before serialization, never by a separate subscription request.
      const analytics = window.HERO_NEWSLETTER_ANALYTICS;
      for (const [name, method] of [['hero_signup_source', 'source'], ['hero_signup_placement', 'placement']]) {
        const inputs = Array.from(form.querySelectorAll('input[type="hidden"]')).filter(input => input.getAttribute('name') === 'fields[' + name + ']');
        let input = inputs[0];
        if (!input) {
          input = document.createElement('input');
          input.setAttribute('type', 'hidden');
          input.setAttribute('name', 'fields[' + name + ']');
          form.append(input);
        }
        inputs.slice(1).forEach(duplicate => duplicate.remove());
        input.value = analytics?.[method]?.() || 'not_recorded';
      }
    }
    window.addEventListener('hero-newsletter-analytics-change', syncSignupSource);
    syncSignupSource();

    const summary = document.createElement('p');
    summary.className = 'hero-newsletter-error-summary';
    summary.setAttribute('role', 'alert');
    summary.setAttribute('aria-live', 'assertive');
    summary.setAttribute('aria-atomic', 'true');
    summary.hidden = true;
    form.prepend(summary);

    const requiredNote = document.createElement('p');
    requiredNote.className = 'hero-newsletter-required-note';
    requiredNote.textContent = 'Email and permission are required.';
    summary.after(requiredNote);

    // MailerLite writes transport errors into this selector, which its template omits.
    let serverError = form.querySelector('.ml-server-error');
    if (!serverError) {
      serverError = document.createElement('p');
      serverError.className = 'ml-server-error d-none hero-newsletter-server-error';
      requiredNote.after(serverError);
    }
    serverError.setAttribute('role', 'alert');
    serverError.setAttribute('aria-live', 'assertive');
    serverError.setAttribute('aria-atomic', 'true');
    serverError.tabIndex = -1;

    function field(input, name, group) {
      input.required = true;
      input.setAttribute('aria-required', 'true');
      input.setAttribute('aria-invalid', 'false');
      if (!input.id) input.id = 'hero-newsletter-' + name;

      let error = group.querySelector('.ml-field-error-message');
      if (!error) {
        error = document.createElement('p');
        error.className = 'ml-field-error-message hero-newsletter-field-error';
        group.append(error);
      }
      if (!error.id) error.id = input.id + '-error';
      const descriptions = new Set((input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
      descriptions.add(error.id);
      input.setAttribute('aria-describedby', Array.from(descriptions).join(' '));
      return { input, group, error };
    }

    const emailField = field(email, 'email', email.closest('.ml-field-group') || email.parentElement);
    const consentField = field(consent, 'permission', consent.closest('.ml-form-checkboxRow'));
    const fields = [emailField, consentField];

    // Keep the email label visible after entry. The provider currently supplies
    // only a placeholder and aria-label, so associate our label with its input.
    let emailLabel = Array.from(emailField.group.querySelectorAll('label')).find(label => label.getAttribute('for') === email.id);
    if (!emailLabel) {
      emailLabel = document.createElement('label');
      emailField.group.prepend(emailLabel);
    }
    emailLabel.classList.add('hero-newsletter-email-label');
    emailLabel.setAttribute('for', email.id);
    emailLabel.textContent = 'Email address';
    email.removeAttribute('aria-label');

    // The landing page already introduces the newsletter. Keep this provider
    // content brief without replacing any of its form or consent controls.
    const introduction = embed.querySelector('.ml-form-embedContent');
    if (introduction) {
      const title = document.createElement('h2');
      title.className = 'hero-newsletter-form-title';
      title.textContent = 'Subscribe for free';
      introduction.textContent = '';
      introduction.append(title);
    }

    function explainSignupResult() {
      const content = embed.querySelector('.ml-form-successContent');
      if (!content) return false;
      const title = document.createElement('h4');
      title.textContent = 'Thanks for signing up';
      const instructions = document.createElement('p');
      instructions.textContent = 'Your signup request was received. No email confirmation is needed for new subscriptions. The HERO Brief arrives monthly, on the second Tuesday. Already receiving The HERO Brief? You do not need to subscribe again.';
      content.classList.add('hero-newsletter-confirmation');
      content.setAttribute('role', 'status');
      content.setAttribute('aria-live', 'polite');
      content.setAttribute('aria-atomic', 'true');
      content.textContent = '';
      content.append(title, instructions);
      return true;
    }

    function updateProviderSuccess() {
      // This runs only after a successful provider response. MailerLite still
      // decides when to display its success body and manages subscriber status.
      if (explainSignupResult()) return;
      const observer = new MutationObserver(() => {
        if (explainSignupResult()) observer.disconnect();
      });
      observer.observe(embed, { childList: true, subtree: true });
    }

    const signupHelp = document.createElement('p');
    signupHelp.className = 'hero-newsletter-signup-help';
    signupHelp.id = email.id + '-signup-help';
    signupHelp.hidden = true;
    const helpLink = document.createElement('a');
    helpLink.href = 'mailto:jswisher@mednet.ucla.edu';
    helpLink.textContent = 'Email HERO Lab for signup help';
    signupHelp.append(helpLink);
    form.append(signupHelp);

    function updateSignupHelp() {
      const visible = fields.some(item => item.input.getAttribute('aria-invalid') === 'true') ||
        Boolean(serverError.textContent.trim() || pendingStatus.textContent);
      signupHelp.hidden = !visible;
      const descriptions = new Set(email.getAttribute('aria-describedby').split(/\s+/));
      if (visible) descriptions.add(signupHelp.id);
      else descriptions.delete(signupHelp.id);
      email.setAttribute('aria-describedby', Array.from(descriptions).join(' '));
    }

    // Retain the existing provider-compatible format restriction. It is not
    // the definition of valid email syntax, and does not establish deliverability.
    const providerEmailPattern = /^[a-zA-Z0-9_.+-]+@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z0-9]{2,40}$/;
    const unsupportedEmailMessage = 'This signup form does not support this email address format. Use another email address or the signup help link.';

    function emailMessage() {
      if (!email.value.trim()) return 'Please enter your email address.';
      if (!email.validity.valid) {
        return 'Enter a valid email address, such as name@example.com.';
      }
      if (!providerEmailPattern.test(email.value.trim())) return unsupportedEmailMessage;
      return '';
    }
    function consentMessage() {
      return consent.checked ? '' : 'Please confirm that you want to receive The HERO Brief.';
    }
    function setError(item, message) {
      if (item.error.textContent !== message) item.error.textContent = message;
      item.input.setAttribute('aria-invalid', String(Boolean(message)));
      item.group.classList.toggle('ml-error', Boolean(message));
      updateSignupHelp();
    }
    function updateSummary() {
      const count = fields.filter(item => item.input.getAttribute('aria-invalid') === 'true').length;
      summary.hidden = count === 0;
      const message = count ? 'Please review ' + count + (count === 1 ? ' field' : ' fields') + ' before continuing.' : '';
      if (summary.textContent !== message) summary.textContent = message;
    }
    function clearServerError() {
      if (serverError.textContent) serverError.textContent = '';
      serverError.classList.add('d-none');
      updateSignupHelp();
    }
    function showServerError(message) {
      if (serverError.textContent !== message) serverError.textContent = message;
      // Undo the provider's inline hide when HERO supplies the retry message.
      serverError.style.removeProperty('display');
      serverError.classList.remove('d-none');
      updateSignupHelp();
      serverError.focus();
    }
    function finishRequest(request) {
      if (pendingRequest !== request) return;
      window.clearTimeout(requestTimer);
      pendingRequest = null;
      pendingAcceptance = null;
      form.removeAttribute('aria-busy');
      pendingStatus.textContent = '';
      updateSignupHelp();
    }
    function observeProvider() {
      const provider = window.ml_jQuery;
      if (typeof provider !== 'function' || !provider(form).data('ml-submit-bound')) return false;
      if (observedProvider === provider) return true;
      observedProvider = provider;
      const action = new URL(form.action);
      function isSubscription(settings) {
        try {
          const url = new URL(settings.url, window.location.href);
          return url.origin === action.origin && url.pathname === action.pathname;
        } catch (_) {
          return false;
        }
      }
      // Observe the provider's public AJAX events. Its request, callback, loading
      // state, and subscriber status remain owned by MailerLite.
      provider(document).on('ajaxSend.heroNewsletter', (event, request, settings) => {
        if (!isSubscription(settings) || pendingRequest) return;
        const eligible = awaitingSubmission;
        awaitingSubmission = false;
        pendingRequest = request;
        pendingAcceptance = eligible ? window.HERO_NEWSLETTER_ANALYTICS?.beginSubmission() : null;
        form.setAttribute('aria-busy', 'true');
        requestTimer = window.setTimeout(() => {
          if (pendingRequest !== request) return;
          pendingStatus.textContent = 'Your signup is taking longer than expected. Please wait for a response before trying again.';
          updateSignupHelp();
        }, 20000);
      }).on('ajaxSuccess.heroNewsletter', (event, request, settings, response) => {
        if (!isSubscription(settings) || pendingRequest !== request) return;
        const accepted = pendingAcceptance;
        finishRequest(request);
        clearServerError();
        // Provider acceptance may include an existing subscriber. It never
        // establishes email ownership or a newly active subscription.
        if (response?.success === true && accepted) accepted();
        if (response?.success === true) updateProviderSuccess();
        if (!response?.success && !response?.fieldsToConfirm?.length && !fields.some(item => item.group.classList.contains('ml-error') || item.input.getAttribute('aria-invalid') === 'true')) {
          showServerError('Your signup could not be completed. Please try again, or open signup in a new tab.');
        }
      }).on('ajaxError.heroNewsletter', (event, request, settings) => {
        if (!isSubscription(settings) || pendingRequest !== request) return;
        finishRequest(request);
        const message = serverError.textContent.trim();
        showServerError(message || 'We could not complete your signup. Please check your connection and try again.');
      }).on('ajaxComplete.heroNewsletter', (event, request, settings) => {
        if (isSubscription(settings)) finishRequest(request);
      });
      return true;
    }

    // Capture runs before the provider's submit listener. Invalid attempts never
    // reach its subscription handler; valid attempts use it without modification.
    form.addEventListener('submit', event => {
      syncSignupSource();
      awaitingSubmission = false;
      if (pendingRequest) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      attempted = true;
      clearServerError();
      setError(emailField, emailMessage());
      setError(consentField, consentMessage());
      updateSummary();
      const firstInvalid = fields.find(item => item.input.getAttribute('aria-invalid') === 'true');
      if (firstInvalid) {
        event.preventDefault();
        event.stopImmediatePropagation();
        firstInvalid.input.focus();
      } else if (window.navigator.onLine === false || !observeProvider()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showServerError(window.navigator.onLine === false
          ? 'You appear to be offline. Check your connection and try again.'
          : 'The signup form is still loading. Please try again, or open signup in a new tab.');
      } else {
        // MailerLite starts its AJAX in its submit listener. Expire this marker
        // at the next task so a later unrelated request cannot claim the attempt.
        awaitingSubmission = true;
        window.setTimeout(() => { awaitingSubmission = false; }, 0);
      }
    }, true);

    email.addEventListener('input', () => {
      if (!attempted) return;
      if (!pendingRequest) clearServerError();
      setError(emailField, emailMessage());
      updateSummary();
    });
    consent.addEventListener('change', () => {
      if (!attempted) return;
      if (!pendingRequest) clearServerError();
      setError(consentField, consentMessage());
      updateSummary();
    });

    // Preserve provider error messages and explain any provider validation that
    // marks a field invalid without supplying its own text.
    new MutationObserver(() => {
      let providerRejection = false;
      fields.forEach(item => {
        const markedInvalid = item.group.classList.contains('ml-error') || item.input.getAttribute('aria-invalid') === 'true';
        if (!markedInvalid) return;
        if (item.input.getAttribute('aria-invalid') !== 'true') {
          item.input.setAttribute('aria-invalid', 'true');
          providerRejection = true;
        }
        if (item.error.textContent.trim()) return;
        item.error.textContent = item === emailField
          ? emailMessage() || 'The signup service could not accept this email address. Use another email address or the signup help link.'
          : 'Please confirm that you want to receive The HERO Brief.';
        providerRejection = true;
      });
      if (providerRejection && attempted) {
        updateSignupHelp();
        updateSummary();
        fields.find(item => item.input.getAttribute('aria-invalid') === 'true')?.input.focus();
      }
    }).observe(form, { subtree: true, attributes: true, attributeFilter: ['aria-invalid', 'class'], childList: true, characterData: true });

    return true;
  }

  // The provider injects its public form asynchronously.
  if (enhanceForm()) return;
  const observer = new MutationObserver(() => {
    if (enhanceForm()) observer.disconnect();
  });
  observer.observe(embed, { childList: true, subtree: true });
})();
