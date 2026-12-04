/* Menu mobilne: dokłada pasek z marką i przyciskiem „Menu” do każdej .top-nav.
   Na desktopie pasek jest ukryty w CSS i nawigacja wygląda jak dotąd. */
(function () {
  var nav = document.querySelector('.top-nav');
  if (!nav) return;
  var list = nav.querySelector('.nav-list');
  if (!list) return;

  var homeLink = list.querySelector('a');
  var homeHref = homeLink ? homeLink.getAttribute('href') : 'index.html';
  var contactLink = list.querySelector('a[href$="kontakt.html"]');
  var contactHref = contactLink ? contactLink.getAttribute('href') : 'kontakt.html';

  list.id = list.id || 'nav-list';

  var bar = document.createElement('div');
  bar.className = 'nav-bar';
  bar.innerHTML =
    '<a class="nav-brand" href="' + homeHref + '">PN<span>LEGAL</span></a>' +
    '<div class="nav-bar-actions">' +
      '<a class="nav-contact-btn" href="' + contactHref + '">Kontakt</a>' +
      '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="' + list.id + '">' +
        '<span class="nav-toggle-label">Menu</span>' +
        '<span class="nav-toggle-icon" aria-hidden="true"><span></span><span></span></span>' +
      '</button>' +
    '</div>';
  nav.insertBefore(bar, list);

  var toggle = bar.querySelector('.nav-toggle');
  var label = bar.querySelector('.nav-toggle-label');

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('nav-locked', open);
    toggle.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Zamknij' : 'Menu';
  }

  toggle.addEventListener('click', function () {
    setOpen(!nav.classList.contains('is-open'));
  });

  list.addEventListener('click', function (e) {
    if (e.target.closest('a')) setOpen(false);
  });

  // Telefon: przycisk ze strzałką rozwija podstrony (Zakres, Sprawy)
  list.querySelectorAll('.nav-sub-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.nav-item--has-menu');
      var open = !item.classList.contains('is-expanded');
      list.querySelectorAll('.nav-item--has-menu.is-expanded').forEach(function (other) {
        if (other !== item) {
          other.classList.remove('is-expanded');
          other.querySelector('.nav-sub-toggle').setAttribute('aria-expanded', 'false');
        }
      });
      item.classList.toggle('is-expanded', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  window.matchMedia('(min-width: 761px)').addEventListener('change', function (mq) {
    if (mq.matches) setOpen(false);
  });
})();

/* Mikrointerakcje: łagodne pojawianie się treści przy przewijaniu
   oraz cień pod przyklejonym paskiem menu. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Pasek menu: cień po zjechaniu ze szczytu strony
  var nav = document.querySelector('.top-nav');
  if (nav) {
    var onScroll = function () {
      nav.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (reduce) return;

  var selectors = [
    'main .section-heading',
    '.practice-art', '.practice-copy',
    '.quote-inner',
    '.case-card', '.cases-cta',
    '.about-content', '.about-photo-panel',
    '.contact-main',
    '.split-visual', '.split-copy',
    '.editorial-row', '.editorial-note',
    '.pillar-item', '.creds',
    '.stats-strip', '.detail-section-grid > *',
    '.timeline-row', '.tree-nav',
    '.case-feature-art', '.case-feature-body',
    '.statement-band', '.closing-cta',
    '.two-col-cell',
    '.contact-info-item', '.contact-form-heading', '.field', '.consent-row', '.form-actions',
    '.about-editorial-copy', '.about-editorial-photo'
  ];

  var items = [];
  selectors.forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (el) {
      if (el.closest('.hero') || items.indexOf(el) !== -1) return;
      // Nagłówek wewnątrz bloku, który i tak wjeżdża, nie potrzebuje osobnej animacji
      if (el.matches('.section-heading') && el.parentElement.closest('.practice-copy, .about-content, .contact-main, .split-copy, .case-feature-body, .about-editorial-copy')) return;
      items.push(el);
    });
  });

  // Rodzeństwo w jednej siatce wjeżdża kolejno, z małym opóźnieniem
  items.forEach(function (el) {
    var siblings = Array.prototype.filter.call(el.parentElement.children, function (s) {
      return items.indexOf(s) !== -1;
    });
    var i = siblings.indexOf(el);
    if (siblings.length > 1 && i > 0) {
      el.style.setProperty('--rv-delay', Math.min(i, 4) * 90 + 'ms');
    }
    el.classList.add('rv');
  });

  root.classList.add('reveal-ready');

  // Pokazujemy wszystko, co jest na ekranie albo już nad nim
  // (także po dużym skoku przewijania, np. z linku do kotwicy)
  var pending = items.slice();
  var ticking = false;

  function check() {
    ticking = false;
    var limit = window.innerHeight * 0.92;
    pending = pending.filter(function (el) {
      if (el.getBoundingClientRect().top < limit) {
        el.classList.add('is-in');
        return false;
      }
      return true;
    });
    if (!pending.length) {
      window.removeEventListener('scroll', onScrollReveal);
      window.removeEventListener('resize', onScrollReveal);
    }
  }

  function onScrollReveal() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(check);
    }
  }

  window.addEventListener('scroll', onScrollReveal, { passive: true });
  window.addEventListener('resize', onScrollReveal);
  requestAnimationFrame(check);
})();

/* Koniec podstrony: pasek poprzedni/następny + wezwanie + stopka = jeden ekran.
   Stopka dostaje wysokość ekranu minus wysokość paska linków nad nią. */
(function () {
  var tail = document.querySelector('main > nav.band--dark:last-child');
  var footer = document.querySelector('footer.band--dark');
  if (!footer || !footer.querySelector('.closing-cta')) return;
  function update() {
    var h = tail ? tail.getBoundingClientRect().height : 0;
    footer.style.setProperty('--tail-h', Math.round(h) + 'px');
  }
  update();
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
})();

/* Przejścia między sekcjami:
   1) płynne przewijanie z lekką bezwładnością (Lenis; tylko kółko myszy, dotyk zostaje natywny),
   2) sekcja zatrzymuje się, gdy jej dół dojdzie do dołu ekranu, a następna wjeżdża na nią
      jak kolejna kartka — przykryta sekcja lekko maleje i ciemnieje, nowa ma zaokrąglony
      górny brzeg, który prostuje się, gdy dojdzie pod menu. */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root = document.documentElement;
  var nav = document.querySelector('.top-nav');
  // Pasek menu (position: fixed) wynosimy z nagłówka wprost do <body>: przypięta kartka
  // tworzy własną warstwę i kolejne sekcje przykryłyby menu razem z nią
  if (nav && nav.parentElement !== document.body) {
    document.body.insertBefore(nav, document.body.firstChild);
  }

  // --- płynne przewijanie ---
  var lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.95 });
    root.classList.add('pn-smooth');
    window.pnLenis = lenis;
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    // przy otwartym menu na telefonie strona stoi
    new MutationObserver(function () {
      if (root.classList.contains('nav-locked')) lenis.stop(); else lenis.start();
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
  }

  // --- kartki: lista warstw w kolejności na stronie ---
  var hero = document.querySelector('header.band--dark:has(.hero)') ||
             (document.querySelector('.hero') && document.querySelector('.hero').closest('header'));
  var layers = [];
  if (hero) layers.push(hero);
  document.querySelectorAll('main > *').forEach(function (el) {
    var stack = el.querySelector(':scope > .frame > .split-stack, :scope > .split-stack');
    if (stack) {
      Array.prototype.forEach.call(stack.children, function (b) { layers.push(b); });
    } else {
      layers.push(el);
    }
  });
  if (layers.length < 2) return;

  // Element, który się zmniejsza: nigdy przodek paska menu (transform zepsułby position: fixed)
  function scaleTargets(el) {
    var out = [];
    Array.prototype.forEach.call(el.children, function (c) {
      if (c.classList.contains('sheet-shade')) return;
      if (nav && c.contains(nav)) {
        if (c !== nav) out = out.concat(scaleTargets(c));
      } else {
        out.push(c);
      }
    });
    return out;
  }

  var items = layers.map(function (el) {
    el.classList.add('sheet');
    var shade = document.createElement('div');
    shade.className = 'sheet-shade';
    shade.setAttribute('aria-hidden', 'true');
    el.appendChild(shade);
    // pasy z zakresu nie mają własnego tła — dostają tło sekcji
    if (getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)') {
      var p = el.parentElement;
      while (p && getComputedStyle(p).backgroundColor === 'rgba(0, 0, 0, 0)') p = p.parentElement;
      if (p) el.style.backgroundColor = getComputedStyle(p).backgroundColor;
    }
    return { el: el, shade: shade, targets: scaleTargets(el), pin: false };
  });

  var vh = 0, navH = 0;
  function layout() {
    vh = window.innerHeight;
    navH = nav ? nav.getBoundingClientRect().height : 0;
    items.forEach(function (it) {
      var h = it.el.offsetHeight;
      // przypinamy tylko sekcje co najmniej na ekran; krótkie pasy (cytat, linki) płyną zwyczajnie
      it.pin = h >= (vh - navH) * 0.9;
      it.el.classList.toggle('sheet--pin', it.pin);
      it.el.style.top = it.pin ? Math.min(0, vh - h) + 'px' : '';
    });
  }

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  // łagodny start i koniec (jak sinus), liczony z pozycji — bez opóźnienia
  function ease(p) { return 0.5 - Math.cos(p * Math.PI) / 2; }

  var ticking = false;
  function update() {
    ticking = false;
    var span = vh - navH;
    items.forEach(function (it, i) {
      var next = items[i + 1];
      var p = 0;
      if (it.pin && next) {
        p = clamp((vh - next.el.getBoundingClientRect().top) / span);
      }
      var e = ease(p);
      it.shade.style.opacity = (e * 0.55).toFixed(3);
      var s = 1 - e * 0.06;
      var tf = p > 0 ? 'translateY(' + (-e * 2.5).toFixed(2) + 'vh) scale(' + s.toFixed(4) + ')' : '';
      it.targets.forEach(function (t) { t.style.transform = tf; });
      // górny brzeg nowej kartki: zaokrąglony, gdy wjeżdża, prosty pod menu
      if (i > 0 && items[i - 1].pin) {
        var top = it.el.getBoundingClientRect().top;
        var q = clamp((top - navH) / span);
        it.el.style.setProperty('--sheet-r', (q * 28).toFixed(1) + 'px');
      }
    });
  }
  function request() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  root.classList.add('has-sheets');
  layout();
  update();
  if (lenis) lenis.on('scroll', request);
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', function () { layout(); request(); });
  window.addEventListener('load', function () { layout(); request(); });
})();
