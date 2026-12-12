/* site.js - Dankley redesign pitch: store switch, age gate, mega menus, drawer, scroll reveals with a fail-safe,
   parallax, rails, tabs, the hero film (starts after load, phone file on phones, pausable), footer light pause.
   Vanilla, no dependencies. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEY_STORE = 'dankley-preview-store', KEY_AGE = 'dankley-preview-21';
  var store = function () { return root.getAttribute('data-store') || 'qns'; };
  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------- store switch ---------- */
  function setStore(s) {
    if (s !== 'qns' && s !== 'fidi') return;
    root.setAttribute('data-store', s);
    save(KEY_STORE, s);
    d.querySelectorAll('[data-store-set]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-store-set') === s)); });
    d.querySelectorAll('[data-gate-store]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-gate-store') === s)); });
    d.querySelectorAll('[data-rail]').forEach(updateRail);
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-store-set]');
    if (b) setStore(b.getAttribute('data-store-set'));
  });
  setStore(store());

  /* ---------- age gate (first visit; the gate's own words) ---------- */
  var gate = d.querySelector('[data-gate]');
  var chosen = null;
  function focusMain() { var m = d.getElementById('main'); if (!m) return; m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); m.addEventListener('blur', function () { m.removeAttribute('tabindex'); }, { once: true }); }
  if (gate) {
    if (root.classList.contains('gate-open')) { var y = gate.querySelector('[data-gate-store]'); if (y) setTimeout(function () { y.focus({ preventScroll: true }); }, 60); }
    gate.addEventListener('click', function (e) {
      var s = e.target.closest('[data-gate-store]');
      if (s) { chosen = s.getAttribute('data-gate-store'); setStore(chosen); gate.querySelector('[data-gate-hint]').textContent = ''; return; }
      if (e.target.closest('[data-gate-yes]')) {
        if (!chosen) { gate.querySelector('[data-gate-hint]').textContent = 'Choose Queens Village or Manhattan to continue.'; return; }
        save(KEY_AGE, 'yes');
        root.classList.remove('gate-open');
        focusMain();
        startHero();
        return;
      }
      if (e.target.closest('[data-gate-no]')) gate.classList.add('is-no');
    });
  }

  /* ---------- header: shadow, mega menus (hover with intent, click, Escape) ---------- */
  var hdr = d.getElementById('hdr');
  var openItem = null, closeT = null, openT = null;
  function setOpen(li, on) {
    if (!li) return;
    li.classList.toggle('is-open', on);
    li.querySelectorAll('[aria-expanded]').forEach(function (b) { if (b.closest('.nav__item') === li && !b.closest('.mega')) b.setAttribute('aria-expanded', String(on)); });
    if (on) openItem = li; else if (openItem === li) openItem = null;
  }
  function closeAll() { d.querySelectorAll('.nav__item.is-open').forEach(function (li) { setOpen(li, false); }); }
  d.querySelectorAll('.nav__item[data-mega]').forEach(function (li) {
    li.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; clearTimeout(closeT); clearTimeout(openT); openT = setTimeout(function () { if (openItem && openItem !== li) setOpen(openItem, false); setOpen(li, true); }, openItem ? 0 : 120); });
    li.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'mouse') return; clearTimeout(openT); closeT = setTimeout(function () { setOpen(li, false); }, 260); });
    li.querySelectorAll('button[aria-controls]').forEach(function (b) {
      if (b.closest('.mega')) return;
      b.addEventListener('click', function () { var on = !li.classList.contains('is-open'); closeAll(); setOpen(li, on); if (on) { var f = li.querySelector('.mega a'); if (f && b.matches(':focus-visible')) f.focus(); } });
    });
  });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (openItem) { var btn = openItem.querySelector('button[aria-controls]'); closeAll(); if (btn) btn.focus(); } closeDrawer(); } });
  d.addEventListener('click', function (e) { if (openItem && !e.target.closest('.nav__item')) closeAll(); });
  d.addEventListener('focusin', function (e) { if (openItem && !openItem.contains(e.target)) closeAll(); });

  /* ---------- drawer ---------- */
  var drawer = d.querySelector('[data-drawer]');
  var opener = d.querySelector('[data-drawer-open]');
  function openDrawer() { if (!drawer) return; drawer.classList.add('is-open'); drawer.setAttribute('aria-hidden', 'false'); if (opener) opener.setAttribute('aria-expanded', 'true'); d.body.style.overflow = 'hidden'; var c = drawer.querySelector('.drawer__close'); if (c) c.focus(); }
  function closeDrawer() { if (!drawer || !drawer.classList.contains('is-open')) return; drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true'); if (opener) { opener.setAttribute('aria-expanded', 'false'); opener.focus(); } d.body.style.overflow = ''; }
  if (opener) opener.addEventListener('click', openDrawer);
  if (drawer) drawer.addEventListener('click', function (e) { if (e.target.closest('[data-drawer-close]')) closeDrawer(); });
  window.matchMedia('(min-width: 1024px)').addEventListener('change', function (m) { if (m.matches) closeDrawer(); });

  /* ---------- reveals: IntersectionObserver, plus a fail-safe that shows everything after 4 s ---------- */
  var reveals = [].slice.call(d.querySelectorAll('[data-reveal]'));
  function show(el) { if (el.classList.contains('is-in')) return; el.classList.add('is-in'); setTimeout(function () { el.classList.add('is-done'); }, 1600); }
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    reveals.forEach(function (el) { io.observe(el); });
  } else reveals.forEach(show);
  setTimeout(function () { reveals.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight) show(el); }); }, 1200);

  /* ---------- parallax (translate only, so hovers keep their transforms) ---------- */
  var para = [].slice.call(d.querySelectorAll('[data-parallax]'));
  var ticking = false;
  function onScroll() {
    if (hdr) hdr.classList.toggle('is-scrolled', scrollY > 8);
    if (reduce || !para.length || ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      para.forEach(function (el) {
        var r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        var p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        el.style.translate = '0 ' + (p * -60).toFixed(1) + 'px';
      });
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- rails ---------- */
  function updateRail(r) {
    var t = r.querySelector('.rail__track'); if (!t) return;
    var prev = r.querySelector('[data-rail-prev]'), next = r.querySelector('[data-rail-next]');
    var max = t.scrollWidth - t.clientWidth - 2;
    if (prev) prev.disabled = t.scrollLeft <= 2;
    if (next) next.disabled = t.scrollLeft >= max;
  }
  d.querySelectorAll('[data-rail]').forEach(function (r) {
    var t = r.querySelector('.rail__track'); if (!t) return;
    var step = function () { return Math.max(240, t.clientWidth * 0.8); };
    var p = r.querySelector('[data-rail-prev]'), n = r.querySelector('[data-rail-next]');
    if (p) p.addEventListener('click', function () { t.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }); });
    if (n) n.addEventListener('click', function () { t.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }); });
    t.addEventListener('scroll', function () { updateRail(r); }, { passive: true });
    updateRail(r);
  });

  /* ---------- tabs ---------- */
  d.querySelectorAll('[data-tabs]').forEach(function (box) {
    var tabs = [].slice.call(box.querySelectorAll('[role="tab"]'));
    function sel(i, focus) {
      tabs.forEach(function (t, j) { var on = i === j; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; var p = d.getElementById(t.getAttribute('aria-controls')); if (p) p.hidden = !on; });
      if (focus) tabs[i].focus();
      var panel = d.getElementById(tabs[i].getAttribute('aria-controls')); if (panel) panel.querySelectorAll('[data-rail]').forEach(updateRail);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { sel(i, false); });
      t.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); sel((i + 1) % tabs.length, true); } if (e.key === 'ArrowLeft') { e.preventDefault(); sel((i - 1 + tabs.length) % tabs.length, true); } });
    });
  });

  /* ---------- hero film: starts after load (and after the gate), phone file below 760, pausable ---------- */
  var hv = d.querySelector('[data-hero-video]');
  var pauseBtn = d.querySelector('[data-hero-pause]');
  var userPaused = false;
  function startHero() {
    if (!hv || reduce || userPaused || root.classList.contains('gate-open')) return;
    if (!hv.getAttribute('src')) {
      var phone = matchMedia('(max-width: 760px)').matches && hv.getAttribute('data-phone');
      hv.src = phone || hv.getAttribute('data-desktop');
    }
    var pr = hv.play(); if (pr && pr.catch) pr.catch(function () {});
  }
  if (hv) {
    hv.addEventListener('playing', function () { hv.classList.add('is-playing'); });
    if (d.readyState === 'complete') setTimeout(startHero, 200); else addEventListener('load', function () { setTimeout(startHero, 200); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { en.forEach(function (x) { if (!x.isIntersecting) hv.pause(); else if (!userPaused) startHero(); }); }).observe(hv);
  }
  if (pauseBtn && hv) pauseBtn.addEventListener('click', function () {
    userPaused = !userPaused;
    pauseBtn.setAttribute('aria-pressed', String(userPaused));
    pauseBtn.setAttribute('aria-label', userPaused ? 'Play the background film' : 'Pause the background film');
    if (userPaused) hv.pause(); else startHero();
  });

  /* ---------- footer light pauses off screen ---------- */
  var mark = d.querySelector('[data-wordlight]');
  if (mark && 'IntersectionObserver' in window) new IntersectionObserver(function (en) { en.forEach(function (x) { mark.classList.toggle('is-paused', !x.isIntersecting); }); }).observe(mark);

  /* ---------- preview forms never send ---------- */
  d.querySelectorAll('[data-preview-form]').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); }); });
})();
