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
