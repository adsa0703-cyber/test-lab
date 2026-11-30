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
  }

  /* ---------- 별 필드 ---------- */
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
      var count = Math.min(230, Math.round((w * h) / 9000));
      stars = [];
      for (var i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 1.25 + 0.25,
          a: Math.random() * 0.55 + 0.18,
          d: Math.random() * 0.6 + 0.15,
          p: Math.random() * Math.PI * 2,
          hue: Math.random()
        });
      }
    }

    function draw(ts) {
      if (!t0) t0 = ts;
      var t = (ts - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var tw = 0.72 + 0.28 * Math.sin(t * s.d + s.p);
        var px = s.x + pointer.x * s.d * 12;
        var py = s.y + pointer.y * s.d * 12;
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.hue > 0.82
          ? 'rgba(255,214,160,' + (s.a * tw) + ')'
          : (s.hue > 0.62 ? 'rgba(168,236,255,' + (s.a * tw) + ')' : 'rgba(226,238,255,' + (s.a * tw) + ')');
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

  /* ---------- 스크롤 등장 ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if (revealEls.length) {
    if (reduceMotion) {
      revealEls.forEach(function (el) { el.classList.add('in'); });
    } else {
      var pending = revealEls.slice();
      var ticking = false;
      var check = function () {
        ticking = false;
        var vh = window.innerHeight || 800;
        pending = pending.filter(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < vh * 0.92 && r.bottom > -60) {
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
      window.addEventListener('hashchange', function () {
        setTimeout(check, 80); setTimeout(check, 450);
      });
      check();
      setTimeout(check, 600);
      setTimeout(check, 1500);
    }
  }

  /* ---------- 하위 내비 현재 위치 ---------- */
  var subLinks = Array.prototype.slice.call(document.querySelectorAll('.subnav a[href^="#"]'));
  if (subLinks.length && 'IntersectionObserver' in window) {
    var targets = subLinks.map(function (a) {
      return document.getElementById(a.getAttribute('href').slice(1));
    }).filter(Boolean);
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        subLinks.forEach(function (a) {
          a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id);
        });
      });
    }, { rootMargin: '-30% 0px -55% 0px' });
    targets.forEach(function (t) { spy.observe(t); });
  }

  /* ---------- 숫자 카운트업 ---------- */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && !reduceMotion && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        var target = parseFloat(el.getAttribute('data-count'));
        var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
        var start = performance.now();
        var dur = 900;
        function step(now) {
          var p = Math.min(1, (now - start) / dur);
          var e = 1 - Math.pow(1 - p, 3);
          var v = target * e;
          el.textContent = v.toLocaleString('ko-KR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        cio.unobserve(el);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { cio.observe(c); });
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
