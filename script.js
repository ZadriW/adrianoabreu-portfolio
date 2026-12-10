/* ============================================================
   ADRIANO ABREU — PORTFOLIO
   script.js
   ============================================================ */

/* ── LOADER 0 → 100% ─────────────────────────────────────── */
(function () {
  const loader = document.getElementById('loader');
  const fill   = document.getElementById('loader-fill');
  const count  = document.getElementById('loader-count');
  const root   = document.documentElement;
  const name   = loader?.querySelector('.loader-name');
  if (!loader) return;

  function ready() {
    root.classList.remove('is-loading');
    document.querySelector('#hero .slide-up')?.classList.add('is-on');
    document.dispatchEvent(new Event('portfolio-ready'));
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { ready(); loader.remove(); return; }

  /* uma span por letra: --i escalona o wipe da esquerda para a direita */
  name.innerHTML = name.textContent.trim().replace(/\S/g, (ch, i) => `<span style="--i:${i}">${ch}</span>`);
  let drawn = false;
  name.lastElementChild.addEventListener('animationend', () => { drawn = true; }, { once: true });
  setTimeout(() => { drawn = true; }, 5000); /* se o animationend não vier, não trava */

  /* o nome já encaixado, o preto abre: o hero entra, o header surge por baixo das bandas */
  let opened = false;
  function open() {
    if (opened) return;
    opened = true;
    ready();
    loader.classList.add('is-open');
    setTimeout(() => loader.remove(), 1300); /* 1.2s das bandas + folga */
  }

  /* FLIP ainda sobre o preto: o layout final entra de uma vez e só o transform anima, do
     pose grande e centrado até o repouso sobre o .nav-name, que depois surge idêntico por baixo */
  function dock() {
    const target = document.querySelector('.nav-name');
    const first = name.getBoundingClientRect();
    const last = target && target.getBoundingClientRect();
    if (last && last.width) {
      const cs = getComputedStyle(target);
      Object.assign(name.style, { position: 'fixed', left: last.left + 'px', top: last.top + 'px', fontSize: cs.fontSize, letterSpacing: cs.letterSpacing, transformOrigin: '0 0', transition: 'none' });
      const now = name.getBoundingClientRect();
      name.style.transform = `translate(${first.left - now.left}px, ${first.top - now.top}px) scale(${first.width / now.width})`;
      void name.offsetWidth;
      name.style.transition = '';
      name.style.transform = 'none';
    } else {
      name.style.opacity = '0'; /* no celular só a marca aparece: o nome some no lugar */
    }
    name.addEventListener('transitionend', open, { once: true });
    setTimeout(open, 1000); /* fallback se transitionend não disparar */
  }

  const DURATION = 1600; /* fecha junto com o fim do wipe (1s + 11 × .06s) */
  const start = performance.now();
  const easeOut = t => 1 - Math.pow(1 - t, 3);

  /* contador por tempo; o 100% só fecha quando as fontes carregaram e o nome terminou de varrer */
  const fontsReady = (document.fonts && document.fonts.ready) || Promise.resolve();
  let fontsDone = false;
  fontsReady.then(() => { fontsDone = true; });

  function tick(now) {
    const t = Math.min(1, (now - start) / DURATION);
    let pct = Math.round(easeOut(t) * 100);
    if (pct >= 100 && !(fontsDone && drawn) && now - start < 5000) pct = 99;
    count.textContent = pct;
    fill.style.width = pct + '%';
    if (pct < 100) { requestAnimationFrame(tick); return; }
    setTimeout(() => loader.classList.add('is-full'), 200); /* o contador some seco, sem fade */
    setTimeout(dock, 400);
  }
  requestAnimationFrame(tick);
})();

/* ── SPECIAL TEXT (scramble do Spell UI) no kicker do hero, a cada 5 s ─
   O texto real fica num span só para leitores de tela; o animado é aria-hidden. */
(function () {
  const out = document.querySelector('.hero-kicker .scramble');
  const src = document.querySelector('.hero-kicker .sr-only');
  if (!out || !src) return;

  const CHARS = '_!X$0-+*#', SPEED = 12, EVERY = 5000;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = prev => { let c; do { c = CHARS[Math.random() * CHARS.length | 0]; } while (c === prev); return c; };
  let timer = null, next = null, started = false, visible = true;

  function run() {
    clearInterval(timer);
    clearTimeout(next);
    const text = src.textContent.trim();
    const n = text.length;
    out.parentNode.dataset.texto = text; /* a caixa reservada (style.css) acompanha o idioma */
    if (reduce || !visible) { out.textContent = text; return; }
    let step = 0, phase = 1;
    timer = setInterval(() => {
      let chars = [];
      if (phase === 1) {
        const len = Math.min(step + 1, n);
        for (let i = 0; i < len; i++) chars.push(rnd(chars[i - 1]));
        for (let i = len; i < n; i++) chars.push(' ');
        if (++step >= n * 2) { phase = 2; step = 0; }
      } else {
        const revealed = Math.floor(step / 2);
        for (let i = 0; i < revealed && i < n; i++) chars.push(text[i]);
        if (revealed < n) chars.push(step % 2 === 0 ? '_' : rnd());
        for (let i = chars.length; i < n; i++) chars.push(rnd());
        if (++step >= n * 2) { chars = text.split(''); clearInterval(timer); next = setTimeout(run, EVERY); }
      }
      out.textContent = chars.join('');
    }, SPEED);
  }

  const start = () => { started = true; run(); };
  if (document.getElementById('loader')) document.addEventListener('portfolio-ready', start, { once: true });
  else start();
  document.addEventListener('langchange', run);
  /* fora da tela o scramble só gastaria layout a cada 12 ms por baixo da rolagem (no celular, ~10 ms por quadro) */
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (started) run(); }).observe(out);
})();

/* ── SOBRE: painel se expande conforme entra na tela ─────────── */
(function () {
  const about = document.getElementById('about');
  if (!about || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  /* no celular, trocar a clip-path a cada quadro repinta a seção inteira durante a rolagem:
     a expansão vira uma transição única (style.css) quando o topo da seção passa dos 60% da tela */
  if (window.matchMedia('(max-width: 768px)').matches) {
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return;
      about.style.setProperty('--x', '0');
      io.disconnect();
    }, { rootMargin: '0px 0px -40% 0px' }).observe(about);
    return;
  }
  let ticking = false;
  function update() {
    ticking = false;
    const vh = window.innerHeight;
    /* a seção entra recuada e só começa a expandir com o topo a 60% da tela,
       terminando a 20%: a animação acontece com a seção já bem visível */
    const p = Math.min(1, Math.max(0, (vh * 0.6 - about.getBoundingClientRect().top) / (vh * 0.4)));
    about.style.setProperty('--x', (Math.pow(1 - p, 2)).toFixed(3));
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  document.addEventListener('portfolio-scroll', onScroll);
  update();
})();

/* ── PROJETOS: carrossel com arrasto ──────────────────────────
   A fileira (.cards) rola nativamente; no mouse, clicar e segurar arrasta
   a rolagem com inércia, e os cards encolhem/inclinam enquanto seguem o ponteiro. */
(function () {
  const carousel = document.querySelector('.carousel');
  const cards = carousel && carousel.querySelector('.cards');
  if (!cards) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let dragging = false, moved = false, startX = 0, startScroll = 0, lastX = 0, lastT = 0, vel = 0, raf = null;

  function stopInertia() { if (raf) cancelAnimationFrame(raf); raf = null; }
  function inertia() {
    if (Math.abs(vel) < 0.02) { raf = null; return; }
    cards.scrollLeft -= vel * 16;
    vel *= 0.94;
    raf = requestAnimationFrame(inertia);
  }

  cards.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    stopInertia();
    dragging = true; moved = false;
    startX = lastX = e.clientX; startScroll = cards.scrollLeft; lastT = e.timeStamp; vel = 0;
    carousel.classList.add('is-pressed');
  });

  cards.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (!moved) {
      /* só vira arrasto depois de 6 px; antes disso é um clique comum e o link recebe o click.
         A captura entra aqui, e não no pointerdown, porque ela redireciona o click para a fileira */
      if (Math.abs(dx) <= 6) return;
      moved = true;
      cards.setPointerCapture(e.pointerId);
      cards.classList.add('is-dragging');
    }
    cards.scrollLeft = startScroll - dx;
    const dt = Math.max(1, e.timeStamp - lastT);
    vel = (e.clientX - lastX) / dt;
    lastX = e.clientX; lastT = e.timeStamp;
    if (!reduce) cards.style.setProperty('--skew', clamp(-vel * 6, -4, 4).toFixed(2) + 'deg');
  });

  function release(e) {
    if (!dragging) return;
    dragging = false;
    cards.classList.remove('is-dragging');
    carousel.classList.remove('is-pressed');
    cards.style.setProperty('--skew', '0deg');
    if (moved) {
      /* soltar depois de arrastar não pode abrir o link que estava sob o ponteiro */
      cards.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true });
      if (!reduce && e.timeStamp - lastT < 80) raf = requestAnimationFrame(inertia);
    }
  }
  cards.addEventListener('pointerup', release);
  /* imagens e links são arrastáveis por padrão; o drag nativo cancela o ponteiro e trava o carrossel */
  cards.addEventListener('dragstart', e => e.preventDefault());
  cards.addEventListener('pointercancel', release);

  /* cursor "Arraste" segue o mouse sobre a fileira */
  carousel.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') carousel.classList.add('has-cursor'); });
  carousel.addEventListener('pointerleave', () => carousel.classList.remove('has-cursor', 'over-link'));
  carousel.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    /* sobre um link a bolinha some e volta o cursor de mão; durante o arrasto ela fica */
    if (!moved || !dragging) carousel.classList.toggle('over-link', !!e.target.closest('a'));
    const r = carousel.getBoundingClientRect();
    carousel.style.setProperty('--cx', (e.clientX - r.left) + 'px');
    carousel.style.setProperty('--cy', (e.clientY - r.top) + 'px');
  });
})();

/* ── STRIP TEXT REVEAL: títulos de seção ([data-strip]) entram quando aparecem na tela ─
   Quebra o título nas linhas que o navegador formou (cada palavra vira um span; as que dividem
   o mesmo offsetTop são uma linha; <br> força quebra) e embrulha cada linha com a faixa. Refaz a
   quebra quando a largura muda e quando alguém reescreve o título (i18n, troca de aba em Formação). */
(function () {
  const titles = document.querySelectorAll('[data-strip]');
  if (!titles.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function split(title) {
    const raw = title.dataset.stripRaw;
    title.innerHTML = raw.split(/<br\s*\/?>/i)
      .map(seg => seg.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ')).join('<br>');
    const lines = [];
    title.querySelectorAll('span').forEach(w => {
      const last = lines[lines.length - 1];
      if (last && last.top === w.offsetTop) last.words.push(w.textContent);
      else lines.push({ top: w.offsetTop, words: [w.textContent] });
    });
    title.replaceChildren(...lines.flatMap((l, i) => {
      const line = document.createElement('span');
      line.className = 'strip-line';
      line.style.setProperty('--d', (i * .15).toFixed(2) + 's');
      const text = document.createElement('span');
      text.className = 'strip-text';
      text.textContent = l.words.join(' ');
      line.append(text);
      return i ? [document.createElement('br'), line] : [line];
    }));
  }

  const tr = document.getElementById('tr');
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const show = () => e.target.classList.add('is-on');
    /* por baixo do painel da transição de seção o título já "intersecta": espera o painel sair */
    if (tr && tr.classList.contains('is-active')) document.addEventListener('section-transition-end', show, { once: true });
    else show();
  /* só dispara com o título inteiro acima do terço de baixo da tela: assim a revelação acontece
     com o título já em foco, não assim que ele espia pela borda inferior. .98 e não 1: com medidas
     fracionárias a razão pode parar em .999 e o título ficaria recortado para sempre */
  }), { threshold: .98, rootMargin: '0px 0px -33% 0px' });

  titles.forEach(title => {
    title.dataset.stripRaw = title.innerHTML;
    split(title);
    io.observe(title);
    /* título reescrito por fora (não tem mais .strip-line): captura o texto novo e quebra de novo */
    new MutationObserver(() => {
      if (title.querySelector('.strip-line')) return;
      title.dataset.stripRaw = title.innerHTML;
      split(title);
    }).observe(title, { childList: true, characterData: true, subtree: true });
    let w = title.clientWidth;
    new ResizeObserver(() => { if (title.clientWidth !== w) { w = title.clientWidth; split(title); } }).observe(title);
  });
})();

/* ── NAVBAR scroll state (throttle via rAF) ──────────────── */
const navbar = document.getElementById('navbar');
let navScrollTicking = false;

function updateNavbarScrollState() {
  const scrollTop = typeof portfolioGetScrollTop === 'function'
    ? portfolioGetScrollTop()
    : (window.scrollY || 0);
  navbar.classList.toggle('scrolled', scrollTop > 20);
}

function onPageScroll() {
  if (navScrollTicking) return;
  navScrollTicking = true;
  requestAnimationFrame(() => {
    updateNavbarScrollState();
    updateActiveSection();
    navScrollTicking = false;
  });
}

window.addEventListener('scroll', onPageScroll, { passive: true });
document.addEventListener('portfolio-scroll', onPageScroll);

/* ── ACTIVE nav link highlight ───────────────────────────── */
const sections = document.querySelectorAll('section[id]');
const links    = document.querySelectorAll('.dock a[href^="#"]');
let activeSectionId = null;
let dockLockUntil = 0; /* clique no dock fixa o destino e segura o observador até o scroll chegar */

function setActiveSection(id) {
  activeSectionId = id;
  links.forEach(l => l.classList.toggle('active-link', l.getAttribute('href') === '#' + id));
  document.dispatchEvent(new Event('dock-active'));
}

/* A seção ativa é a última cujo topo já passou uma linha a 35% da altura da tela. Uma linha só
   muda uma vez por fronteira: o observador de interseção comparava apenas as seções que cruzavam
   um limiar naquele instante e alternava entre as duas vizinhas. */
const ids = [...sections].map(s => s.id);
function updateActiveSection() {
  if (performance.now() < dockLockUntil) return;
  const line = innerHeight * 0.35;
  let k = 0;
  sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) k = i; });
  /* seção sem palavra no dock (tecnologias, contato) conta como a anterior que tem; o topo esconde a pílula */
  while (k > 0 && !document.querySelector(`.dock a[href="#${ids[k]}"]`)) k--;
  /* histerese: voltar para a seção anterior exige que a atual tenha descido 24px além da linha */
  const k0 = ids.indexOf(activeSectionId);
  if (k < k0 && sections[k0].getBoundingClientRect().top <= line + 24) return;
  if (ids[k] !== activeSectionId) setActiveSection(ids[k]);
}

/* ── ÂNCORAS: transição de seção (ref. Autopilot) ─────────────
   Clicar numa âncora cobre a tela (página encolhe numa moldura, painel pontilhado sobe
   com a marca), a página salta para a seção por baixo e o painel descobre. Tempos, curvas
   e medidas do original; com movimento reduzido, só a rolagem suave de antes. */
(function () {
  const tr = document.getElementById('tr');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const EXPO_OUT = 'cubic-bezier(.16, 1, .3, 1)', EXPO_IN = 'cubic-bezier(.7, 0, .84, 0)', CUSTOM = 'cubic-bezier(.215, .61, .355, 1)';
  let busy = false;

  function smooth(target) {
    if (typeof portfolioScrollToSection === 'function') portfolioScrollToSection(target);
    else window.scrollTo({ top: target.offsetTop - navbar.offsetHeight - 16, behavior: 'smooth' });
  }
  function jump(target) {
    if (typeof portfolioJumpToSection === 'function') portfolioJumpToSection(target);
    else window.scrollTo(0, target.offsetTop - navbar.offsetHeight);
  }
  /* cancelar uma animação rejeita o finished: silencia, porque é o fluxo normal da limpeza */
  const run = (el, kf, opts) => el.animate(kf, { fill: 'forwards', ...opts }).finished.catch(() => {});
  /* a escala gira em torno do centro da viewport: origem no sistema de cada elemento */
  function center(parts) {
    parts.forEach(el => {
      const r = el.getBoundingClientRect();
      el.style.transformOrigin = `${innerWidth / 2 - r.left}px ${innerHeight / 2 - r.top}px`;
    });
  }

  async function go(target) {
    busy = true;
    const dim = tr.querySelector('.tr-dim'), panel = tr.querySelector('.tr-panel'), frame = tr.querySelector('.tr-frame');
    const parts = [...document.querySelectorAll('#navbar, .dock, body > section, body > footer')];
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const m = innerWidth >= 768 ? { margin: 2 * rem, radius: 2.9375 * rem } : { margin: rem, radius: 1.5 * rem };
    const I = Math.max(0, m.margin - 1), R = innerHeight - I; /* o painel passa 1px por baixo da moldura */
    const below = `inset(${R}px ${I}px ${I}px ${I}px)`, covered = `inset(${I}px ${I}px ${I}px ${I}px)`, above = `inset(${I}px ${I}px ${R}px ${I}px)`;
    const shift = innerHeight * .1;
    /* `scale` (propriedade individual) e não `transform`: o dock se centraliza com `translate: -50% 0`,
       que fica fora da escala; um transform animado apagaria esse deslocamento */
    const scale = (from, to, duration, easing) => parts.map(el => run(el, { scale: [String(from), String(to)] }, { duration, easing }));

    tr.classList.add('is-active');
    center(parts);
    scale(1, .96, 450, EXPO_OUT);
    run(dim, { opacity: [0, .1] }, { duration: 450, easing: EXPO_OUT });
    await run(frame, { inset: ['0px', `${m.margin}px`], borderRadius: ['0px', `${m.radius}px`] }, { duration: 650, easing: CUSTOM });
    await run(panel, { clipPath: [below, covered], '--cover-shift': [`${shift}px`, '0px'] }, { duration: 850, easing: EXPO_OUT });
    const coveredAt = performance.now();

    /* por baixo do painel ninguém vê: tira a escala (medir a página encolhida errava o salto
       em dezenas de px), salta e recentra a escala na nova posição */
    parts.forEach(el => el.getAnimations().forEach(a => a.cancel()));
    jump(target);
    center(parts);
    scale(.96, .96, 0, 'linear');
    await new Promise(r => setTimeout(r, Math.max(0, 100 - (performance.now() - coveredAt))));

    await run(panel, { clipPath: [covered, above], '--cover-shift': ['0px', `${-shift}px`] }, { duration: 850, easing: EXPO_IN });
    await Promise.all([
      run(frame, { inset: [`${m.margin}px`, '0px'], borderRadius: [`${m.radius}px`, '0px'] }, { duration: 650, easing: CUSTOM }),
      run(dim, { opacity: [.1, 0] }, { duration: 650, easing: CUSTOM }),
      ...scale(.96, 1, 650, CUSTOM),
    ]);
    [dim, panel, frame, ...parts].forEach(el => el.getAnimations().forEach(a => a.cancel()));
    parts.forEach(el => { el.style.transformOrigin = ''; });
    tr.classList.remove('is-active');
    busy = false;
    document.dispatchEvent(new Event('section-transition-end'));
  }

  document.querySelectorAll('a[href^="#"]:not([data-drawer-open])').forEach(anchor => {
    anchor.addEventListener('click', e => {
      const href = anchor.getAttribute('href');
      const target = href.length > 1 && document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      if (busy) return; /* como no original, uma navegação não interrompe a outra */
      if (!tr || reduce.matches) smooth(target);
      else go(target).catch(err => { console.error(err); tr.classList.remove('is-active'); busy = false; smooth(target); });
    });
  });
})();

/* ── XHR intercept: remove cf-turnstile-response do payload do Pageclip ──
   O Pageclip serializa o form com formToJSON() ANTES de chamar onSubmit(),
   portanto manipulações no onSubmit chegam tarde demais. A única camada
   confiável é interceptar o XHR.send() antes de o corpo sair pela rede. */
(function () {
  'use strict';
  var _xhrSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (body) {
    if (typeof body === 'string' && body.indexOf('cf-turnstile-response') !== -1) {
      try {
        var obj = JSON.parse(body);
        delete obj['cf-turnstile-response'];
        body = JSON.stringify(obj);
      } catch (_) {
        /* fallback para body url-encoded */
        body = body.split('&')
          .filter(function (p) { return p.indexOf('cf-turnstile-response') !== 0; })
          .join('&');
      }
    }
    return _xhrSend.call(this, body);
  };
})();

/* ── CONTACT FORM (Pageclip + Turnstile + honeypot) ──────── */
(function () {
  'use strict';

  const form          = document.getElementById('contact-form');
  const success       = document.getElementById('cform-success');
  const errorBox      = document.getElementById('cform-error');
  const errorMsg      = document.getElementById('cform-error-msg');
  const honeypot      = document.getElementById('cf-website');
  const captchaEl     = document.getElementById('turnstile-widget');
  const captchaErr    = document.getElementById('cform-captcha-error');
  const captchaStatus = document.getElementById('cf-captcha-status');

  if (!form || typeof Pageclip === 'undefined') return;

  const fields = form.querySelectorAll('[required]');
  let widgetId     = null;   // ID retornado por turnstile.render()
  let captchaDone  = false;  // true somente após callback de sucesso do Turnstile

  /* ── Utilidades de status ── */
  function t(key) { return (typeof I18N !== 'undefined') ? I18N.t(key) : key; }

  function setStatus(approved) {
    if (captchaStatus) captchaStatus.value = approved ? t('contact.captcha.approved') : t('contact.captcha.rejected');
  }

  function showCaptchaError() {
    if (!captchaErr) return;
    captchaErr.textContent = t('contact.error.captcha');
    captchaErr.hidden = false;
  }

  function hideCaptchaError() {
    if (!captchaErr) return;
    captchaErr.hidden = true;
  }

  function hideFeedback() {
    success.classList.remove('is-visible');
    errorBox.classList.remove('is-visible');
    hideCaptchaError();
  }

  /* ── Estados do formulário ── */
  function showSuccess() {
    hideFeedback();
    form.style.display = 'none';
    success.classList.add('is-visible');
    doResetCaptcha();
  }

  function showError(message) {
    hideFeedback();
    form.style.display = '';
    errorMsg.innerHTML = message;
    errorBox.classList.add('is-visible');
    doResetCaptcha();
  }

  /* ── Turnstile ── */
  function doResetCaptcha() {
    captchaDone = false;
    setStatus(false);
    if (typeof turnstile !== 'undefined' && widgetId !== null) {
      try { turnstile.reset(widgetId); } catch (_) {}
    }
  }

  function initTurnstile() {
    const siteKey = window.PORTFOLIO_SECURITY && window.PORTFOLIO_SECURITY.turnstileSiteKey;
    if (!siteKey || !captchaEl || typeof turnstile === 'undefined') return;

    /* Evita renderizar dois widgets no mesmo container */
    if (widgetId !== null) {
      try { turnstile.remove(widgetId); } catch (_) {}
      widgetId = null;
    }
    if (captchaEl.querySelector('iframe')) return;

    widgetId = turnstile.render(captchaEl, {
      sitekey:  siteKey,
      theme:    'light',   /* o painel de contato é areia (claro) */
      language: (typeof I18N !== 'undefined' && I18N.currentLang === 'pt-BR') ? 'pt-BR' : ((typeof I18N !== 'undefined') ? I18N.currentLang : 'pt-BR'),
      callback: function () {
        captchaDone = true;
        setStatus(true);
        hideCaptchaError();
      },
      'expired-callback': function () {
        captchaDone = false;
        setStatus(false);
      },
      'error-callback': function () {
        captchaDone = false;
        setStatus(false);
      },
    });
  }

  /* Aguarda o script do Turnstile carregar (tem defer no <head>) */
  function waitForTurnstile(attempts) {
    attempts = attempts || 0;
    if (typeof turnstile !== 'undefined') { initTurnstile(); return; }
    if (attempts < 60) setTimeout(function () { waitForTurnstile(attempts + 1); }, 200);
  }

  /* ── Validação de campos ── */
  function validateField(el) {
    var v = el.value.trim();
    var bad = v === ''
      || (el.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
      || (el.maxLength > 0 && v.length > el.maxLength);
    el.classList.toggle('invalid', bad);
    return !bad;
  }

  fields.forEach(function (f) {
    f.addEventListener('input', function () { validateField(f); });
    f.addEventListener('blur',  function () { validateField(f); });
  });

  /* ── Init ── */
  hideFeedback();
  setStatus(false);

  /* O formulário fica no painel lateral, fechado ao carregar: o Turnstile só é renderizado
     quando o painel abre, porque dentro de um <dialog> fechado o widget não tem tamanho */
  const drawer = form.closest('dialog');
  const visible = () => !drawer || drawer.open;
  if (visible()) waitForTurnstile();
  if (drawer) drawer.addEventListener('cdrawer:open', function () { if (widgetId === null) waitForTurnstile(); });

  document.addEventListener('langchange', function () {
    hideCaptchaError();
    setStatus(captchaDone);
    /* Re-renderiza com o novo idioma (já, se o painel estiver aberto; senão, na próxima abertura) */
    if (widgetId !== null && typeof turnstile !== 'undefined') { try { turnstile.remove(widgetId); } catch (_) {} }
    widgetId = null;
    if (captchaEl) captchaEl.innerHTML = '';
    if (visible()) waitForTurnstile();
  });

  /* ── Validação antes do Pageclip ──
     O Pageclip liga o carregamento do botão antes de chamar onSubmit e, se onSubmit devolve false,
     nunca desliga: o botão ficava travado e desabilitado. Por isso a validação roda na captura,
     no contêiner do formulário, e o envio inválido nem chega ao handler do Pageclip. */
  function canSend() {
    /* 1. Honeypot */
    if (honeypot && honeypot.value.trim() !== '') {
      showError(t('contact.error.honeypot'));
      return false;
    }

    /* 2. Campos obrigatórios: foco no primeiro inválido */
    var firstBad = null;
    fields.forEach(function (f) { if (!validateField(f) && !firstBad) firstBad = f; });
    if (firstBad) { firstBad.focus(); return false; }

    /* 3. Captcha */
    if (!captchaDone) {
      setStatus(false);
      showCaptchaError();
      if (captchaEl) captchaEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  }

  form.parentNode.addEventListener('submit', function (e) {
    if (e.target !== form || canSend()) return;
    e.preventDefault();
    e.stopPropagation();
  }, true);

  /* ── Pageclip ── */
  Pageclip.form(form, {
    onSubmit: function () {
      /* Aprovado — o token cf-turnstile-response é removido pelo intercept
         do XHR.send() definido acima; aqui só atualizamos o campo legível */
      setStatus(true);
      hideFeedback();
      /* retorna undefined → Pageclip prossegue com o envio */
    },

    onResponse: function (error) {
      if (!error) { showSuccess(); return false; }

      var origin = window.location.origin;
      var detail = t('contact.error.send');

      if (origin.startsWith('file://')) {
        detail = t('contact.error.file');
      } else if (origin.includes('127.0.0.1') || origin.includes('localhost')) {
        detail = t('contact.error.localhost');
      } else if (String(error.message || '').includes('Error submitting data')) {
        detail = t('contact.error.domain');
      }

      showError(detail + ' ' + t('contact.error.fallback') +
        ' <a href="mailto:adrianoabreudealmeida@gmail.com">adrianoabreudealmeida@gmail.com</a>.');
      return false;
    },
  });
})();

/* ── SWITCH Formação / Experiências (mecânica do botão da Delta) ──
   A pílula (.seg-bg) é medida sobre o rótulo ativo; a cada troca a seta real sai
   e a ghost entra, e depois as duas trocam de papel sem transição. */
(function () {
  const seg = document.querySelector('.seg');
  if (!seg) return;
  const bg    = seg.querySelector('.seg-bg');
  const knob  = seg.querySelector('.seg-knob');
  const tabs  = [...seg.querySelectorAll('.seg-opt')];
  const panes = { edu: document.getElementById('pane-edu'), xp: document.getElementById('pane-xp') };
  const timeline = document.querySelector('.timeline');
  const title = document.querySelector('#education .h2');
  let active = seg.dataset.active || 'edu';
  let hideTimer = 0;

  function measure() {
    const tab = tabs.find(t => t.dataset.tab === active);
    bg.style.setProperty('--x', tab.offsetLeft + 'px');
    bg.style.setProperty('--w', tab.offsetWidth + 'px');
  }

  function swapIcons() {
    const [real, ghost] = seg.querySelectorAll('.seg-icon');
    seg.classList.add('no-anim');
    seg.classList.remove('is-swapping');
    real.classList.add('seg-icon--ghost');
    ghost.classList.remove('seg-icon--ghost');
    knob.append(real); /* a ghost vira a real; a antiga real volta para a fila, à esquerda */
    void seg.offsetWidth;
    seg.classList.remove('no-anim');
  }

  function select(next, animate) {
    if (next === active) return;
    const prev = active;
    active = next;
    seg.dataset.active = next;
    tabs.forEach(t => {
      const on = t.dataset.tab === next;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });

    /* o título da seção acompanha a aba; trocar o data-i18n mantém a tradução viva */
    title.dataset.i18n = next === 'xp' ? 'edu.switch.xp' : 'edu.title';
    title.textContent = I18N.t(title.dataset.i18n);

    if (!animate) { seg.classList.add('no-anim'); panes[prev].classList.add('no-anim'); panes[next].classList.add('no-anim'); }
    measure();
    if (animate) {
      bg.style.setProperty('--s', '.99');
      setTimeout(() => bg.style.removeProperty('--s'), 325);
      seg.classList.add('is-swapping');
      setTimeout(swapIcons, 700);
    } else {
      swapIcons();
    }

    clearTimeout(hideTimer);
    panes[next].hidden = false;
    void panes[next].offsetHeight;
    panes[prev].classList.remove('is-active');
    panes[next].classList.add('is-active');
    if (next === 'xp' && timeline) requestAnimationFrame(() => timeline.classList.add('is-revealed'));
    const finish = () => { panes[prev].hidden = true; seg.classList.remove('no-anim'); panes[prev].classList.remove('no-anim'); panes[next].classList.remove('no-anim'); };
    hideTimer = setTimeout(finish, animate ? 600 : 0);
  }

  tabs.forEach(t => t.addEventListener('click', () => select(t.dataset.tab, true)));
  knob.addEventListener('click', () => select(active === 'edu' ? 'xp' : 'edu', true));
  seg.addEventListener('keydown', e => {
    const keys = { ArrowLeft: 'edu', Home: 'edu', ArrowRight: 'xp', End: 'xp' };
    if (!keys[e.key]) return;
    e.preventDefault();
    select(keys[e.key], false); /* ação de teclado não anima */
    tabs.find(t => t.dataset.tab === keys[e.key]).focus();
  });

  new ResizeObserver(measure).observe(seg); /* cobre o resize e a largura que muda sem resize (barra de rolagem depois do loader) */
  document.addEventListener('langchange', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();
  if (/^#(experiencias|pane-xp)$/.test(location.hash)) select('xp', false);
})();

/* ── PAINEL DE CONTATO (menu lateral) ────────────────────────
   <dialog> nativo, com os canais e o formulário de envio. O clique de abrir é capturado
   antes do handler de âncoras. A roda do mouse não passa para o nicescroll. */
(function () {
  const drawer = document.getElementById('contact-drawer');
  if (!drawer || typeof drawer.showModal !== 'function') return;
  let opener = null;

  function open(from) {
    if (drawer.open) return;
    opener = from || document.activeElement;
    drawer.showModal();
    document.documentElement.classList.add('cdrawer-open');
    drawer.dispatchEvent(new Event('cdrawer:open'));
  }
  function close() {
    if (!drawer.open) return;
    drawer.close();
  }
  drawer.addEventListener('close', () => {
    document.documentElement.classList.remove('cdrawer-open');
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  });

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-drawer-open]');
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    open(t);
  }, true);

  drawer.addEventListener('click', e => {
    const closer = e.target.closest('[data-drawer-close]');
    if (closer) {
      e.preventDefault();
      close();
      return;
    }
    if (e.target === drawer) close(); /* clique no fundo (fora do painel) */
  });

  /* a barra aparece durante a rolagem e some 500ms depois, como a do site (autohidemode 'scroll') */
  const scroller = drawer.querySelector('.cdrawer-scroll');
  let hideBar = 0;
  if (scroller) scroller.addEventListener('scroll', () => {
    scroller.classList.add('is-scrolling');
    clearTimeout(hideBar);
    hideBar = setTimeout(() => scroller.classList.remove('is-scrolling'), 500);
  }, { passive: true });

  /* a página atrás não rola: nicescroll escuta a roda no documento */
  ['wheel', 'touchmove'].forEach(ev => drawer.addEventListener(ev, e => e.stopPropagation(), { passive: true }));

  if (location.hash === '#fale-comigo') { /* link direto para o painel: espera o loader subir */
    const whenLoaded = () => document.documentElement.classList.contains('is-loading') ? setTimeout(whenLoaded, 100) : open();
    whenLoaded();
  }
})();

/* ── PERGUNTAS FREQUENTES (acordeão) ─────────────────────────
   Um item aberto por vez, como na referência. O painel fechado fica inert: some da
   leitura de tela e do Tab. Aberto pelo teclado (click com detail 0), troca sem animar. */
(function () {
  const list = document.querySelector('.faq-list');
  if (!list) return;
  const items = [...list.querySelectorAll('.faq-item')];

  function setOpen(item, open) {
    item.classList.toggle('is-open', open);
    item.querySelector('.faq-q').setAttribute('aria-expanded', String(open));
    item.querySelector('.faq-a').inert = !open;
  }

  list.addEventListener('click', e => {
    const btn = e.target.closest('.faq-q');
    if (!btn) return;
    const target = btn.closest('.faq-item');
    const opening = !target.classList.contains('is-open');
    const fromKeyboard = e.detail === 0;
    if (fromKeyboard) list.classList.add('no-anim');
    items.forEach(item => setOpen(item, opening && item === target));
    if (fromKeyboard) { void list.offsetHeight; list.classList.remove('no-anim'); }
  });
})();

/* ── MINIATURAS DE "COMO EU TRABALHO" ─────────────────────────
   Tocam só enquanto visíveis (economiza CPU e bateria) e nunca com movimento reduzido:
   aí fica o pôster, que é o quadro final de cada cena. */
(function () {
  const videos = document.querySelectorAll('.step-video');
  if (!videos.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    const v = e.target;
    if (e.isIntersecting && !reduce.matches) v.play().catch(() => {});
    else v.pause();
  }), { threshold: 0.25 });
  videos.forEach(v => io.observe(v));
})();

/* ── DOCK: palavras crescem perto do cursor (gaussiana + mola); a pílula da seção ativa recorta
   uma cópia das palavras em tinta e acompanha a ampliação ── */
(function () {
  const dock = document.querySelector('.dock');
  if (!dock) return;
  const list = dock.querySelector('ul');
  const items = [...list.querySelectorAll('li')];
  const ind = list.querySelector('.dock-ind');
  const copy = list.cloneNode(true);
  copy.querySelector('.dock-ind').remove();
  copy.querySelectorAll('a').forEach(a => { a.tabIndex = -1; a.removeAttribute('href'); });
  ind.setAttribute('aria-hidden', 'true');
  ind.appendChild(copy);
  const copyItems = [...copy.querySelectorAll('li')];

  const MAG = 1.45, SIGMA = 80;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const cur = items.map(() => 1), target = items.map(() => 1);
  let raf = 0;

  const setBoth = (i, prop, val) => { items[i].style.setProperty(prop, val); copyItems[i].style.setProperty(prop, val); };

  function measure() {
    items.forEach((li, i) => setBoth(i, '--w', li.querySelector('a').offsetWidth + 'px'));
    copy.style.width = list.clientWidth + 'px'; /* no mobile as palavras se espalham pela largura */
    placeInd();
  }
  function placeInd() {
    const i = items.findIndex(li => li.querySelector('a').classList.contains('active-link'));
    ind.classList.toggle('is-on', i >= 0);
    if (i < 0) return;
    ind.style.setProperty('--ix', items[i].offsetLeft + 'px');
    ind.style.setProperty('--iw', items[i].offsetWidth + 'px');
    ind.style.setProperty('--im', cur[i].toFixed(3));
  }
  function tick() {
    let moving = false;
    items.forEach((li, i) => {
      const d = target[i] - cur[i];
      cur[i] = Math.abs(d) < 0.002 ? target[i] : cur[i] + d * 0.22;
      if (cur[i] !== target[i]) moving = true;
      setBoth(i, '--m', cur[i].toFixed(3));
    });
    placeInd();
    if (moving) { raf = requestAnimationFrame(tick); return; }
    raf = 0;
    void ind.offsetWidth; /* a transição volta só a partir do próximo quadro */
    ind.classList.remove('is-live');
  }
  function aim(x) {
    items.forEach((li, i) => {
      if (x === null) { target[i] = 1; return; }
      const r = li.getBoundingClientRect();
      const d = x - (r.left + r.width / 2);
      target[i] = 1 + (MAG - 1) * Math.exp(-(d * d) / (2 * SIGMA * SIGMA));
    });
    if (!raf) { ind.classList.add('is-live'); raf = requestAnimationFrame(tick); }
  }
  list.addEventListener('mousemove', e => { if (fine.matches && !reduce.matches) aim(e.clientX); });
  list.addEventListener('mouseleave', () => aim(null));
  list.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    dockLockUntil = performance.now() + 1500;
    setActiveSection(a.getAttribute('href').slice(1));
  });
  document.addEventListener('dock-active', placeInd);
  /* remede quando a largura das palavras muda: fonte que termina de carregar, troca de idioma, viewport */
  const ro = new ResizeObserver(measure);
  items.forEach(li => ro.observe(li.querySelector('a')));
  ro.observe(list); /* a barra de rolagem aparecer depois do loader muda a largura da pílula no mobile */
  addEventListener('resize', () => { measure(); updateActiveSection(); });
  measure();
  updateActiveSection();
})();
