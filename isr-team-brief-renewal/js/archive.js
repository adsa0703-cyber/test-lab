/* 출처·자료실 — 검색, 필터(분류·기관·연도·사업), 상세 패널, 확인 범위, ?source= 딥링크 */
(function () {
  'use strict';
  var S = window.ISR_SOURCES || [];
  var R = window.ISR_REVIEWS || [];
  if (!S.length) return;

  var esc = window.ISR.esc;
  var state = { q: '', inst: '', year: '', proj: '', kind: '' };
  var grid = document.getElementById('list');
  var countEl = document.getElementById('count');

  /* ---------- 지표 ---------- */
  function setStat(id, value, unit) {
    var el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = value + (unit ? '<em>' + unit + '</em>' : '');
  }
  function orgsOf(s) { return (s.org && s.org.length) ? s.org : [s.institution]; }
  var allOrgs = Array.from(new Set([].concat.apply([], S.map(orgsOf))));
  setStat('stat-total', S.length, '');
  setStat('stat-kind', new Set(S.map(function (s) { return s.kind; })).size, '종');
  setStat('stat-inst', allOrgs.length, '곳');
  setStat('stat-review', R.length, '건');

  /* ---------- 필터 옵션 ---------- */
  function fillSelect(sel, values, suffix) {
    if (!sel) return;
    values.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v;
      o.textContent = v + (suffix || '');
      sel.appendChild(o);
    });
  }
  function ymd(s) {
    var m = String(s || '').match(/(19|20)\d{2}/);
    return m ? m[0] : '';
  }

  var insts = allOrgs.slice().sort(function (a, b) {
    return a.localeCompare(b, 'ko');
  });
  var yrs = Array.from(new Set(S.map(function (s) { return ymd(s.date); }).filter(Boolean))).sort().reverse();
  var projs = Array.from(new Set([].concat.apply([], S.map(function (s) { return s.projects || []; })))).sort(function (a, b) {
    return a.localeCompare(b, 'ko');
  });
  var kinds = Array.from(new Set(S.map(function (s) { return s.kind; }))).sort(function (a, b) {
    return a.localeCompare(b, 'ko');
  });
  fillSelect(document.getElementById('f-inst'), insts);
  fillSelect(document.getElementById('f-year'), yrs, '년');
  fillSelect(document.getElementById('f-proj'), projs);
  fillSelect(document.getElementById('f-kind'), kinds);

  /* ---------- 정렬: 최근 발행 우선 ---------- */
  var sorted = S.slice().sort(function (a, b) {
    var ya = ymd(a.date), yb = ymd(b.date);
    if (ya && yb && ya !== yb) return yb.localeCompare(ya);
    if (ya && !yb) return -1;
    if (!ya && yb) return 1;
    return String(a.id).localeCompare(String(b.id));
  });

  /* ---------- 목록 ---------- */
  function match(s) {
    if (state.inst && orgsOf(s).indexOf(state.inst) < 0) return false;
    if (state.kind && s.kind !== state.kind) return false;
    /* 연도는 문서의 대표 연도(맨 앞 연도)로만 비교 — '2021–2027 (2026-12-01 확인)'이 2026으로 잡히지 않게 */
    if (state.year && ymd(s.date) !== state.year) return false;
    if (state.proj && (s.projects || []).indexOf(state.proj) < 0) return false;
    if (state.q) {
      var hay = [s.id, s.title, s.institution, s.kind, s.kind_raw || '', s.date, s.summary, s.locator,
        (s.projects || []).join(' ')].join(' ').toLowerCase();
      if (hay.indexOf(state.q.toLowerCase()) < 0) return false;
    }
    return true;
  }

  function draw() {
    var rows = sorted.filter(match);
    if (countEl) {
      countEl.innerHTML = '<b>' + rows.length + '</b>건 표시 중 · 전체 ' + S.length + '건' +
        (state.kind ? ' · 분류 ' + esc(state.kind) : '') +
        (state.proj ? ' · ' + esc(state.proj) : '') +
        (state.year ? ' · ' + esc(state.year) + '년' : '');
    }
    if (!rows.length) {
      grid.innerHTML = '<p class="tl-empty">조건에 맞는 자료가 없음. 필터를 초기화하거나 키워드를 바꿔 보십시오.</p>';
      return;
    }
    grid.innerHTML = rows.map(function (s) {
      return '<article class="src-row" tabindex="0" role="button" data-id="' + esc(s.id) + '" aria-label="' + esc(s.id + ' ' + s.title + ' 상세 열기') + '">' +
        '<span class="id">' + esc(s.id) + '</span>' +
        '<span class="t">' + esc(s.title) + '<small>' + esc(s.summary) + '</small></span>' +
        '<span class="inst">' + esc(s.institution) + '<br><span class="badge" style="margin-top:4px">' + esc(s.kind) + '</span></span>' +
        '<span class="date">' + esc(s.date) + '</span>' +
        '</article>';
    }).join('');

    grid.querySelectorAll('.src-row').forEach(function (c) {
      c.addEventListener('click', function () { open(c.getAttribute('data-id')); });
      c.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(c.getAttribute('data-id')); }
      });
    });
  }

  /* ---------- 상세 ---------- */
  var modal = document.getElementById('modal');
  var mbody = document.getElementById('modal-body');
  var lastFocus = null;

  /* uses 문자열의 영역 이름을 실제 페이지·장표 링크로 바꾼다.
     (옛 판본의 코드 2-3·3-1~4-5도 함께 받는다) */
  var USE_MAP = {
    '개요 ② 체계 구조': ['개요 ② 체계 구조', 'index.html#structure'],
    'ISR History 전체': ['ISR History 전체', 'history.html'],
    'ISR History ① 정책': ['ISR History ① 정책', 'history.html#policy'],
    'ISR History ② 획득': ['ISR History ② 획득', 'history.html#acq'],
    'ISR History ③ 예산': ['ISR History ③ 예산', 'history.html#budget'],
    'ISR History ④ 타임라인': ['ISR History ④ 타임라인', 'history.html#events'],
    'ISR History ⑤ 주체': ['ISR History ⑤ 주체', 'history.html#actors'],
    'ISR History ⑥ 성과·한계': ['ISR History ⑥ 성과·한계', 'history.html#outcomes'],
    'Future ISR ① 로드맵': ['Future ISR ① 로드맵', 'future.html#plan'],
    'Future ISR ② 제도·조달': ['Future ISR ② 제도·조달', 'future.html#institution'],
    'Future ISR ③ 유럽·민간 ISR': ['Future ISR ③ 유럽·민간 ISR', 'future.html#global'],
    'Future ISR ④ 시나리오': ['Future ISR ④ 시나리오', 'future.html#scenarios'],
    'Future ISR ⑤ 정책 제언': ['Future ISR ⑤ 정책 제언', 'future.html#recommendations'],
    'AI·AX 거점 ① AI·데이터 병목': ['AI·AX 거점 ① AI·데이터 병목', 'ax-hub.html#bottleneck'],
    'AI·AX 거점 ② 학습데이터·검증': ['AI·AX 거점 ② 학습데이터·검증', 'ax-hub.html#data-eval'],
    'AI·AX 거점 ③ AX 거점·적용안': ['AI·AX 거점 ③ AX 거점·적용안', 'ax-hub.html#ax-hub'],
    'AI·AX 거점 ④ 1년 시범·제언': ['AI·AX 거점 ④ 1년 시범·제언', 'ax-hub.html#pilot'],
    /* 옛 판본 영역 코드 */
    '2-3': ['개요 ② 체계 구조', 'index.html#structure'],
    '2-4': ['개요 ② 체계 구조', 'index.html#structure'],
    '3 History': ['ISR History 전체', 'history.html'],
    '3-1': ['ISR History ① 정책', 'history.html#policy'],
    '3-2': ['ISR History ② 획득', 'history.html#acq'],
    '3-3': ['ISR History ③ 예산', 'history.html#budget'],
    '3-4': ['ISR History ④ 타임라인', 'history.html#events'],
    '3-5': ['ISR History ⑤ 주체', 'history.html#actors'],
    '3-6': ['ISR History ⑥ 성과·한계', 'history.html#outcomes'],
    '4-1': ['Future ISR ① 로드맵', 'future.html#plan'],
    '4-2': ['Future ISR ② 제도·조달', 'future.html#institution'],
    '4-3': ['Future ISR ③ 유럽·민간 ISR', 'future.html#global'],
    '4-4': ['Future ISR ③ 유럽·민간 ISR', 'future.html#global'],
    '4-5': ['Future ISR ③ 유럽·민간 ISR', 'future.html#global']
  };
  function usesHtml(u) {
    var seen = {}, out = [];
    String(u).split(',').forEach(function (x) {
      var t = x.trim();
      var m = USE_MAP[t];
      if (!m || seen[m[0]]) return;
      seen[m[0]] = 1;
      out.push('<a class="use-link" href="' + m[1] + '">' + esc(m[0]) + '</a>');
    });
    return out.join(' ');
  }
  function block(label, text) {
    if (!text) return '';
    return '<div class="m-block"><div class="m-k">' + esc(label) + '</div><p>' + esc(text) + '</p></div>';
  }

  function open(id) {
    var s = S.filter(function (x) { return x.id === id; })[0];
    if (!s || !modal) return;
    lastFocus = document.activeElement;
    mbody.innerHTML =
      '<div class="tag-row">' +
        '<span class="badge blue">' + esc(s.id) + '</span>' +
        '<span class="badge">' + esc(s.kind) + '</span>' +
        '<span class="badge green">공개 자료</span>' +
      '</div>' +
      '<h3 id="m-title">' + esc(s.title) + '</h3>' +
      '<p class="m-inst">' + esc(s.institution) + ' · ' + esc(s.date) + '</p>' +
      '<div class="m-body">' +
        block('요약', s.summary) +
        block('인용 위치', s.locator) +
        block('판단 한계', s.limits) +
        block('확인 상태', s.status) +
        (s.kind_raw && s.kind_raw !== s.kind ? block('자료 형식', s.kind_raw) : '') +
        (s.uses && usesHtml(s.uses) ? '<div class="m-block"><div class="m-k">본문 사용</div><p>' + usesHtml(s.uses) + '</p></div>' : '') +
        ((s.projects && s.projects.length)
          ? '<div class="m-block"><div class="m-k">사업·분야</div><p>' +
            s.projects.map(function (p) { return '<span class="badge" style="margin:0 5px 4px 0">' + esc(p) + '</span>'; }).join('') +
            '</p></div>'
          : '') +
      '</div>' +
      '<div class="m-actions">' +
        (s.url && /^https?:/.test(s.url)
          ? '<a class="btn primary" href="' + esc(s.url) + '" target="_blank" rel="noopener">원문 열기 ↗</a>'
          : '<span class="badge">외부 링크 없음</span>') +
        '<button class="btn" type="button" data-close>닫기</button>' +
      '</div>';

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    var panel = modal.querySelector('.panel');
    if (panel) panel.scrollTop = 0;
    var closeBtn = modal.querySelector('.close');
    if (closeBtn) closeBtn.focus();

    try {
      var u = new URL(location.href);
      u.searchParams.set('source', s.id);
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) { /* file:// 등에서 실패해도 무시 */ }
  }

  function close() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    try {
      var u = new URL(location.href);
      u.searchParams.delete('source');
      history.replaceState(null, '', u.pathname + (u.search === '?' ? '' : u.search) + u.hash);
    } catch (e) { }
  }

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-close')) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) close();
    });
  }

  /* ---------- 이벤트 ---------- */
  var q = document.getElementById('q'), qt;
  if (q) q.addEventListener('input', function () {
    clearTimeout(qt);
    qt = setTimeout(function () { state.q = q.value.trim(); draw(); }, 130);
  });

  [['f-inst', 'inst'], ['f-year', 'year'], ['f-proj', 'proj'], ['f-kind', 'kind']].forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (!el) return;
    el.addEventListener('change', function () {
      state[pair[1]] = el.value;
      draw();
    });
  });

  var reset = document.getElementById('reset');
  if (reset) reset.addEventListener('click', function () {
    state = { q: '', inst: '', year: '', proj: '', kind: '' };
    if (q) q.value = '';
    ['f-inst', 'f-year', 'f-proj', 'f-kind'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = '';
    });
    draw();
  });

  draw();

  /* ---------- 확인 범위 표 ---------- */
  (function reviews() {
    var root = document.getElementById('review-root');
    if (!root) return;
    function render(qv) {
      var rows = R.filter(function (r) {
        if (!qv) return true;
        return (r.key + ' ' + r.title + ' ' + r.level + ' ' + r.detail).toLowerCase().indexOf(qv.toLowerCase()) >= 0;
      });
      if (!rows.length) {
        root.innerHTML = '<p class="tl-empty">조건에 맞는 대조 기록이 없음.</p>';
        return;
      }
      root.innerHTML = '<div class="tbl-wrap"><table class="tbl">' +
        '<caption>문헌별 원문 확인 범위 · ' + rows.length + '건</caption>' +
        '<thead><tr><th scope="col" style="width:24%">검토 ID · 문헌</th><th scope="col" style="width:28%">확인 수준·원인</th><th scope="col">해당 대목과 판단 한계</th></tr></thead><tbody>' +
        rows.map(function (r) {
          var lines = String(r.detail).split('\n');
          var sm = /SRC-\d{3}/.exec(String(r.key));
          var keyHtml = sm
            ? '<a class="srclink rev-link" href="archive.html?source=' + sm[0] + '" data-id="' + sm[0] + '" title="해당 출처 상세 열기">' + esc(r.key) + '</a>'
            : '<span class="mono" style="font-size:10.5px;color:var(--accent-dark)">' + esc(r.key) + '</span>';
          return '<tr>' +
            '<th scope="row">' + keyHtml + '<br>' +
            '<span style="font-weight:600;color:var(--ink);font-size:12.5px">' + esc(r.title) + '</span></th>' +
            '<td style="font-size:12px">' + esc(r.level) + '</td>' +
            '<td style="font-size:12px">' + lines.map(function (l, i) {
              return i === 0 ? '<span style="color:var(--ink)">' + esc(l) + '</span>' : '<br>' + esc(l);
            }).join('') + '</td>' +
            '</tr>';
        }).join('') + '</tbody></table>' +
        '<p class="tbl-note">직접 본문·직접 원표는 해당 대목을 확인한 기록, ‘기존 대조기록 확인’은 이전 판본의 대조 결과를 읽은 상태, ‘열람 실패·시간 초과·403’은 원문 접근이 제한된 원인임. 출처 번호가 붙은 검토 ID는 누르면 해당 출처 상세가 열림.</p></div>';
      root.querySelectorAll('a.rev-link').forEach(function (a) {
        a.addEventListener('click', function (e) {
          e.preventDefault();
          open(a.getAttribute('data-id'));
        });
      });
    }
    render('');
    var qv = document.getElementById('qv'), t;
    if (qv) qv.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { render(qv.value.trim()); }, 130);
    });
  })();

  /* ---------- ?source= 딥링크 ---------- */
  (function fromQuery() {
    var id = null;
    try { id = new URL(location.href).searchParams.get('source'); } catch (e) { }
    if (!id) {
      var m = /[?&]source=([^&]+)/.exec(location.search || '');
      if (m) id = decodeURIComponent(m[1]);
    }
    if (id && S.some(function (s) { return s.id === id; })) open(id);
  })();
})();
