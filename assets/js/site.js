/* Beam site: vanilla JS. Cart (localStorage), search, mega menu, mobile menu, gallery, sticky bar, newsletter, reveal. */
(function () {
  'use strict';
  var root = document.documentElement.getAttribute('data-root') || '';
  var KEY = 'beam-cart-v1';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var money = function (n) { return '$' + (Math.round(n * 100) / 100).toFixed(n % 1 ? 2 : 0); };
  document.documentElement.classList.add('js');
  if (/[?&]qa=1/.test(location.search)) document.documentElement.classList.add('qa');

  /* ---------- cart ---------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} }
  var cart = load();
  var drawer = $('#cart-drawer'), scrim = $('#scrim');
  var lastFocus = null;

  function count() { return cart.reduce(function (a, l) { return a + l.qty; }, 0); }
  function renderCart() {
    var n = count();
    $$('.cart-count').forEach(function (b) { b.textContent = n; b.hidden = n === 0; });
    var body = $('#cart-body'), foot = $('#cart-foot');
    if (!body) return;
    if (!cart.length) {
      body.innerHTML = '<div class="cart-empty"><div class="big">Your cart is empty.</div><p>Start with the shower head.</p><a class="btn btn-red" href="' + root + 'shower.html">Shop Beam Shower</a></div>';
      foot.hidden = true; return;
    }
    foot.hidden = false;
    body.innerHTML = cart.map(function (l, i) {
      return '<div class="cart-line"><div class="th"><img src="' + root + l.img + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"></div>' +
        '<div><b>' + esc(l.name) + '</b><small>' + esc(l.variant || '') + '</small>' +
        '<div class="q"><button type="button" data-q="-1" data-i="' + i + '" aria-label="Decrease quantity of ' + esc(l.name) + '">&minus;</button><span aria-live="polite">' + l.qty + '</span><button type="button" data-q="1" data-i="' + i + '" aria-label="Increase quantity of ' + esc(l.name) + '">+</button></div></div>' +
        '<div style="text-align:right"><div class="lp">' + money(l.price * l.qty) + '</div><button type="button" class="rm" data-rm="' + i + '">Remove</button></div></div>';
    }).join('');
    $('#cart-sub').textContent = money(cart.reduce(function (a, l) { return a + l.price * l.qty; }, 0));
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function addItem(it) {
    var f = cart.filter(function (l) { return l.id === it.id; })[0];
    if (f) f.qty += it.qty; else cart.push(it);
    save(cart); renderCart(); openCart();
  }
  function openCart() {
    if (!drawer) return;
    lastFocus = document.activeElement;
    drawer.classList.add('open'); scrim.classList.add('on');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var c = $('.drawer-close', drawer); if (c) c.focus();
  }
  function closeAll() {
    [drawer, $('#search'), $('#mobile-menu')].forEach(function (el) { if (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); } });
    if (scrim) scrim.classList.remove('on');
    document.body.style.overflow = '';
    $$('[data-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); lastFocus = null; }
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, a, [data-open]'); if (!t) return;
    var o = t.getAttribute && t.getAttribute('data-open');
    if (o === 'cart') { e.preventDefault(); openCart(); }
    else if (o === 'search') { e.preventDefault(); openSearch(); }
    else if (o === 'menu') { e.preventDefault(); lastFocus = t; var m = $('#mobile-menu'); m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; t.setAttribute('aria-expanded', 'true'); var f = $('a,button', m); if (f) f.focus(); }
    else if (t.hasAttribute && t.hasAttribute('data-close')) { closeAll(); }
    else if (t.hasAttribute && t.hasAttribute('data-q')) { var i = +t.getAttribute('data-i'); cart[i].qty += +t.getAttribute('data-q'); if (cart[i].qty < 1) cart.splice(i, 1); save(cart); renderCart(); }
    else if (t.hasAttribute && t.hasAttribute('data-rm')) { cart.splice(+t.getAttribute('data-rm'), 1); save(cart); renderCart(); }
    else if (t.id === 'checkout') { var n = $('#co-note'); n.textContent = 'Checkout opens at launch. Your cart is saved on this device.'; n.classList.add('show'); }
    else if (t.hasAttribute && t.hasAttribute('data-add')) { e.preventDefault(); quickAdd(t); }
  });
  scrim && scrim.addEventListener('click', closeAll);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); closeMega(); } });
  window.addEventListener('storage', function () { cart = load(); renderCart(); });

  function quickAdd(btn) {
    var box = btn.closest('[data-product]');
    var qtyEl = box && $('[data-qty]', box);
    var d = btn.dataset;
    if (box && $('input[name=opt]:checked', box)) { var r = $('input[name=opt]:checked', box).dataset; d = r; }
    addItem({ id: d.id, name: d.name, variant: d.variant || '', price: +d.price, qty: qtyEl ? +qtyEl.textContent : 1, img: d.img });
  }

  /* ---------- buy box ---------- */
  $$('[data-product]').forEach(function (box) {
    var out = $('[data-qty]', box);
    $$('[data-step]', box).forEach(function (b) { b.addEventListener('click', function () { var v = Math.max(1, Math.min(9, +out.textContent + +b.dataset.step)); out.textContent = v; }); });
    function sync() {
      var r = $('input[name=opt]:checked', box); if (!r) return;
      var p = r.dataset.price;
      $$('[data-price-now]', box).forEach(function (el) { el.textContent = '$' + p; });
      $$('[data-add-label]', box).forEach(function (el) { el.textContent = 'Add to cart, $' + p; });
      $$('[data-sticky-price]').forEach(function (el) { el.textContent = '$' + p; });
      $$('[data-sticky-add]').forEach(function (el) { el.textContent = 'Add, $' + p; });
    }
    $$('input[name=opt]', box).forEach(function (r) { r.addEventListener('change', sync); });
    sync();
  });
  var sticky = $('.stickybar');
  if (sticky) {
    var main = $('[data-main-add]');
    var foot = $('.site-footer');
    var vis = { main: true, foot: false };
    function upd() { sticky.classList.toggle('show', !vis.main && !vis.foot); }
    if ('IntersectionObserver' in window && main) {
      new IntersectionObserver(function (en) { vis.main = en[0].isIntersecting; upd(); }, { threshold: 0, rootMargin: '0px 0px -8px 0px' }).observe(main);
      if (foot) new IntersectionObserver(function (en) { vis.foot = en[0].isIntersecting; upd(); }, { threshold: 0.05 }).observe(foot);
    } else { sticky.classList.add('show'); }
    $('[data-sticky-add]', sticky) && $('[data-sticky-add]', sticky).addEventListener('click', function () { var m = $('[data-main-add]'); if (m) m.click(); });
  }

  /* ---------- gallery ---------- */
  $$('[data-gallery]').forEach(function (g) {
    var track = $('.g-track', g), thumbs = $$('.g-thumbs button', g), dots = $$('.g-dots i', g);
    function go(i) { track.scrollTo({ left: track.clientWidth * i, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    thumbs.forEach(function (b, i) { b.addEventListener('click', function () { go(i); }); });
    track.addEventListener('scroll', function () {
      var i = Math.round(track.scrollLeft / track.clientWidth);
      thumbs.forEach(function (b, j) { b.setAttribute('aria-current', j === i ? 'true' : 'false'); });
      dots.forEach(function (d, j) { d.classList.toggle('on', j === i); });
    }, { passive: true });
  });

  /* ---------- mega menu ---------- */
  var megaBtns = $$('[data-mega]');
  function closeMega(except) {
    megaBtns.forEach(function (b) { if (b !== except) { b.setAttribute('aria-expanded', 'false'); var m = document.getElementById(b.dataset.mega); m && m.classList.remove('open'); } });
  }
  megaBtns.forEach(function (b) {
    var m = document.getElementById(b.dataset.mega), t;
    function open() { closeMega(b); b.setAttribute('aria-expanded', 'true'); m.classList.add('open'); }
    function close() { b.setAttribute('aria-expanded', 'false'); m.classList.remove('open'); }
    b.addEventListener('click', function () { b.getAttribute('aria-expanded') === 'true' ? close() : open(); });
    [b, m].forEach(function (el) {
      el.addEventListener('mouseenter', function () { if (matchMedia('(hover:hover)').matches) { clearTimeout(t); open(); } });
      el.addEventListener('mouseleave', function () { if (matchMedia('(hover:hover)').matches) { t = setTimeout(close, 160); } });
    });
    m.addEventListener('focusout', function (e) { if (!m.contains(e.relatedTarget) && e.relatedTarget !== b) close(); });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.site-header')) closeMega(); });

  /* ---------- search ---------- */
  var sIdx = window.BEAM_SEARCH || [];
  function openSearch() {
    var s = $('#search'); if (!s) return;
    lastFocus = document.activeElement;
    s.classList.add('open'); s.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    var i = $('input', s); i.value = ''; run(''); setTimeout(function () { i.focus(); }, 60);
  }
  function run(q) {
    var out = $('#search-res'), hint = $('#search-hint'); if (!out) return;
    q = q.trim().toLowerCase();
    if (!q) { out.innerHTML = ''; hint.hidden = false; return; }
    hint.hidden = true;
    var terms = q.split(/\s+/);
    var res = sIdx.map(function (p) {
      var hay = (p.t + ' ' + p.d + ' ' + p.k).toLowerCase(), score = 0;
      terms.forEach(function (w) { if (p.t.toLowerCase().indexOf(w) > -1) score += 5; if (hay.indexOf(w) > -1) score += 1; else score -= 100; });
      return { p: p, s: score };
    }).filter(function (r) { return r.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 8);
    out.innerHTML = res.length ? res.map(function (r) { return '<li><a href="' + root + r.p.u + '"><b>' + esc(r.p.t) + '</b><span>' + esc(r.p.d) + '</span></a></li>'; }).join('') :
      '<li class="search-hint">Nothing matches "' + esc(q) + '". Try "shower", "filter", "lock" or "shipping".</li>';
  }
  var si = $('#search input'); si && si.addEventListener('input', function () { run(si.value); });
  $$('[data-sugg]').forEach(function (b) { b.addEventListener('click', function () { si.value = b.dataset.sugg; run(si.value); si.focus(); }); });
  document.addEventListener('keydown', function (e) { if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); } });

  /* ---------- forms (no real submit) ---------- */
  $$('form[data-fake]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var em = $('input[type=email]', f), err = $('.err', f) || $('.err', f.parentNode), done = $('.form-done', f.parentNode) || $('.form-done', f);
      if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value)) { if (err) err.textContent = 'Enter an email address like name@example.com.'; em.focus(); return; }
      if (err) err.textContent = '';
      f.classList.add('done');
      $$('.hide-on-done', f).forEach(function (x) { x.hidden = true; });
      if (done) { done.classList.add('show'); done.setAttribute('tabindex', '-1'); done.focus(); }
    });
  });

  /* ---------- reveal ---------- */
  var rv = $$('.reveal');
  if ('IntersectionObserver' in window && !document.documentElement.classList.contains('qa') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  /* ---------- FAQ jump: open details on hash ---------- */
  function openHash() { var h = location.hash && $(location.hash); if (h && h.tagName === 'DETAILS') h.open = true; }
  window.addEventListener('hashchange', openHash); openHash();

  renderCart();
  if (document.documentElement.classList.contains('qa')) {
    window.addEventListener('load', function () { setTimeout(function () { document.documentElement.setAttribute('data-h', document.documentElement.scrollHeight); }, 400); });
  }
})();
