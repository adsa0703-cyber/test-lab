/* 과거 10년 — 1~5호기 단계 표, 예산 차트(선택형), 83건 기록 탐색 */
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
  function sourceIdsOf(recordIds) {
    var seen = {}, out = [];
    (recordIds || []).forEach(function (id) {
      var rec = byId[id];
      if (!rec) return;
      (rec.sources || []).forEach(function (s) {
        if (seen[s.id]) return;
        seen[s.id] = 1;
        out.push(s.id);
      });
    });
    return out;
  }
  function chipRow(ids) {
    if (!ids.length) return '';
    return '<div class="srclist">' + ids.map(function (id) {
      return sourceLink(id).outerHTML;
    }).join(' ') + '</div>';
  }

  /* ================= 1~5호기 현재 단계 (간결 5행) ================= */
  (function tracker() {
    var root = document.getElementById('tracker-root');
    if (!root) return;

    function cell(entry, extra) {
      if (!entry) return '<td class="dim" style="font-size:12px">기록 없음</td>';
      var html = '<td>' +
        '<div style="font-size:13px;font-weight:600;color:var(--ink);line-height:1.5">' + esc(entry.text) + '</div>' +
        '<div style="font-size:11px;color:var(--ink-3);line-height:1.5;margin-top:2px">' + esc(entry.qualification) + '</div>';
      if (extra) {
        html += '<div class="tag-row" style="margin-top:5px"><span class="badge rose">' + esc(extra.text) + '</span></div>';
      }
      return html + '</td>';
    }

    var html = '<div class="tbl-wrap"><table class="tbl"><caption>' +
      esc(D.satelliteCaption || '425사업 1~5호기: 발사·시험·판정·전력화 대응') + '</caption>' +
      '<thead><tr><th scope="col" style="width:14%">호기 · 센서</th>' +
      '<th scope="col" style="width:19%">발사</th>' +
      '<th scope="col" style="width:24%">시험 · 판정</th>' +
      '<th scope="col" style="width:24%">전력화 · 운용</th>' +
      '<th scope="col">근거</th></tr></thead><tbody>';

    D.satellites.forEach(function (row) {
      var launch = (row.launch || [])[0] || null;
      var assess = (row.assessment || []).filter(function (e) { return /판정|종료/.test(e.text || ''); });
      var judged = assess.length ? assess[assess.length - 1] : null;
      var ops = row.operation || [];
      var opMain = ops[0] || null;
      var opAlert = ops.filter(function (e) { return /중단/.test(e.text || ''); })[0] || null;

      var ids = [];
      [launch, judged, opMain, opAlert].forEach(function (e) {
        if (e && e.record) ids.push(e.record);
      });

      var sensorCls = row.sensor === 'SAR' ? 'amber' : 'blue';
      html += '<tr><th scope="row">' +
        '<span class="badge ' + sensorCls + '">' + esc(row.sensor) + '</span>' +
        '<div style="font-size:14px;margin-top:4px"><b>' + esc(row.unit) + '호기</b></div></th>';
      html += cell(launch);
      html += cell(judged);
      html += cell(opMain, opAlert);
      html += '<td>' + chipRow(sourceIdsOf(ids)) + '</td>';
      html += '</tr>';
    });

    html += '</tbody></table>';
    html += '<p class="tbl-note">발사일은 한국 기준. 판정일과 전력화일은 별도 단계로 구분함. 2·3호기 전력화는 정부 실적이 두 호기를 묶어 기록한 값이며, 빈 칸은 채택 기록에 별도 일자가 없음을 뜻하고 해당 활동의 부재가 아님. 4호기 운용 중단은 2026년 10월 보도 당시 상태로 한정함.</p></div>';
    root.innerHTML = html;
  })();

  /* ================= 예산 차트 + 선택 상세 ================= */
  (function budgetChart() {
    var host = document.getElementById('budget-chart');
    if (!host) return;
    var detailEl = document.getElementById('budget-detail');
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

    var s = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="425사업 2016년부터 2026년까지 연도별 확정 본예산과 결산 지출 막대그래프. 막대를 선택하면 해당 연도의 수치를 표시함.">';

    for (var t = 0; t <= maxY; t += 500) {
      s += '<line class="grid-line' + (t === 0 ? ' base' : '') + '" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(t) + '" y2="' + y(t) + '"/>';
      s += '<text class="axis-text" x="' + (m.l - 10) + '" y="' + (y(t) + 3.5) + '" text-anchor="end">' + fmt(t) + '</text>';
    }
    s += '<text class="axis-label" x="' + (m.l - 10) + '" y="' + (m.t - 10) + '" text-anchor="end">억 원</text>';

    data.forEach(function (d, i) {
      var cx = m.l + gw * i + gw / 2;
      var bH = (d.budget / maxY) * ph;
      var oH = d.outlay == null ? 0 : (d.outlay / maxY) * ph;
      s += '<g class="bar-group" data-i="' + i + '" tabindex="0" role="button" aria-label="' +
        d.year + '년 확정 본예산 ' + num(d.budget) + '억 원' +
        (d.outlay == null ? ', 결산 미수록' : ', 결산 지출 ' + num(d.outlay) + '억 원') + '">';
      s += '<rect class="hit" x="' + (m.l + gw * i) + '" y="' + m.t + '" width="' + gw + '" height="' + ph + '"/>';
      s += '<title>' + d.year + '년 · 확정 본예산 ' + num(d.budget) + '억 원' +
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

    var notes = {
      2023: { t: '국회 심의에서 시설공사 착수 지연을 반영해 13.70억 원을 줄임 · 정부안 917.65억 → 확정 903.95억', src: ['SRC-038', 'SRC-164'] },
      2025: { t: '결산 지출이 확정 본예산을 웃돌았으나 예산현액 1,310.28억 안에 들어감', src: ['SRC-037'] },
      2026: { t: '본예산만 확인되며 결산은 원장 기준일(2026-11-05)에 수록되지 않음', src: ['SRC-036', 'SRC-140'] }
    };

    function detailHTML(d) {
      var html = '<span class="bd-k">' + d.year + '년</span>' +
        '<span>확정 본예산 <b>' + num(d.budget) + '억</b></span>' +
        '<span>' + (d.outlay == null ? '결산 <b>미수록</b>' : '결산 지출 <b>' + num(d.outlay) + '억</b>') + '</span>';
      var n = notes[d.year];
      if (n) html += '<span class="bd-note">' + esc(n.t) + '</span>';
      var srcs = n && n.src ? n.src : ['SRC-036'].concat(d.outlay == null ? [] : ['SRC-037']);
      html += '<span class="bd-src">' + srcs.map(function (id) { return sourceLink(id).outerHTML; }).join(' ') + '</span>';
      return html;
    }

    var groups = Array.prototype.slice.call(host.querySelectorAll('.bar-group'));
    var current = -1;

    function select(i) {
      if (i < 0 || i >= data.length) return;
      current = i;
      groups.forEach(function (g, k) {
        g.classList.toggle('sel', k === i);
        g.setAttribute('aria-pressed', String(k === i));
      });
      if (detailEl) detailEl.innerHTML = detailHTML(data[i]);
    }

    groups.forEach(function (g) {
      var i = parseInt(g.getAttribute('data-i'), 10);
      g.addEventListener('click', function () { select(i); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(i); }
      });
      g.addEventListener('focus', function () { select(i); });
    });

    var start = data.length - 2;
    select(start >= 0 ? start : 0);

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

  /* ================= #records 앵커 → 기록 패널 열기 ================= */
  (function recordsAnchor() {
    var panel = document.getElementById('records-panel');
    if (!panel) return;
    function openIfTargeted() {
      if ((location.hash || '') === '#records') panel.open = true;
    }
    openIfTargeted();
    window.addEventListener('hashchange', openIfTargeted);
    var link = document.querySelector('.anchorbar a[href="#records"]');
    if (link) link.addEventListener('click', function () { panel.open = true; });
  })();
})();
