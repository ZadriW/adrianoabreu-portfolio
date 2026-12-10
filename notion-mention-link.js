/**
 * Notion Mention Link — Opção A (metadados estáticos).
 * Hover/focus abre preview card com favicon, título e descrição.
 */
(function () {
  'use strict';

  const OPEN_DELAY = 180;
  const CLOSE_DELAY = 120;
  const PREVIEW_WIDTH = 320;

  let activePreview = null;
  let openTimer = null;
  let closeTimer = null;
  let activeTrigger = null;

  function normalizeKey(href) {
    if (!href) return '';
    const trimmed = href.trim();
    if (/^mailto:/i.test(trimmed)) {
      return trimmed.toLowerCase();
    }
    try {
      const u = new URL(trimmed, window.location.href);
      u.hash = '';
      let path = u.pathname.replace(/\/+$/, '') || '';
      return (u.origin + path).toLowerCase();
    } catch {
      return trimmed.toLowerCase();
    }
  }

  function getMetadata(href) {
    const catalog = window.LINK_PREVIEWS || {};
    const key = normalizeKey(href);
    if (catalog[key]) return catalog[key];

    // Fallback: match by pathname for github.com without trailing slash quirks
    for (const [k, meta] of Object.entries(catalog)) {
      if (normalizeKey(k) === key || normalizeKey(meta.url) === key) return meta;
    }
    return null;
  }

  function t(key, fallback) {
    if (typeof I18N !== 'undefined' && typeof I18N.t === 'function') {
      const v = I18N.t(key);
      if (v && v !== key) return v;
    }
    return fallback;
  }

  function resolveMeta(meta) {
    const siteName = t(meta.siteNameKey, meta.siteName);
    return {
      url: meta.url,
      domain: meta.domain,
      siteName,
      favicon: meta.favicon,
      title: t(meta.titleKey, meta.title),
      description: t(meta.descKey, meta.description),
      compactDisplay: meta.compactDisplay || 'domain',
    };
  }

  function createIcon(src, label, sizeClass) {
    const wrap = document.createElement('span');
    wrap.className = 'nml-icon ' + (sizeClass || '');
    wrap.setAttribute('aria-hidden', 'true');

    if (!src) {
      wrap.classList.add('nml-icon-fallback');
      wrap.textContent = (label || '?').charAt(0).toUpperCase();
      return wrap;
    }

    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => {
      wrap.classList.add('nml-icon-fallback');
      wrap.textContent = (label || '?').charAt(0).toUpperCase();
      img.remove();
    });
    wrap.appendChild(img);
    return wrap;
  }

  function createExternalIcon() {
    const icon = document.createElement('span');
    icon.className = 'nml-external-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9 9 3M4 3h5v5"/></svg>';
    return icon;
  }

  function buildChipContent(el, meta) {
    const resolved = resolveMeta(meta);
    const isCompact =
      el.classList.contains('proj-featured-link') ||
      el.closest('.pc-links') ||
      el.dataset.mentionCompact === 'true';

    // data-mention="plain": mantém o texto do link, só adiciona o preview
    if (el.dataset.mention === 'plain') {
      el.classList.add('notion-mention--plain');
      return;
    }

    el.classList.add('notion-mention');
    if (isCompact) el.classList.add('notion-mention--compact');
    if (isCompact && resolved.compactDisplay === 'siteNameOnly') {
      el.classList.add('notion-mention--name-only');
    }

    // Contact cards: swap FA icon for site favicon, keep card layout
    if (el.classList.contains('contact-card')) {
      el.classList.add('notion-mention--card');
      const fa = el.querySelector('i');
      if (fa) {
        const icon = createIcon(resolved.favicon, resolved.siteName, 'nml-icon--card');
        fa.replaceWith(icon);
      }
      return;
    }

    // Hero socials: keep icons, only preview
    if (el.closest('.hero-socials')) {
      el.classList.add('notion-mention--icon');
      return;
    }

    el.replaceChildren();

    if (isCompact && resolved.compactDisplay === 'siteNameOnly') {
      el.appendChild(createIcon(resolved.favicon, resolved.siteName));
      const site = document.createElement('span');
      site.className = 'nml-site';
      site.textContent = resolved.siteName;
      el.appendChild(site);
      el.appendChild(createExternalIcon());
      return;
    }

    el.appendChild(createIcon(resolved.favicon, resolved.siteName));

    if (!isCompact) {
      const site = document.createElement('span');
      site.className = 'nml-site';
      site.textContent = resolved.siteName;
      el.appendChild(site);

      const sep = document.createElement('span');
      sep.className = 'nml-sep';
      sep.setAttribute('aria-hidden', 'true');
      sep.textContent = '·';
      el.appendChild(sep);

      const title = document.createElement('span');
      title.className = 'nml-title';
      title.textContent = resolved.title;
      el.appendChild(title);
    } else {
      const site = document.createElement('span');
      site.className = 'nml-site';
      site.textContent = resolved.domain;
      el.appendChild(site);
      el.appendChild(createExternalIcon());
    }
  }

  function createPreview(meta) {
    const resolved = resolveMeta(meta);
    const card = document.createElement('div');
    card.className = 'nml-preview';
    card.setAttribute('role', 'tooltip');

    const body = document.createElement('div');
    body.className = 'nml-preview-body';

    const title = document.createElement('p');
    title.className = 'nml-preview-title';
    title.textContent = resolved.title;

    const desc = document.createElement('p');
    desc.className = 'nml-preview-desc';
    desc.textContent = resolved.description;

    const footer = document.createElement('div');
    footer.className = 'nml-preview-footer';
    footer.appendChild(createIcon(resolved.favicon, resolved.siteName, 'nml-icon--lg'));
    const domain = document.createElement('span');
    domain.textContent = resolved.domain;
    footer.appendChild(domain);

    body.appendChild(title);
    body.appendChild(desc);
    body.appendChild(footer);
    card.appendChild(body);
    return card;
  }

  function clearTimers() {
    if (openTimer) {
      clearTimeout(openTimer);
      openTimer = null;
    }
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
  }

  function hidePreview() {
    clearTimers();
    if (activePreview) {
      activePreview.classList.remove('is-open');
      const node = activePreview;
      setTimeout(() => node.remove(), 160);
      activePreview = null;
    }
    if (activeTrigger) {
      activeTrigger.setAttribute('aria-expanded', 'false');
      activeTrigger = null;
    }
  }

  function positionPreview(trigger, preview) {
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(PREVIEW_WIDTH, window.innerWidth - 24);
    preview.style.width = width + 'px';

    let left = rect.left;
    if (left + width > window.innerWidth - 12) {
      left = window.innerWidth - width - 12;
    }
    if (left < 12) left = 12;

    const spaceBelow = window.innerHeight - rect.bottom;
    const preferBelow = spaceBelow >= 180 || spaceBelow >= rect.top;

    preview.style.left = left + 'px';
    if (preferBelow) {
      preview.style.top = rect.bottom + 8 + 'px';
      preview.classList.remove('nml-preview--above');
    } else {
      preview.style.top = 'auto';
      preview.style.bottom = window.innerHeight - rect.top + 8 + 'px';
      preview.classList.add('nml-preview--above');
    }
  }

  function showPreview(trigger, meta) {
    clearTimers();
    if (activeTrigger === trigger && activePreview) return;

    hidePreview();
    activeTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');

    const preview = createPreview(meta);
    document.body.appendChild(preview);
    activePreview = preview;
    positionPreview(trigger, preview);

    requestAnimationFrame(() => {
      preview.classList.add('is-open');
    });

    preview.addEventListener('mouseenter', () => clearTimers());
    preview.addEventListener('mouseleave', () => scheduleHide());
  }

  function scheduleShow(trigger, meta) {
    clearTimers();
    openTimer = setTimeout(() => showPreview(trigger, meta), OPEN_DELAY);
  }

  function scheduleHide() {
    clearTimers();
    closeTimer = setTimeout(hidePreview, CLOSE_DELAY);
  }

  function enhance(el) {
    if (el.dataset.mentionReady === '1') return;
    const meta = getMetadata(el.getAttribute('href'));
    if (!meta) return;

    el.dataset.mentionReady = '1';
    buildChipContent(el, meta);

    if (!el.hasAttribute('aria-haspopup')) {
      el.setAttribute('aria-haspopup', 'true');
      el.setAttribute('aria-expanded', 'false');
    }

    el.addEventListener('mouseenter', () => scheduleShow(el, meta));
    el.addEventListener('mouseleave', scheduleHide);
    el.addEventListener('focus', () => scheduleShow(el, meta));
    el.addEventListener('blur', scheduleHide);
  }

  function refreshLabels() {
    document.querySelectorAll('a[data-mention-ready="1"]').forEach((el) => {
      const meta = getMetadata(el.getAttribute('href'));
      if (!meta) return;
      // Rebuild chip text on language change (non-card / non-icon)
      if (
        el.classList.contains('notion-mention--card') ||
        el.classList.contains('notion-mention--icon') ||
        el.classList.contains('notion-mention--plain')
      ) {
        return;
      }
      el.dataset.mentionReady = '0';
      enhance(el);
    });
  }

  function init() {
    const catalog = window.LINK_PREVIEWS || {};
    document.querySelectorAll('a[href]').forEach((a) => {
      if (a.closest('#cform-error') || a.dataset.mention === 'off') return; /* off: link sem chip nem prévia */
      const key = normalizeKey(a.getAttribute('href'));
      if (!key) return;
      if (catalog[key] || getMetadata(a.getAttribute('href'))) {
        enhance(a);
      }
    });
  }

  document.addEventListener('scroll', () => {
    if (activePreview && activeTrigger) {
      positionPreview(activeTrigger, activePreview);
    }
  }, true);

  window.addEventListener('resize', hidePreview);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hidePreview();
  });

  document.addEventListener('langchange', () => {
    // Force rebuild chips with translated strings
    document.querySelectorAll('a[data-mention-ready="1"]').forEach((el) => {
      if (
        el.classList.contains('notion-mention--card') ||
        el.classList.contains('notion-mention--icon') ||
        el.classList.contains('notion-mention--plain')
      ) {
        return;
      }
      delete el.dataset.mentionReady;
      el.classList.remove('notion-mention', 'notion-mention--compact', 'notion-mention--name-only');
    });
    hidePreview();
    init();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.NotionMentionLink = { init, refreshLabels, hidePreview };
})();
