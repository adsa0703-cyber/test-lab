/* 과거 10년 — 1~5호기 추적, 예산 차트, 사업규모 비교, 83건 기록 탐색 */
(function () {
  'use strict';
  var D = window.ISR_HISTORY;
  if (!D) return;

  var esc = window.ISR.esc;
  var num = window.ISR.num;
  var sourceLink = window.ISR.sourceLink;

  var records = D.records.slice();
  var byId = {};
  records.forEach(function (r) { byId[r.id] = r; });

  var AREA = D.areaNames || { 1: '정책·계획', 2: '사업·획득', 3: '예산', 4: '사건·변곡점', 5: '참여 주체', 6: '성과·한계' };
  var GROUP = D.groupNames || {};

  function areaBadge(a) {
    var cls = { 1: 'blue', 2: 'amber', 3: 'green', 4: 'violet', 5: 'slate', 6: 'rose' }[a] || '';
    return '<span class="badge ' + cls + '">' + esc(AREA[a] || '') + '</span>';
  }
  function groupBadge(g) {
    return '<span class="badge">' + esc(GROUP[g] || g) + '</span>';
  }
  function sourceChips(srcs, withLoc) {
    return (srcs || []).map(function (s) {
      var a = sourceLink(s.id, s.locator).outerHTML;
      return withLoc && s.locator ? a + '<span class="loc">' + esc(s.locator) + '</span>' : a;
    }).join(' ');
  }

  /* ================= 1~5호기 추적 표 ================= */
  (function tracker() {
    var root = document.getElementById('tracker-root');
    if (!root) return;
    var stages = [['launch', '발사'], ['assessment', '시험 · 판정'], ['operation', '전력화 · 운용']];

    var html = '<div class="tbl-wrap"><table class="tbl"><caption>' +
      esc(D.satelliteCaption || '425사업 1~5호기: 발사·시험·판정·전력화 대응') + '</caption><thead><tr>' +
      '<th scope="col" style="width:15%">호기 · 센서</th>';
    stages.forEach(function (s) { html += '<th scope="col">' + s[1] + '</th>'; });
    html += '</tr></thead><tbody>';

    D.satellites.forEach(function (row) {
      var sensorCls = row.sensor === 'SAR' ? 'amber' : 'blue';
      html += '<tr><th scope="row"><span class="nowrap" style="display:flex;align-items:center;gap:7px">' +
        '<span class="badge ' + sensorCls + '">' + esc(row.sensor) + '</span>' +
        '<b>' + row.unit + '호기</b></span></th>';
      stages.forEach(function (st) {
        var list = row[st[0]] || [];
        if (!list.length) {
          html += '<td class="dim" style="font-size:12px">기록 없음</td>';
          return;
        }
        html += '<td>';
        list.forEach(function (e) {
          var rec = byId[e.record];
          html += '<div style="margin-bottom:9px;line-height:1.55">' +
            '<div style="font-size:13px;color:var(--ink);font-weight:600">' + esc(e.text) + '</div>' +
            '<div style="font-size:11px;color:var(--ink-3);margin-top:2px">' + esc(e.qualification) + '</div>' +
            (rec && rec.sources.length ? '<div class="srclist" style="margin-top:4px">' + sourceChips(rec.sources, false) + '</div>' : '') +
            '</div>';
        });
        html += '</td>';
      });
      html += '</tr>';
    });
    html += '</tbody></table>';
    html += '<p class="tbl-note">' + esc(D.satelliteNote || '') + '</p></div>';
    root.innerHTML = html;
  })();

  /* ================= 예산 차트 ================= */
  (function budgetChart() {
    var host = document.getElementById('budget-chart');
    if (!host) return;
    var data = D.budget;
    var W = 900, H = 350;
    var m = { t: 26, r: 16, b: 40, l: 52 };
    var pw = W - m.l - m.r;
    var ph = H - m.t - m.b;
    var maxY = 2500;
    var gw = pw / data.length;
    var bw = Math.min(15, gw * 0.24);

    function y(v) { return m.t + ph - (v / maxY) * ph; }
    function fmt(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

    var s = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="425사업 2016년부터 2026년까지 연도별 확정 본예산과 결산 지출 막대그래프">';

    for (var t = 0; t <= maxY; t += 500) {
      s += '<line class="grid-line' + (t === 0 ? ' base' : '') + '" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(t) + '" y2="' + y(t) + '"/>';
      s += '<text class="axis-text" x="' + (m.l - 10) + '" y="' + (y(t) + 3.5) + '" text-anchor="end">' + fmt(t) + '</text>';
    }
    s += '<text class="axis-label" x="' + (m.l - 10) + '" y="' + (m.t - 10) + '" text-anchor="end">억 원</text>';

    data.forEach(function (d, i) {
      var cx = m.l + gw * i + gw / 2;
      var bH = (d.budget / maxY) * ph;
      var oH = d.outlay == null ? 0 : (d.outlay / maxY) * ph;
      s += '<g class="bar-group"><title>' + d.year + '년 · 확정 본예산 ' + num(d.budget) + '억 원' +
        (d.outlay == null ? ' · 결산 미수록' : ' · 결산 지출 ' + num(d.outlay) + '억 원') + '</title>';
      s += '<rect x="' + (cx - bw - 2) + '" y="' + (m.t + ph - bH) + '" width="' + bw + '" height="' + bH + '" rx="2.5" class="bar-b"/>';
      if (d.outlay != null) {
        s += '<rect x="' + (cx + 2) + '" y="' + (m.t + ph - oH) + '" width="' + bw + '" height="' + oH + '" rx="2.5" class="bar-o"/>';
      } else {
        s += '<text class="missing" x="' + (cx + 2 + bw / 2) + '" y="' + (m.t + ph - 6) + '" text-anchor="middle">미수록</text>';
      }
      s += '<text class="axis-text" x="' + cx + '" y="' + (m.t + ph + 17) + '" text-anchor="middle" style="font-size:10.5px">' + String(d.year).slice(2) + '</text>';
      s += '</g>';
    });
    s += '<text class="axis-label" x="' + (W - m.r) + '" y="' + (m.t + ph + 33) + '" text-anchor="end">연도(20xx) · 원장 기준 2026-11-05</text>';
    s += '</svg>';
    host.innerHTML = s;

    var tb = document.getElementById('budget-table-body');
    if (tb) {
      tb.innerHTML = data.map(function (d) {
        return '<tr>' +
          '<th scope="row" class="num">' + d.year + '</th>' +
          '<td class="num"><strong>' + num(d.budget) + '</strong></td>' +
          '<td class="num">' + (d.outlay == null ? '<span class="badge amber">미수록</span>' : num(d.outlay)) + '</td>' +
          '<td>' + sourceLink('SRC-036', d.year + '년 확정 본예산').outerHTML +
          (d.outlay == null ? '' : ' ' + sourceLink('SRC-037', d.year + '년 결산 지출').outerHTML) + '</td>' +
          '</tr>';
      }).join('');
    }

    /* 사업 규모 비교 */
    var scale = document.getElementById('scale-bars');
    if (scale) {
      var items = [
        { l: '군정찰위성-Ⅱ 계획', s: '2027–2035 · 약 1조 8,000억 · 의결 당시 계획', v: 18000, c: 'c2', src: 'V3-DOC-01' },
        { l: '초소형위성체계 상위사업', s: '2022–2030 · 1조 4,223억 · 2023 공동계획', v: 14223, c: 'c1', src: 'SRC-006' },
        { l: 'SAR 군집 입찰 기초금액', s: '5,671.96억 · VAT 포함 · 2026.09.03', v: 5671.96, c: 'c3', src: 'SRC-046' },
        { l: 'SAR 군집 우선협상 공시액', s: '3,349.7억 · VAT 제외 · 2026.10.30', v: 3349.7, c: 'c3', src: 'SRC-047' },
        { l: '초소형 군지상체 계약', s: '약 991억 · 다년도 하위 과업', v: 991, c: 'c4', src: 'SRC-012' },
        { l: '425 지상체 계약', s: '867.64억 · VAT 제외 · 2026.03 정정', v: 867.64, c: 'c4', src: 'SRC-063' },
        { l: '한화 SAR 검증위성', s: '679억 · 1기 개발계약 발표', v: 679, c: 'c4', src: 'SRC-011' },
        { l: 'KAI 검증모델', s: '670억 · 개발·발사·우주 임무 시험', v: 670, c: 'c4', src: 'SRC-073' }
      ];
      scale.innerHTML = items.map(function (it) {
        var pct = Math.max(1.4, (it.v / 18000) * 100);
        var val = it.v >= 10000 ? (it.v / 10000).toFixed(2) + '조' : num(it.v, it.v % 1 ? 2 : 0) + '억';
        return '<div class="hbar-row">' +
          '<div class="h-label">' + esc(it.l) + '<small>' + esc(it.s) + '</small></div>' +
          '<div class="hbar-track"><div class="hbar-fill ' + it.c + '" data-w="' + pct.toFixed(2) + '"></div></div>' +
          '<div class="hbar-val">' + val + ' <a class="srclink" href="archive.html?source=' + encodeURIComponent(it.src) + '">' + it.src + '</a></div>' +
          '</div>';
      }).join('');

      var fills = Array.prototype.slice.call(scale.querySelectorAll('.hbar-fill'));
      var done = false;
      function paint() {
        if (done) return;
        var r = scale.getBoundingClientRect();
        if (r.top > (window.innerHeight || 800) * 0.95) return;
        done = true;
        fills.forEach(function (f) { f.style.width = f.getAttribute('data-w') + '%'; });
        window.removeEventListener('scroll', paint);
      }
      window.addEventListener('scroll', paint, { passive: true });
      setTimeout(paint, 400);
      paint();
    }
  })();

  /* ================= 83건 기록 탐색 ================= */
  (function explorer() {
    var tlRoot = document.getElementById('tl-root');
    var tableRoot = document.getElementById('table-root');
    var tableBody = document.getElementById('table-body');
    var countEl = document.getElementById('count');
    if (!tlRoot) return;

    var state = { group: 'all', area: 0, year: 0, kw: '', view: 'cards' };

    var years = Array.from(new Set(records.map(function (r) { return r.year; }))).sort(function (a, b) { return a - b; });
    var yearSel = document.getElementById('year-filter');
    if (yearSel) {
      years.forEach(function (y) {
        var o = document.createElement('option');
        o.value = String(y); o.textContent = y + '년';
        yearSel.appendChild(o);
      });
    }

    function match(r) {
      if (state.group !== 'all' && r.group !== state.group) return false;
      if (state.area && r.areas.indexOf(state.area) < 0) return false;
      if (state.year && r.year !== state.year) return false;
      if (state.kw) {
        var hay = [r.id, r.project, r.type, r.summary, r.headline, r.label,
          (r.sources || []).map(function (s) { return s.id; }).join(' ')].join(' ').toLowerCase();
        if (hay.indexOf(state.kw.toLowerCase()) < 0) return false;
      }
      return true;
    }

    function itemHTML(r) {
      var label = r.label || r.headline || r.summary;
      var badges = (r.areas || []).map(areaBadge).join('');
      var body = '<div class="kv">' +
        '<dt>사업·체계</dt><dd>' + esc(r.project) + ' · ' + esc(r.type) + '</dd>' +
        '<dt>사건일</dt><dd>' + esc(r.eventDate || '—') + '</dd>' +
        '<dt>기록 ID</dt><dd class="mono" style="font-size:11.5px">' + esc(r.id) + '</dd>' +
        '</div>';
      body += '<p>' + esc(r.summary) + '</p>';
      if (r.bullets && r.bullets.length) {
        body += '<ul style="margin:0 0 10px;display:grid;gap:3px;font-size:12.5px">' + r.bullets.map(function (b) {
          return '<li><span style="color:var(--ink-3)">' + esc(b.label) + '</span> — ' + esc(b.text) + '</li>';
        }).join('') + '</ul>';
      }
      if (r.limit) body += '<div class="limit"><b>판단 한계</b> · ' + esc(r.limit) + '</div>';
      body += '<div class="srclist">' + sourceChips(r.sources, true) + '</div>';

      return '<details class="tl-item"><summary>' +
        '<span class="t-main"><span class="t-title">' + esc(label) + '</span>' + badges + '</span>' +
        '<span class="t-sum">' + esc(r.summary) + '</span>' +
        '<span class="t-meta">' + groupBadge(r.group) + '<span class="badge">' + esc(r.year) + '</span></span>' +
        '</summary><div class="tl-body">' + body + '</div></details>';
    }

    function render() {
      var rows = records.filter(match).sort(function (a, b) {
        return a.year - b.year || a.id.localeCompare(b.id);
      });

      if (countEl) {
        countEl.innerHTML = '<b>' + rows.length + '</b>건 표시 중 · 전체 ' + records.length + '건' +
          (state.area ? ' · 영역 ' + esc(AREA[state.area]) : '') +
          (state.group !== 'all' ? ' · ' + esc(GROUP[state.group] || state.group) : '');
      }

      if (!rows.length) {
        tlRoot.innerHTML = '<p class="tl-empty">조건에 맞는 기록이 없음. 필터를 초기화하거나 키워드를 바꿔 보십시오.</p>';
        if (tableBody) tableBody.innerHTML = '<tr><td colspan="5" class="dim">조건에 맞는 기록이 없음.</td></tr>';
        return;
      }

      var html = '<div class="tl">';
      var current = null;
      rows.forEach(function (r) {
        if (r.year !== current) {
          if (current !== null) html += '</div></div>';
          current = r.year;
          var n = rows.filter(function (x) { return x.year === r.year; }).length;
          html += '<div class="tl-year"><div class="yr">' + r.year + '<small>' + n + '건</small></div><div class="tl-items">';
        }
        html += itemHTML(r);
      });
      if (current !== null) html += '</div></div>';
      html += '</div>';
      tlRoot.innerHTML = html;

      if (tableBody) {
        tableBody.innerHTML = rows.map(function (r) {
          var label = r.label || r.headline || r.summary;
          return '<tr>' +
            '<td class="num">' + r.year + '</td>' +
            '<td>' + groupBadge(r.group) + '<div class="small" style="margin-top:4px">' + esc(r.project) + '</div></td>' +
            '<td class="dim" style="font-size:12px">' + esc(r.type) + '</td>' +
            '<td><div style="color:var(--ink);font-weight:600;font-size:13px">' + esc(label) + '</div>' +
            '<div class="small" style="margin-top:3px">' + esc(r.summary) + '</div>' +
            ((r.areas || []).length ? '<div class="tag-row" style="margin-top:6px">' + r.areas.map(areaBadge).join('') + '</div>' : '') + '</td>' +
            '<td>' + sourceChips(r.sources, false) + '</td>' +
            '</tr>';
        }).join('');
      }
    }

    /* 필터 이벤트 */
    document.querySelectorAll('.fbtn[data-group]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.group = b.getAttribute('data-group');
        document.querySelectorAll('.fbtn[data-group]').forEach(function (x) {
          x.setAttribute('aria-pressed', String(x === b));
        });
        render();
      });
    });
    document.querySelectorAll('.fbtn[data-area]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.area = parseInt(b.getAttribute('data-area'), 10);
        document.querySelectorAll('.fbtn[data-area]').forEach(function (x) {
          x.setAttribute('aria-pressed', String(x === b));
        });
        render();
      });
    });
    if (yearSel) {
      yearSel.addEventListener('change', function () {
        state.year = parseInt(yearSel.value, 10) || 0;
        render();
      });
    }
    var kw = document.getElementById('kw');
    var kwTimer;
    if (kw) {
      kw.addEventListener('input', function () {
        clearTimeout(kwTimer);
        kwTimer = setTimeout(function () {
          state.kw = kw.value.trim();
          render();
        }, 130);
      });
    }

    var vc = document.getElementById('view-cards');
    var vt = document.getElementById('view-table');
    function setView(v) {
      state.view = v;
      if (vc) vc.setAttribute('aria-pressed', String(v === 'cards'));
      if (vt) vt.setAttribute('aria-pressed', String(v === 'table'));
      tlRoot.hidden = v !== 'cards';
      if (tableRoot) tableRoot.hidden = v !== 'table';
    }
    if (vc) vc.addEventListener('click', function () { setView('cards'); });
    if (vt) vt.addEventListener('click', function () { setView('table'); });

    var reset = document.getElementById('reset-filters');
    if (reset) {
      reset.addEventListener('click', function () {
        state = { group: 'all', area: 0, year: 0, kw: '', view: state.view };
        document.querySelectorAll('.fbtn[data-group]').forEach(function (x) {
          x.setAttribute('aria-pressed', String(x.getAttribute('data-group') === 'all'));
        });
        document.querySelectorAll('.fbtn[data-area]').forEach(function (x) {
          x.setAttribute('aria-pressed', String(x.getAttribute('data-area') === '0'));
        });
        if (yearSel) yearSel.value = '0';
        if (kw) kw.value = '';
        render();
      });
    }

    render();
  })();
})();
