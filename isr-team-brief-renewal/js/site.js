/* 우주기반 감시정찰 브리핑 — 공통 스크립트 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 모바일 메뉴 ---------- */
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  if (header && toggle) {
    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    header.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('open')) {
        header.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
    document.querySelectorAll('.nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        header.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- 별 필드 (아주 옅게) ---------- */
  var canvas = document.getElementById('starfield');
  if (canvas && !reduceMotion) {
    var ctx = canvas.getContext('2d');
    var stars = [];
    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pointer = { x: 0, y: 0 };
    var t0 = 0;

    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    function build() {
      var count = Math.min(90, Math.round((w * h) / 26000));
      stars = [];
      for (var i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 1.0 + 0.2,
          a: Math.random() * 0.3 + 0.08,
          d: Math.random() * 0.5 + 0.1,
          p: Math.random() * Math.PI * 2
        });
      }
    }

    function draw(ts) {
      if (!t0) t0 = ts;
      var t = (ts - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var tw = 0.7 + 0.3 * Math.sin(t * s.d + s.p);
        ctx.beginPath();
        ctx.arc(s.x + pointer.x * s.d * 10, s.y + pointer.y * s.d * 10, s.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(214,230,250,' + (s.a * tw) + ')';
        ctx.fill();
      }
      requestAnimationFrame(draw);
    }

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('mousemove', function (e) {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    resize();
    requestAnimationFrame(draw);
  }

  /* ---------- 탭 ---------- */
  function initTabs() {
    var bars = document.querySelectorAll('[data-tabs]');
    Array.prototype.forEach.call(bars, function (bar) {
      var tabs = Array.prototype.slice.call(bar.querySelectorAll('.tab'));
      if (!tabs.length) return;

      function show(name, focus) {
        var found = false;
        tabs.forEach(function (t) {
          var on = t.getAttribute('data-tab') === name;
          t.setAttribute('aria-selected', String(on));
          t.tabIndex = on ? 0 : -1;
          if (on) found = true;
          if (on && focus) t.focus();
        });
        if (!found) return false;
        tabs.forEach(function (t) {
          var panel = document.getElementById(t.getAttribute('data-tab'));
          if (panel) panel.hidden = t.getAttribute('data-tab') !== name;
        });
        return true;
      }

      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () {
          show(t.getAttribute('data-tab'), false);
          try {
            history.replaceState(null, '', '#' + t.getAttribute('data-tab'));
          } catch (e) { }
        });
        t.addEventListener('keydown', function (e) {
          var next = null;
          if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
          if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
          if (e.key === 'Home') next = tabs[0];
          if (e.key === 'End') next = tabs[tabs.length - 1];
          if (next) {
            e.preventDefault();
            show(next.getAttribute('data-tab'), true);
          }
        });
      });

      var hash = (location.hash || '').replace('#', '');
      var start = tabs[0].getAttribute('data-tab');
      tabs.forEach(function (t) { if (t.getAttribute('data-tab') === hash) start = hash; });
      show(start, false);
    });
  }
  initTabs();

  /* 다른 페이지에서 #탭아이디 로 들어온 경우 */
  window.addEventListener('hashchange', function () {
    var hash = (location.hash || '').replace('#', '');
    if (!hash) return;
    var panel = document.getElementById(hash);
    if (!panel) return;
    var bar = panel.closest ? panel.closest('[data-tabs]') : null;
    if (!bar) return;
    var tab = bar.querySelector('.tab[data-tab="' + hash + '"]');
    if (tab && !tab.closest('.tabpanel')) tab.click();
  });

  /* ---------- 접기 열면 지연 렌더(차트 폭) 보정 ---------- */
  document.querySelectorAll('details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      window.dispatchEvent(new Event('resize'));
      var fills = d.querySelectorAll('.hbar-fill');
      Array.prototype.forEach.call(fills, function (f) {
        if (f.getAttribute('data-w')) f.style.width = f.getAttribute('data-w') + '%';
      });
    });
  });

  /* ---------- 스크롤 등장 ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if (revealEls.length) {
    if (reduceMotion) {
      revealEls.forEach(function (el) { el.classList.add('in'); });
    } else {
      revealEls.forEach(function (el) {
        el.style.opacity = '0';
        el.style.transform = 'translateY(10px)';
        el.style.transition = 'opacity .5s ease, transform .5s ease';
      });
      var pending = revealEls.slice();
      var ticking = false;
      var check = function () {
        ticking = false;
        var vh = window.innerHeight || 800;
        pending = pending.filter(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < vh * 0.94 && r.bottom > -40) {
            el.style.opacity = '';
            el.style.transform = '';
            el.classList.add('in');
            return false;
          }
          return true;
        });
      };
      var schedule = function () {
        if (!ticking) { ticking = true; requestAnimationFrame(check); }
      };
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
      check();
      setTimeout(check, 500);
      setTimeout(check, 1200);
    }
  }

  /* ---------- 공용 도우미 ---------- */
  window.ISR = window.ISR || {};
  window.ISR.sourceLink = function (id, locator) {
    var a = document.createElement('a');
    a.className = 'srclink';
    a.href = 'archive.html?source=' + encodeURIComponent(id);
    a.textContent = id;
    if (locator) {
      a.title = locator;
      a.setAttribute('aria-label', id + ' 출처 열기 — ' + locator);
    } else {
      a.setAttribute('aria-label', id + ' 출처 열기');
    }
    return a;
  };
  window.ISR.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  window.ISR.num = function (n, dec) {
    return Number(n).toLocaleString('ko-KR', {
      minimumFractionDigits: dec == null ? 2 : dec,
      maximumFractionDigits: dec == null ? 2 : dec
    });
  };
})();
