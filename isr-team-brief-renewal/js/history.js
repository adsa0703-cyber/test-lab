/* 과거 10년 — 1~5호기 추적, 타임라인, 기록 탐색, 예산 차트 */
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

  var AREA = D.areaNames;        // {"1":"정책·계획", ...}
  var GROUP = D.groupNames;      // {"G1":"군 정찰위성 사업", ...}

  function areaBadge(a) {
    var cls = { 1: 'cyan', 2: 'amber', 3: 'emerald', 4: 'violet', 5: 'cyan', 6: 'rose' }[a] || 'plain';
    return '<span class="badge ' + cls + '">' + esc(AREA[a] || '') + '</span>';
  }
  function groupBadge(g) {
    var name = GROUP[g] || g;
    return '<span class="badge plain">' + esc(name) + '</span>';
  }
  function sourceChips(srcs, withLoc) {
    return (srcs || []).map(function (s) {
      var a = sourceLink(s.id, s.locator);
      var html = a.outerHTML;
      if (withLoc && s.locator) html += '<span class="loc">' + esc(s.locator) + '</span>';
      return '<span style="display:inline-flex;align-items:center;margin:0 10px 6px 0">' + html + '</span>';
    }).join('');
  }

  /* =============== 1~5호기 추적 =============== */
  (function tracker() {
    var root = document.getElementById('tracker-root');
    if (!root) return;
    var stages = [
      ['launch', '발사'],
      ['assessment', '시험 · 판정'],
      ['operation', '전력화 · 운용']
    ];
    var html = '';
    html += '<div class="tbl-wrap"><table class="tbl" style="min-width:760px">';
    html += '<caption>' + esc(D.satelliteCaption || '425사업 1~5호기: 발사·시험·판정·전력화 대응') + '</caption>';
    html += '<thead><tr><th scope="col">호기 · 센서</th>';
    stages.forEach(function (s) { html += '<th scope="col">' + s[1] + '</th>'; });
    html += '</tr></thead><tbody>';
    D.satellites.forEach(function (row) {
      html += '<tr><th scope="row" style="min-width:110px">' +
        '<span style="display:flex;align-items:center;gap:8px">' +
        '<span class="glyph" style="width:30px;height:30px;border-radius:6px;display:grid;place-items:center;font-size:9.5px;font-weight:800;' +
        (row.sensor === 'SAR'
          ? 'background:rgba(255,193,94,.12);color:#ffdba2;border:1px solid rgba(255,193,94,.3)'
          : 'background:rgba(79,216,255,.12);color:#a8ecff;border:1px solid rgba(79,216,255,.3)') +
        '">' + row.sensor.replace('/', '/') + '</span>' +
        '<span style="font-size:14px;color:var(--ink)">' + row.unit + '호기</span></span></th>';
      stages.forEach(function (st) {
        var list = row[st[0]] || [];
        if (!list.length) {
          html += '<td style="color:var(--ink-mute);font-size:11.5px">기록 없음</td>';
          return;
        }
        html += '<td>';
        list.forEach(function (e) {
          var rec = byId[e.record];
          html += '<div style="margin-bottom:10px;line-height:1.5">' +
            '<div style="font-size:13px;color:var(--ink);font-weight:600">' + esc(e.text) +
            (e.qualification && /중단/.test(e.qualification) ? ' <span class="badge rose" style="font-size:9px;padding:1px 6px">보도</span>' : '') +
            '</div>' +
            '<div style="font-size:10.5px;color:var(--ink-mute);margin-top:2px">' + esc(e.qualification) + '</div>' +
            (rec && rec.sources.length ? '<div style="margin-top:4px">' + sourceChips(rec.sources, false) + '</div>' : '') +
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

  /* =============== 타임라인 & 표 =============== */
  var state = { group: 'all', area: 0, year: 0, kw: '', view: 'cards' };
  var tlRoot = document.getElementById('tl-root');
  var tableRoot = document.getElementById('table-root');
  var tableBody = document.getElementById('table-body');
  var countEl = document.getElementById('count');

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
      var hay = [r.id, r.project, r.type, r.summary, r.headline, r.label, (r.sources || []).map(function (s) { return s.id; }).join(' ')]
        .join(' ').toLowerCase();
      if (hay.indexOf(state.kw.toLowerCase()) < 0) return false;
    }
    return true;
  }

  function render() {
    var rows = records.filter(match);
    rows.sort(function (a, b) {
      return a.year - b.year || a.id.localeCompare(b.id);
    });

    if (countEl) {
      countEl.innerHTML = '<b>' + rows.length + '</b>건 표시 중 · 전체 ' + records.length + '건' +
        (state.area ? ' · 영역: ' + esc(AREA[state.area]) : '') +
        (state.group !== 'all' ? ' · ' + esc(GROUP[state.group]) : '');
    }

    /* --- 타임라인 --- */
    if (tlRoot) {
      if (!rows.length) {
        tlRoot.innerHTML = '<p class="tl-empty">조건에 맞는 기록이 없다. 필터를 초기화하거나 키워드를 바꿔 보라.</p>';
      } else {
        var html = '<div class="tl">';
        var currentYear = null;
        var openItems = [];
        rows.forEach(function (r) {
          if (r.year !== currentYear) {
            if (currentYear !== null) {
              html += openItems.join('') + '</div></div>';
              openItems = [];
            }
            currentYear = r.year;
            var n = rows.filter(function (x) { return x.year === r.year; }).length;
            html += '<div class="tl-year"><div class="yr">' + r.year + '<small>' + n + '건</small></div><div class="tl-items">';
          }
          openItems.push(itemHTML(r));
        });
        if (currentYear !== null) html += openItems.join('') + '</div></div>';
        html += '</div>';
        tlRoot.innerHTML = html;
      }
    }

    /* --- 표 --- */
    if (tableBody) {
      if (!rows.length) {
        tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--ink-mute);padding:30px">조건에 맞는 기록이 없다.</td></tr>';
      } else {
        tableBody.innerHTML = rows.map(function (r) {
          var label = r.label || r.headline || r.summary;
          return '<tr>' +
            '<td style="font-family:var(--mono);color:var(--ink-soft);white-space:nowrap">' + r.year + '</td>' +
            '<td>' + groupBadge(r.group) + '<div style="margin-top:5px;font-size:12px;color:var(--ink-dim)">' + esc(r.project) + '</div></td>' +
            '<td style="font-size:11.5px;white-space:nowrap">' + esc(r.type) + '</td>' +
            '<td><div style="color:var(--ink);font-weight:600;font-size:13px">' + esc(label) + '</div>' +
            '<div style="font-size:12px;color:var(--ink-dim);margin-top:4px">' + esc(r.summary) + '</div>' +
            (r.areas.length ? '<div style="margin-top:6px;display:flex;gap:4px;flex-wrap:wrap">' + r.areas.map(areaBadge).join('') + '</div>' : '') +
            '</td>' +
            '<td>' + sourceChips(r.sources, false) + '</td>' +
            '</tr>';
        }).join('');
      }
    }
  }

  function itemHTML(r) {
    var label = r.label || r.headline || r.summary;
    var badges = (r.areas || []).map(areaBadge).join('');
    var body = '';
    body += '<div class="kv">' +
      '<dt>사업·체계</dt><dd>' + esc(r.project) + ' · ' + esc(r.type) + '</dd>' +
      '<dt>사건일</dt><dd>' + esc(r.eventDate || '—') + '</dd>' +
      '<dt>기록 ID</dt><dd style="font-family:var(--mono);font-size:11.5px">' + esc(r.id) + '</dd>' +
      '</div>';
    body += '<p style="margin-bottom:10px">' + esc(r.summary) + '</p>';
    if (r.bullets && r.bullets.length) {
      body += '<ul style="margin:0 0 10px;display:grid;gap:4px">' + r.bullets.map(function (b) {
        return '<li style="font-size:12px"><span style="color:var(--ink-mute)">' + esc(b.label) + '</span> — ' + esc(b.text) + '</li>';
      }).join('') + '</ul>';
    }
    if (r.limit) body += '<div class="limit"><b style="color:#ffe1b3">판단 한계</b> · ' + esc(r.limit) + '</div>';
    body += '<div class="srclist">' + sourceChips(r.sources, true) + '</div>';

    return '<details class="tl-item">' +
      '<summary>' +
      '<span class="t-main">' +
      '<span class="t-title">' + esc(label) + '</span>' + badges +
      '</span>' +
      '<span class="t-meta">' + groupBadge(r.group) + '<span class="t-caret">▾</span></span>' +
      '<span class="t-sum">' + esc(r.summary) + '</span>' +
      '</summary>' +
      '<div class="tl-body">' + body + '</div>' +
      '</details>';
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
      document.querySelectorAll('.area-card').forEach(function (c) {
        c.setAttribute('aria-pressed', String(parseInt(c.getAttribute('data-area'), 10) === state.area && state.area !== 0));
      });
      render();
      if (state.area) {
        document.getElementById('timeline').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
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
      }, 120);
    });
  }
  document.querySelectorAll('.area-card').forEach(function (c) {
    function pick() {
      var a = parseInt(c.getAttribute('data-area'), 10);
      var b = document.querySelector('.fbtn[data-area="' + a + '"]');
      if (b) b.click();
    }
    c.addEventListener('click', pick);
    c.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
    });
  });

  var vc = document.getElementById('view-cards');
  var vt = document.getElementById('view-table');
  function setView(v) {
    state.view = v;
    if (vc) vc.setAttribute('aria-pressed', String(v === 'cards'));
    if (vt) vt.setAttribute('aria-pressed', String(v === 'table'));
    if (tlRoot) tlRoot.hidden = v !== 'cards';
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
      document.querySelectorAll('.area-card').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
      if (yearSel) yearSel.value = '0';
      if (kw) kw.value = '';
      render();
    });
  }

  render();

  /* =============== 예산 차트 =============== */
  (function budgetChart() {
    var host = document.getElementById('budget-chart');
    if (!host) return;
    var data = D.budget;
    var W = 900, H = 360;
    var m = { t: 22, r: 14, b: 40, l: 48 };
    var pw = W - m.l - m.r;
    var ph = H - m.t - m.b;
    var maxY = 2500;
    var gw = pw / data.length;
    var bw = Math.min(16, gw * 0.26);

    function y(v) { return m.t + ph - (v / maxY) * ph; }
    var s = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="425사업 연도별 확정 본예산과 결산 지출 막대그래프">';
    s += '<defs>' +
      '<linearGradient id="gBudget" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe9ff"/><stop offset="1" stop-color="#3a7dff"/></linearGradient>' +
      '<linearGradient id="gOutlay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdca8"/><stop offset="1" stop-color="#ff9b47"/></linearGradient>' +
      '</defs>';
    for (var t = 0; t <= maxY; t += 500) {
      s += '<line class="grid-line" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(t) + '" y2="' + y(t) + '"/>';
      s += '<text class="axis-text" x="' + (m.l - 10) + '" y="' + (y(t) + 3) + '" text-anchor="end">' + String(t).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '</text>';
    }
    s += '<text class="axis-text" x="' + (m.l - 10) + '" y="' + (m.t - 8) + '" text-anchor="end">억 원</text>';

    data.forEach(function (d, i) {
      var gx = m.l + gw * i;
      var cx = gx + gw / 2;
      var bH = (d.budget / maxY) * ph;
      var oH = d.outlay == null ? 0 : (d.outlay / maxY) * ph;
      s += '<g class="bar-group">';
      s += '<title>' + d.year + '년 · 본예산 ' + num(d.budget) + '억 원' + (d.outlay == null ? ' · 결산 미수록' : ' · 결산 지출 ' + num(d.outlay) + '억 원') + '</title>';
      s += '<rect x="' + (cx - bw - 2) + '" y="' + (m.t + ph - bH) + '" width="' + bw + '" height="' + bH + '" rx="3" class="bar-b"/>';
      if (d.outlay != null) {
        s += '<rect x="' + (cx + 2) + '" y="' + (m.t + ph - oH) + '" width="' + bw + '" height="' + oH + '" rx="3" class="bar-o"/>';
      } else {
        s += '<text class="missing" x="' + (cx + 2 + bw / 2) + '" y="' + (m.t + ph - 6) + '">미수록</text>';
      }
      s += '<text class="axis-text" x="' + cx + '" y="' + (m.t + ph + 16) + '" text-anchor="middle" style="font-size:10.5px">' + String(d.year).slice(2) + '</text>';
      s += '</g>';
    });
    s += '<text class="axis-text" x="' + (W - m.r) + '" y="' + (m.t + ph + 32) + '" text-anchor="end" style="font-size:9px">연도(20xx) · 원장 기준 2026-11-05</text>';
    s += '</svg>';
    host.innerHTML = s;

    var tb = document.getElementById('budget-table-body');
    if (tb) {
      tb.innerHTML = data.map(function (d) {
        return '<tr>' +
          '<th scope="row">' + d.year + '</th>' +
          '<td><strong>' + num(d.budget) + '</strong></td>' +
          '<td>' + (d.outlay == null ? '<span style="color:var(--ink-mute)">결산 미수록</span>' : num(d.outlay)) + '</td>' +
          '<td>' + sourceLink('SRC-036', d.year + '년 확정 본예산').outerHTML +
          (d.outlay == null ? '' : ' ' + sourceLink('SRC-037', d.year + '년 결산 지출').outerHTML) + '</td>' +
          '</tr>';
      }).join('');
    }

    /* 사업 규모 비교 */
    var scale = document.getElementById('scale-bars');
    if (scale) {
      var items = [
        { l: '군정찰위성-Ⅱ 계획', s: '2027–2035 · 약 1조 8,000억 원 · 의결 당시 계획', v: 18000, c: 'c2', src: 'V3-DOC-01' },
        { l: '초소형위성체계 상위사업', s: '2022–2030 · 1조 4,223억 원 · 2023 공동계획', v: 14223, c: 'c1', src: 'SRC-006' },
        { l: 'SAR 군집 입찰 기초금액', s: '567,196,200,000원 · VAT 포함 · 2026.09.03', v: 5671.962, c: 'c3', src: 'SRC-046' },
        { l: 'SAR 군집 우선협상 공시액', s: '3,349.7억 원 · VAT 제외 · 2026.10.30', v: 3349.7, c: 'c3', src: 'SRC-047' },
        { l: '초소형 군지상체 계약', s: '약 991억 원 · 다년도 하위 과업 계약', v: 991, c: 'c4', src: 'SRC-012' },
        { l: '425 지상체 계약', s: '867.64억 원 · VAT 제외 · 2026.03 정정', v: 867.64, c: 'c4', src: 'SRC-063' },
        { l: '한화 SAR 검증위성', s: '679억 원 · 1기 개발계약 발표', v: 679, c: 'c4', src: 'SRC-011' },
        { l: 'KAI 검증모델', s: '670억 원 · 개발·발사·우주 임무 시험', v: 670, c: 'c4', src: 'SRC-073' }
      ];
      scale.innerHTML = items.map(function (it) {
        var pct = Math.max(1.2, (it.v / 18000) * 100);
        return '<div class="hbar-row">' +
          '<div class="h-label">' + esc(it.l) + '<small>' + esc(it.s) + '</small></div>' +
          '<div class="hbar-track"><div class="hbar-fill ' + it.c + '" data-w="' + pct.toFixed(2) + '"></div></div>' +
          '<div class="hbar-val">' + (it.v >= 1000 ? (it.v / 10000).toFixed(2) + '조' : num(it.v, it.v % 1 ? 2 : 0) + '억') + '</div>' +
          '</div>';
      }).join('');

      var fills = Array.prototype.slice.call(scale.querySelectorAll('.hbar-fill'));
      var done = false;
      function paint() {
        if (done) return;
        var r = scale.getBoundingClientRect();
        if (r.top > (window.innerHeight || 800) * 0.92) return;
        done = true;
        fills.forEach(function (f) { f.style.width = f.getAttribute('data-w') + '%'; });
        window.removeEventListener('scroll', paint);
      }
      window.addEventListener('scroll', paint, { passive: true });
      setTimeout(paint, 400);
      paint();
    }
  })();

  /* =============== 전체 기록 색인 =============== */
  (function explorer() {
    var body = document.getElementById('records-body');
    if (!body) return;
    var st = { group: 'all', kw: '', year: 0, proj: '' };
    var cEl = document.getElementById('count2');

    var y2 = document.getElementById('year2');
    if (y2) {
      Array.from(new Set(records.map(function (r) { return r.year; }))).sort(function (a, b) { return a - b; })
        .forEach(function (y) {
          var o = document.createElement('option');
          o.value = String(y); o.textContent = y + '년';
          y2.appendChild(o);
        });
      y2.addEventListener('change', function () { st.year = parseInt(y2.value, 10) || 0; draw(); });
    }
    var p2 = document.getElementById('proj2');
    if (p2) {
      Array.from(new Set(records.map(function (r) { return r.project; }))).sort(function (a, b) { return a.localeCompare(b, 'ko'); })
        .forEach(function (p) {
          var o = document.createElement('option');
          o.value = p; o.textContent = p;
          p2.appendChild(o);
        });
      p2.addEventListener('change', function () { st.proj = p2.value; draw(); });
    }

    function draw() {
      var rows = records.filter(function (r) {
        if (st.group !== 'all' && r.group !== st.group) return false;
        if (st.year && r.year !== st.year) return false;
        if (st.proj && r.project !== st.proj) return false;
        if (st.kw) {
          var hay = [r.id, r.project, r.type, r.summary, r.headline, r.label, (r.sources || []).map(function (s) { return s.id; }).join(' ')]
            .join(' ').toLowerCase();
          if (hay.indexOf(st.kw.toLowerCase()) < 0) return false;
        }
        return true;
      }).sort(function (a, b) { return a.year - b.year || a.id.localeCompare(b.id); });

      if (cEl) cEl.innerHTML = '<b>' + rows.length + '</b>건 · 전체 ' + records.length + '건';
      body.innerHTML = rows.map(function (r) {
        return '<tr>' +
          '<td style="font-family:var(--mono);color:var(--ink-soft)">' + r.year + '</td>' +
          '<td>' + esc(r.project) + '<div style="margin-top:4px">' + groupBadge(r.group) + '</div></td>' +
          '<td style="font-size:11.5px">' + esc(r.type) + '</td>' +
          '<td><span style="color:var(--ink)">' + esc(r.label || r.headline) + '</span><br><span style="font-size:11.5px;color:var(--ink-mute)">' + esc(r.summary) + '</span></td>' +
          '<td>' + sourceChips(r.sources, false) + '</td>' +
          '</tr>';
      }).join('') || '<tr><td colspan="5" style="text-align:center;padding:26px;color:var(--ink-mute)">조건에 맞는 기록이 없다.</td></tr>';
    }

    document.querySelectorAll('.fbtn[data-group2]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.group = b.getAttribute('data-group2');
        document.querySelectorAll('.fbtn[data-group2]').forEach(function (x) {
          x.setAttribute('aria-pressed', String(x === b));
        });
        draw();
      });
    });
    var k2 = document.getElementById('kw2'), tm;
    if (k2) k2.addEventListener('input', function () {
      clearTimeout(tm);
      tm = setTimeout(function () { st.kw = k2.value.trim(); draw(); }, 120);
    });
    var r2 = document.getElementById('reset2');
    if (r2) r2.addEventListener('click', function () {
      st = { group: 'all', kw: '', year: 0, proj: '' };
      if (k2) k2.value = '';
      if (y2) y2.value = '0';
      if (p2) p2.value = '';
      document.querySelectorAll('.fbtn[data-group2]').forEach(function (x) {
        x.setAttribute('aria-pressed', String(x.getAttribute('data-group2') === 'all'));
      });
      draw();
    });
    draw();
  })();
})();
