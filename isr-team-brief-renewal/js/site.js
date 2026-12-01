/* 우주기반 감시정찰 브리핑 — 공통 스크립트 (라이트 리포트 테마) */
(function () {
  'use strict';

  /* ---------- 모바일 메뉴 ---------- */
  var topbar = document.querySelector('.topbar');
  var toggle = document.querySelector('.nav-toggle');
  if (topbar && toggle) {
    toggle.addEventListener('click', function () {
      var open = topbar.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      toggle.textContent = open ? '✕' : '☰';
    });
    topbar.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && topbar.classList.contains('open')) {
        topbar.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
    document.querySelectorAll('.nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        topbar.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = '☰';
      });
    });
  }

  /* ---------- 화면 테마 전환 (라이트/다크) ---------- */
  (function theme() {
    var root = document.documentElement;
    var btn = document.getElementById('theme-toggle');

    function current() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }

    function sync(mode) {
      root.setAttribute('data-theme', mode);
      if (!btn) return;
      var dark = mode === 'dark';
      btn.setAttribute('aria-pressed', String(dark));
      btn.setAttribute('aria-label', dark ? '화면 테마 전환: 라이트 모드로 보기' : '화면 테마 전환: 다크 모드로 보기');
      btn.setAttribute('title', dark ? '라이트 모드로 전환' : '다크 모드로 전환');
    }

    sync(current());
    if (!btn) return;

    btn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      sync(next);
      try { localStorage.setItem('isr-theme', next); } catch (e) { /* 저장이 막힌 환경에서는 이번 화면만 전환 */ }
    });
  })();

  /* ---------- 공용 도우미 ---------- */
  window.ISR = window.ISR || {};

  window.ISR.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  window.ISR.num = function (n, dec) {
    if (n == null) return '—';
    return Number(n).toLocaleString('ko-KR', {
      minimumFractionDigits: dec == null ? 2 : dec,
      maximumFractionDigits: dec == null ? 2 : dec
    });
  };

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

  /* ---------- 가로 막대: 화면에 들어오면 채움 ---------- */
  var fills = Array.prototype.slice.call(document.querySelectorAll('.hbar-fill[data-w]'));
  if (fills.length) {
    var painted = false;
    var paint = function () {
      if (painted) return;
      var host = fills[0].closest('.hbars') || fills[0];
      var r = host.getBoundingClientRect();
      if (r.top > (window.innerHeight || 800) * 0.95) return;
      painted = true;
      fills.forEach(function (f) { f.style.width = f.getAttribute('data-w') + '%'; });
      window.removeEventListener('scroll', paint);
    };
    window.addEventListener('scroll', paint, { passive: true });
    window.addEventListener('resize', paint);
    paint();
    setTimeout(paint, 400);
  }

  /* ---------- details 열림 시 막대 폭 재계산 ---------- */
  document.querySelectorAll('details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      d.querySelectorAll('.hbar-fill[data-w]').forEach(function (f) {
        f.style.width = f.getAttribute('data-w') + '%';
      });
    });
  });

  /* ---------- 페이지 내 이동(#id) 시 위치 보정 ---------- */
  window.addEventListener('hashchange', function () {
    var id = (location.hash || '').replace('#', '');
    if (!id) return;
    var el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
})();
