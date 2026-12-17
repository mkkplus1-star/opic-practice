/* ==========================================================
   OPIc 랩 — app.js
   상태 관리 · 출제 · 음성/녹음 · 채점 · 결과 렌더링
   ========================================================== */
(function () {
  'use strict';

  /* ---------------- helpers ---------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function toast(msg, ms) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('is-on'), ms || 3200);
  }

  const GRADE_MAP = {};
  GRADES.forEach(g => { GRADE_MAP[g.id] = g; });

  /* 1번 자기소개 = 실제 OPIc과 같은 워밍업 문항. 총점·등급 산정에서 제외한다. */
  const isWarmup = (q) => !!(q && q.warmup);

  const FN_LABEL = {
    '묘사': '묘사', '과거경험': '과거 경험', '습관/루틴': '습관·루틴',
    '비교': '비교', '롤플레이': '롤플레이', '이슈': '의견·이슈', '선호': '선호'
  };
  const CAT_LABEL = {};
  SURVEY.forEach(part => part.items.forEach(it => {
    CAT_LABEL[part.block] = part.title;
  }));
  Object.assign(CAT_LABEL, {
    intro: '자기소개', issue: '돌발·사회이슈', roleplay: '롤플레이',
    home: '집·동네', work: '직장', school: '학교', hobby: '취미·여가',
    exercise: '운동', travel: '여행', food: '음식·외식', shopping: '쇼핑',
    music: '음악', movie: '영화·공연',
    park: '공원', beach: '해변', cafe: '카페', camping: '캠핑', game: '게임',
    museum: '박물관·미술관', concert: '콘서트', performance: '공연',
    sportsview: '스포츠 관람', drive: '드라이브', volunteer: '자원봉사', interior: '집 꾸미기',
    reading: '독서', cooking: '요리', photography: '사진', instrument: '악기 연주',
    pet: '반려동물', stock: '주식 투자', gardening: '식물·텃밭', singing: '노래',
    writing: '글쓰기', drawing: '그림', dance: '춤',
    gym: '헬스', swimming: '수영', cycling: '자전거', hiking: '등산', golf: '골프',
    yoga: '요가', soccer: '축구', badminton: '배드민턴', tennis: '테니스', noexercise: '운동 안 함',
    staycation: '집에서 보내는 휴가', trip: '여행', biz: '출장',
    family: '가족·친구', roommate: '룸메이트', dorm: '기숙사',
    bank: '은행', post: '우체국', recycling: '재활용', environment: '환경',
    tech: '기술·스마트기기', internet: '인터넷', transit: '대중교통', traffic: '교통체증',
    health: '건강·병원', pharmacy: '약국', weather: '날씨·계절', holiday: '명절·기념일',
    housework: '집안일', furniture: '가구', appliance: '가전제품', salon: '헤어살롱',
    library: '도서관', restaurant: '식당', industry: '산업', neighbor: '이웃',
    fashion: '패션', appointment: '약속·예약', community: '지역 행사',
    geography: '지형·자연', gathering: '모임·파티', rent: '부동산·주거',
    climate: '기후·이상기후', airquality: '미세먼지·대기질', mobile: '휴대폰·모바일',
    internet: '인터넷·온라인', subscription: '구독 서비스', ai: 'AI·자동화',
    hiking: '등산·트레킹',
    tv: 'TV 시청', reality: '리얼리티쇼', news: '뉴스', bar: '술집·바',
    baseball: '야구', neighborcountry: '이웃나라', dentist: '치과',
    leisuretech: '여가×기술', language: '외국어 수업', city: '도시·시골',
    anniversary: '기념일', vacation: '휴가', phone: '전화 통화', hotel: '호텔',
    walking: '걷기', jogging: '조깅', camping: '캠핑', study: '공부 장소',
    houseguest: '집에 손님', season: '계절'
  });

  /* 주제 id → 화면에 보여 줄 콤보 이름 (블록 이름을 우선, 세부 항목은 그 다음) */
  const TOPIC_KO = {};
  Object.keys(CAT_LABEL).forEach(k => { if (!TOPIC_KO[k]) TOPIC_KO[k] = CAT_LABEL[k]; });
  SURVEY.forEach(part => part.items.forEach(it => {
    (it.topics || []).forEach(t => { if (!TOPIC_KO[t]) TOPIC_KO[t] = it.label; });
  }));
  Object.assign(TOPIC_KO, {
    trip: '여행', trip_domestic: '국내여행', trip_overseas: '해외여행', biz: '출장',
    gym: '헬스·운동', park: '공원', beach: '해변', cafe: '카페', movie: '영화 보기',
    performance: '공연 보기', reading: '독서', cooking: '요리', music: '음악',
    gathering: '모임·파티', rent: '부동산·주거', ai: 'AI·자동화', climate: '기후',
    airquality: '미세먼지', subscription: '구독 서비스', mobile: '휴대폰'
  });
  function topicLabel(t) { return TOPIC_KO[t] || CAT_LABEL[t] || t; }

  /* 롤플레이 하위 유형은 이제 각 문항의 sub 필드에 직접 들어 있다 (js/roleplay.js).
     과거 id 호환용으로만 둔다. */
  const RP_SUB = {};

  /* 목표 등급별 영역 최소 기준 (절대 점수 기준) */
  const THRESH = {
    NH: { fn: 22, ctx: 16, acc: 20, fl: 18 },
    IL: { fn: 34, ctx: 26, acc: 30, fl: 28 },
    IM1: { fn: 44, ctx: 36, acc: 40, fl: 36 },
    IM2: { fn: 55, ctx: 46, acc: 50, fl: 45 },
    IM3: { fn: 66, ctx: 56, acc: 60, fl: 56 },
    IH: { fn: 76, ctx: 68, acc: 70, fl: 66 },
    AL: { fn: 86, ctx: 79, acc: 80, fl: 77 }
  };

  const DOMAINS = [
    { key: 'fn', name: '과제 수행', en: 'Function', color: 'teal' },
    { key: 'ctx', name: '문맥·내용', en: 'Context', color: 'blue' },
    { key: 'acc', name: '정확성·시제', en: 'Accuracy', color: 'gold' },
    { key: 'fl', name: '유창성·발화량', en: 'Fluency', color: 'green' }
  ];

  /* ---------------- state ---------------- */
  const S = {
    view: 'home',
    target: 'IM3',
    mode: 'exam',
    difficulty: 3,
    /* 실제 서베이 6파트 구조: 단일 선택 3개 + 복수 선택 4개(합계 12개 이상) */
    survey: {
      field: 'nowork',
      student: 'notstudent',
      course: 'old',
      housing: 'alone',
      leisure: ['movie', 'performance', 'park', 'cafe', 'beach'],
      hobby: ['music'],
      exercise: ['walking', 'jogging', 'hiking'],
      vacation: ['trip_domestic', 'trip_overseas', 'staycation']
    },
    combos: ['home'],
    optAudio: true,
    optSubtitle: true,
    optReplay: true,
    optRecFile: false,
    questions: [],
    comboMeta: [],
    idx: 0,
    answers: [],
    startedAt: 0,
    duration: 40 * 60,
    timeLeft: 40 * 60,
    elapsed: 0,
    timerId: null,
    replayLeft: 1,
    replayUsed: 0,
    heardOnce: false,
    curDur: 0,
    rec: null,
    recChunks: [],
    recStream: null,
    recUrl: null,
    recStart: 0,
    recTick: null,
    recog: null,
    recogText: '',
    /* STT(안드로이드 크롬) 세션 끊김 대응 상태 */
    lastInterim: '',      /* 아직 확정되지 않은 중간 인식문 — onend에서 병합 */
    lastFinalAt: 0,       /* 직전 확정 결과 시각 — 짧은 호흡 판단 */
    sttAutoPeriod: false, /* 앞 텍스트 끝 마침표가 자동으로 붙은 것인지 */
    sttConf: [],          /* 문항별 인식 명료도(confidence) 수집 */
    sttUsed: false,       /* 이번 문항에서 음성인식이 실제로 글자를 만들었는지 */
    recogSessionGotResult: false,
    recogBackoff: 0,
    manualEdit: false,
    sttLowSegs: [],       /* confidence 낮은 확정 구간 — 확인·수정 안내용 */
    lastResultAt: 0,      /* 마지막 인식 결과 시각 — 무음 안내용 */
    noSpeechWarned: false,
    result: null,
    /* 긴 침묵 감지 상태 (문항마다 초기화) */
    pause: { started: false, silenceStart: 0, count: 0, totalSec: 0, lastResultAt: 0,
             ctx: null, analyser: null, timer: null, buf: null }
  };

  /* ==========================================================
     SETUP 화면
     ========================================================== */
  function renderGradeChips() {
    const box = $('#gradeChips');
    box.innerHTML = GRADES.map(g =>
      `<button class="chip${g.id === S.target ? ' is-on' : ''}" data-grade="${g.id}" role="radio" aria-checked="${g.id === S.target}">${g.label}</button>`
    ).join('');
    box.onclick = (e) => {
      const b = e.target.closest('[data-grade]');
      if (!b) return;
      S.target = b.dataset.grade;
      renderGradeChips();
      renderGradeBrief();
    };
  }

  function renderGradeBrief() {
    const g = GRADE_MAP[S.target];
    $('#gradeBrief').innerHTML =
      `<strong>${g.label} · ${g.sub}</strong> — ${g.desc}<br>
       <span class="muted">문항당 목표: <b>${g.words}단어 이상 · 약 ${g.wpm} WPM</b></span>
       <ul>${g.req.map(r => `<li>${r}</li>`).join('')}</ul>`;
  }

  /* ---------------- 서베이 (6파트) ---------------- */
  /* 실제 서베이처럼 앞 문항의 답에 따라 다음 문항이 나타난다.
     ("학생입니까?" → 예 면 "최근 어떤 강의를 수강했습니까?"는 묻지 않는다) */
  function isPartShown(part) {
    if (!part.when) return true;
    return S.survey[part.when.block] !== part.when.not;
  }
  function isPicked(part, item) {
    const v = S.survey[part.block];
    return part.type === 'single' ? v === item.id : (v || []).indexOf(item.id) !== -1;
  }
  function surveyTotal() {
    return SURVEY.filter(p => p.type === 'multi')
      .reduce((n, p) => n + (S.survey[p.block] || []).length, 0);
  }
  function surveyTopics(onlyBlocks) {
    const out = [];
    SURVEY.forEach(part => {
      if (!isPartShown(part)) return;
      if (onlyBlocks && onlyBlocks.indexOf(part.block) === -1) return;
      part.items.forEach(it => {
        if (!isPicked(part, it)) return;
        (it.topics || []).forEach(t => { if (out.indexOf(t) === -1) out.push(t); });
      });
    });
    return out;
  }
  function surveyReady() {
    const multiOk = SURVEY.filter(p => p.type === 'multi')
      .every(p => (S.survey[p.block] || []).length >= p.min);
    return multiOk && surveyTotal() >= SURVEY_MIN_TOTAL;
  }

  function renderSurvey() {
    const box = $('#surveyChips');
    box.innerHTML = SURVEY.filter(isPartShown).map(part => {
      const picked = part.type === 'single' ? [S.survey[part.block]] : (S.survey[part.block] || []);
      const count = picked.filter(Boolean).length;
      const badge = part.type === 'single' ? '1개 선택' : `${part.min}개 이상 · ${count}개`;
      return `<section class="sv-part" data-part="${part.id}">
        <div class="sv-head">
          <span class="sv-part-no">Part ${part.part}${part.step ? ' · ' + part.step : ''}</span>
          <b>${part.title}</b>
          <span class="sv-badge${count < (part.min || 1) ? ' is-short' : ''}">${badge}</span>
        </div>
        <p class="sv-intro">${part.intro || ''}${part.note ? ` <span class="muted">${part.note}</span>` : ''}</p>
        <div class="sv-items" role="${part.type === 'single' ? 'radiogroup' : 'group'}" aria-label="${part.title}">
          ${part.items.map(it => `<button class="sv-item${isPicked(part, it) ? ' is-on' : ''}" data-part="${part.id}" data-item="${it.id}" ${part.type === 'single' ? `role="radio" aria-checked="${isPicked(part, it)}"` : `aria-pressed="${isPicked(part, it)}"`}>
            <span class="sv-ico" aria-hidden="true">${it.icon}</span>${it.label}
          </button>`).join('')}
        </div>
      </section>`;
    }).join('') + '<div class="sv-total" id="surveyTotal"></div>';

    box.onclick = (e) => {
      const b = e.target.closest('[data-item]');
      if (!b) return;
      const part = SURVEY.find(p => p.id === b.dataset.part);
      if (!part) return;
      const id = b.dataset.item;
      if (part.type === 'single') {
        S.survey[part.block] = id;
      } else {
        let list = (S.survey[part.block] || []).slice();
        const at = list.indexOf(id);
        if (at !== -1) {
          if (list.length <= part.min) { toast(`Part ${part.part}는 최소 ${part.min}개를 골라야 합니다.`); return; }
          list.splice(at, 1);
        } else {
          list.push(id);
        }
        /* 실제 서베이처럼 '운동을 전혀 하지 않음'도 다른 운동과 함께 고를 수 있다.
           (여러 개 선택 가능한 문항이므로 상호 해제하지 않는다.)
           운동 주제 출제 여부는 exerciseOn()이 정한다 — '전혀 하지 않음'만 골랐거나
           아무것도 안 골랐을 때만 운동 콤보가 빠지고, 다른 운동을 하나라도 골랐으면 나온다. */
        S.survey[part.block] = list;
      }
      renderSurvey();
      updateStartHint();
    };
    updateStartHint();
  }

  function updateStartHint() {
    const n = S.mode === 'exam'
      ? (S.difficulty <= 2 ? 12 : 15)
      : 0;
    const total = surveyTotal();
    const el = $('#surveyTotal');
    if (el) {
      const ok = surveyReady();
      el.className = 'sv-total ' + (ok ? 'is-ok' : 'is-warn');
      el.innerHTML = `<b>Part 3~6 합계 ${total} / ${SURVEY_MIN_TOTAL}</b>
        <span>${ok
          ? '실제 시험과 같은 조건입니다. 고른 항목 중 일부가 콤보로 출제됩니다.'
          : `실제 시험은 Part 3~6에서 합계 ${SURVEY_MIN_TOTAL}개 이상을 골라야 합니다. ${SURVEY_MIN_TOTAL - total}개 더 골라 주세요.`}</span>`;
    }
    const h = $('#surveyHint');
    if (h) {
      if (S.mode === 'exam') {
        const shortParts = SURVEY.filter(p => p.type === 'multi' && (S.survey[p.block] || []).length < p.min);
        if (total < SURVEY_MIN_TOTAL) {
          h.textContent = `선택 ${total}개 · ${SURVEY_MIN_TOTAL}개 이상 선택 필요 (현재 ${total}개, ${SURVEY_MIN_TOTAL - total}개 더)`;
        } else if (shortParts.length) {
          h.textContent = `선택 ${total}개 · Part ${shortParts.map(p => p.part).join('·')}은(는) 최소 ${shortParts.map(p => p.min).join('·')}개씩 골라야 합니다.`;
        } else {
          h.textContent = `선택 ${total}개 · 이 서베이로 ${n}문항 콤보가 구성됩니다.`
            + (exerciseOn() ? '' : ' 운동을 고르지 않아 운동 주제 콤보는 나오지 않습니다.');
        }
      } else {
        h.textContent = '집중 연습에서는 서베이 대신 콤보를 고릅니다.';
      }
    }
    const btn = $('#startBtn');
    if (btn) btn.classList.toggle('is-blocked', S.mode === 'exam' && !surveyReady());
  }

  function renderCombos() {
    const box = $('#comboChips');
    box.innerHTML = COMBOS.map(c => {
      const count = QDB.filter(q => c.cats.includes(q.cat)).length;
      return `<button class="chip${S.combos.includes(c.id) ? ' is-on' : ''}" data-combo="${c.id}" title="${c.desc}" aria-pressed="${S.combos.includes(c.id)}">
        ${c.label}<span class="n">${count}</span></button>`;
    }).join('');
    box.onclick = (e) => {
      const b = e.target.closest('[data-combo]');
      if (!b) return;
      const id = b.dataset.combo;
      if (S.combos.includes(id)) {
        if (S.combos.length <= 1) { toast('콤보는 최소 1개를 골라야 합니다.'); return; }
        S.combos = S.combos.filter(c => c !== id);
      } else {
        S.combos.push(id);
      }
      renderCombos();
    };
  }

  function renderDiff() {
    const box = $('#diffChips');
    const DIFF_NOTE = {
      1: '12문항 · 자기소개 + 콤보 3세트 + 롤플레이 2문항. 어드밴스 없음 (NH~IL 목표)',
      2: '12문항 · 자기소개 + 콤보 3세트 + 롤플레이 2문항. 어드밴스 없음 (NH~IL 목표)',
      3: '15문항 · 11~13번 롤플레이 + 14~15번은 일반 2문항(비교 → 질문하기) (IM 목표)',
      4: '15문항 · 11~13번 롤플레이 + 14~15번은 일반 2문항(비교 → 질문하기) (IM~IH 목표)',
      5: '15문항 · 11~13번 롤플레이 + 14~15번 어드밴스(일상·기술·환경 비교/의견) (IM3~IH 목표)',
      6: '15문항 · 11~13번 롤플레이 + 14~15번 어드밴스(정책·사회 이슈까지) (IH~AL 목표)'
    };
    box.innerHTML = [1, 2, 3, 4, 5, 6].map(d =>
      `<button class="diff-btn${d === S.difficulty ? ' is-on' : ''}" data-diff="${d}" role="radio" aria-checked="${d === S.difficulty}" title="${d <= 2 ? '12문항 · 어드밴스 없음' : (d <= 4 ? '15문항 · 14~15번 일반 콤보' : '15문항 · 14~15번 어드밴스')}">${d}</button>`
    ).join('');
    const note = $('#diffNote');
    if (note) note.textContent = DIFF_NOTE[S.difficulty] || '';
    box.onclick = (e) => {
      const b = e.target.closest('[data-diff]');
      if (!b) return;
      S.difficulty = Number(b.dataset.diff);
      renderDiff();
      updateStartHint();
      updateStartBtn();
    };
    updateStartBtn();
  }

  function updateStartBtn() {
    const btn = $('#startBtn');
    if (S.mode === 'exam') {
      btn.textContent = `모의고사 시작 (${S.difficulty <= 2 ? 12 : 15}문항 · 40분)`;
    } else {
      btn.textContent = '집중 연습 시작';
    }
  }

  function renderMode() {
    $$('.mode-card').forEach(c => {
      const on = c.dataset.mode === S.mode;
      c.classList.toggle('is-on', on);
      c.setAttribute('aria-checked', String(on));
    });
    const drill = S.mode === 'drill';
    $('#surveyBlock').hidden = S.mode !== 'exam';
    $('#comboBlock').hidden = !drill;
    $('#difficultyBlock').hidden = S.mode !== 'exam';
    /* 집중 연습에서는 난이도 섹션이 숨어 4번이 비므로 응시 옵션 번호를 당긴다 */
    const optTitle = $('#optionsTitle');
    if (optTitle) optTitle.textContent = drill ? '4. 응시 옵션' : '5. 응시 옵션';
    /* 집중 연습은 Replay 무제한이라 제한 옵션을 숨기고 안내로 대체 */
    const replayOpt = $('#replayOpt');
    if (replayOpt) replayOpt.hidden = drill;
    const replayNote = $('#replayNote');
    if (replayNote) replayNote.hidden = !drill;
    updateStartBtn();
    updateStartHint();
  }

  function renderGradeGrid() {
    $('#gradeGrid').innerHTML = GRADES.map(g => `
      <div class="grade-card">
        <b>${g.label}</b><span class="sub">${g.sub}</span>
        <p>${g.desc}</p>
        <ul>${g.req.map(r => `<li>${r}</li>`).join('')}</ul>
        <span class="warn">${g.warn}</span>
      </div>`).join('');
  }

  /* ==========================================================
     출제 엔진
     ========================================================== */
  function pickQ(cats, fns, used, fallbackCats) {
    const pool = QDB.filter(q => !q.warmup);   /* 고정 1번 문항은 일반 출제에서 제외 */
    let arr = pool.filter(q => cats.indexOf(q.cat) !== -1 && (!fns || fns.indexOf(q.fn) !== -1) && !used[q.id]);
    if (!arr.length && fallbackCats) arr = pool.filter(q => fallbackCats.indexOf(q.cat) !== -1 && !used[q.id]);
    if (!arr.length) arr = pool.filter(q => (!fns || fns.indexOf(q.fn) !== -1) && !used[q.id]);
    if (!arr.length) arr = pool.filter(q => !used[q.id]);
    if (!arr.length) return null;
    const q = rnd(arr);
    used[q.id] = true;
    return q;
  }

  function topicsOf(q) {
    if (q.topics) return q.topics;
    if (q.topic) return [q.topic];
    return [q.cat];
  }

  /* 주제 매칭: 세부 항목 → 상위 주제 순으로 내려가며 찾는다 */
  function pickByTopic(topic, fn, used, allowAny) {
    const chain = TOPIC_FALLBACK[topic] || [topic];
    const usable = q => !used[q.id] && q.cat !== 'roleplay' && q.cat !== 'intro';
    for (let i = 0; i < chain.length; i++) {
      const t = chain[i];
      if (!fn) continue;
      const arr = QDB.filter(q => usable(q) && topicsOf(q).indexOf(t) !== -1 && q.fn === fn);
      if (arr.length) { const q = rnd(arr); used[q.id] = true; return q; }
    }
    if (allowAny) {
      for (let i = 0; i < chain.length; i++) {
        const t = chain[i];
        const any = QDB.filter(q => usable(q) && topicsOf(q).indexOf(t) !== -1);
        if (any.length) { const q = rnd(any); used[q.id] = true; return q; }
      }
    }
    return null;
  }

  /* ==========================================================
     콤보 세트 출제 — js/combos.js 의 COMBO_SETS 를 그대로 재생한다.
     실제 시험은 문항을 낱개로 뽑지 않고, 같은 주제 3문항이 한 세트로
     이어진다. 유형(fn)으로 문항을 골라 맞추던 방식은 쓰지 않는다.
     ========================================================== */
  const QBY_ID = {};
  QDB.forEach(q => { if (q && q.id && !QBY_ID[q.id]) QBY_ID[q.id] = q; });

  function setQuestions(set, limit) {
    if (!set) return [];
    const qs = (set.items || []).map(id => QBY_ID[id]).filter(Boolean);
    return limit ? qs.slice(0, limit) : qs;
  }

  /* 세트가 다루는 주제 태그 — 없으면 첫 문항의 주제를 쓴다 */
  function topicsOfSet(set) {
    if (!set) return [];
    if (set.topics && set.topics.length) return set.topics;
    const first = QBY_ID[(set.items || [])[0]];
    if (!first) return [];
    if (first.topics) return first.topics.slice();
    return [first.topic || first.cat];
  }

  /* 서베이에서 고른 항목 → 콤보 세트 id (중복 제거, 고른 순서 유지) */
  function pickedSetIds(blocks) {
    const out = [];
    SURVEY.forEach(part => {
      if (!isPartShown(part)) return;
      if (blocks && blocks.indexOf(part.block) === -1) return;
      part.items.forEach(it => {
        if (!isPicked(part, it)) return;
        const sid = SURVEY_SET[it.id];
        if (sid && out.indexOf(sid) === -1) out.push(sid);
        /* 같은 항목의 두 번째 각도 세트도 후보에 넣는다 */
        const extra = (typeof SURVEY_EXTRA !== 'undefined' && SURVEY_EXTRA[it.id]) || [];
        extra.forEach(function (x) { if (out.indexOf(x) === -1) out.push(x); });
      });
    });
    return out;
  }

  /* 서베이에서 고른 항목의 주제 태그 (롤플레이·어드밴스 세트 연결용) */
  function pickedSurveyTopics() {
    const out = [];
    SURVEY.forEach(part => {
      if (!isPartShown(part)) return;
      part.items.forEach(it => {
        if (!isPicked(part, it)) return;
        (it.topics || []).forEach(t => { if (out.indexOf(t) === -1) out.push(t); });
      });
    });
    return out;
  }

  /* 운동 서베이를 고르지 않았거나 “운동을 전혀 하지 않음”만 골랐는가 */
  function exerciseOn() {
    return (S.survey.exercise || []).some(id => id !== 'noexercise');
  }

  /* 운동 콤보·운동 롤플레이·운동 어드밴스인가 (실제 시험처럼 운동 미선택 시 전부 제외) */
  function isExerciseSet(set) {
    if (!set) return false;
    if ((set.pick || []).some(p => EXERCISE_PICK_IDS.indexOf(p) !== -1)) return true;
    return topicsOfSet(set).some(t => EXERCISE_TOPICS.indexOf(t) !== -1);
  }

  function allowedSet(set) {
    return exerciseOn() || !isExerciseSet(set);
  }

  /* 주제가 겹치는 세트를 우선하고, 없으면 같은 목록에서 아무거나 */
  function pickSetByTopic(list, topics, used) {
    const pool = list.filter(s => used.indexOf(s.id) === -1);
    const use = pool.length ? pool : list;
    const hit = use.filter(s => topicsOfSet(s).some(t => topics.indexOf(t) !== -1));
    const chosen = rnd(hit.length ? hit : use);
    used.push(chosen.id);
    return chosen;
  }

  /* 돌발은 이미 다룬 주제를 피한다 (콤보 1·2와 같은 주제가 또 나오지 않게) */
  function pickDropSet(topics, used, list) {
    const source = list || COMBO_SETS.drop;
    const pool = source.filter(s => used.indexOf(s.id) === -1);
    const fresh = pool.filter(s => !topicsOfSet(s).some(t => topics.indexOf(t) !== -1));
    const chosen = rnd(fresh.length ? fresh : (pool.length ? pool : source));
    used.push(chosen.id);
    return chosen;
  }

  /* 실제 시험 구조 (난이도 구간별로 개수가 다르다)
     · 1~2  (12문항): 1 자기소개 → 콤보1·2·3(각 3) → 롤플레이 2문항(질문·대안). 어드밴스 없음.
     · 3~4  (15문항): 1 자기소개 → 콤보1·2·3(각 3) → 롤플레이 11~13 → 14~15 일반 2문항 콤보(비교 → 질문하기).
     · 5~6  (15문항): 1 자기소개 → 콤보1·2·3(각 3) → 롤플레이 11~13 → 14~15 어드밴스(비교·분석 → 사회 이슈).
       5는 일상·기술·환경·소비형 세트만, 6은 정책·사회구조형까지 전부.
     난이도 6은 실제처럼 과거 경험·비교가 섞인 콤보가 더 자주 나오도록 세트 선택에
     가중을 주지 않고, 14~15 어드밴스 범위만 넓힌다. */
  function bandOfDifficulty(d) {
    return d <= 2 ? 'basic' : (d <= 4 ? 'mid' : 'adv');
  }

  function buildExam() {
    const rows = [];   /* { q, no, label, pos, size } */
    const band = bandOfDifficulty(S.difficulty);
    const need = band === 'basic' ? 12 : 15;
    const usedSets = [];
    const pushCombo = (no, label, items, setId) => {
      const qs = items.filter(Boolean);
      qs.forEach((q, i) => rows.push({ q, no, label, pos: i + 1, size: qs.length, set: setId || '' }));
    };

    /* 1번: 실제 시험과 같은 고정 자기소개(워밍업) */
    pushCombo(0, '자기소개 · 워밍업', [INTRO_WARMUP]);

    /* 운동을 고르지 않은 응시자는 운동 콤보·운동 롤플레이·운동 어드밴스를 후보에서 전부 뺀다 */
    const surveyPool = COMBO_SETS.survey.filter(allowedSet);
    const dropPool = COMBO_SETS.drop.filter(allowedSet);
    const rolePool = COMBO_SETS.roleplay.filter(allowedSet);
    const midPool = COMBO_SETS.mid.filter(allowedSet);
    const advPool = COMBO_SETS.advanced.filter(allowedSet)
      .filter(s => S.difficulty >= 6 || (s.level || 5) <= 5);

    const primary = pickedSetIds(['leisure', 'hobby', 'exercise', 'vacation'])
      .filter(id => allowedSet(comboSetById(id)));
    const secondary = pickedSetIds(['field', 'student', 'course', 'housing'])
      .filter(id => allowedSet(comboSetById(id)));

    /* 콤보 1: 여가·취미·운동·휴가에서 한 세트 */
    const sidA = primary.length ? rnd(primary) : (secondary.length ? rnd(secondary) : 'sv_home');
    usedSets.push(sidA);
    let setA = comboSetById(sidA);
    if (!setQuestions(setA).length) setA = surveyPool[0];
    pushCombo(1, setA.label, setQuestions(setA), setA.id);

    /* 콤보 2: 직업·학생·거주 형태에서 한 세트 (없으면 다른 서베이 주제)
       콤보 1과 같은 주제가 또 나오지 않도록 주제가 겹치는 세트는 후보에서 뺸다. */
    const topicsA = topicsOfSet(setA);
    const noOverlap = (id) => {
      if (id === setA.id) return false;
      const s = comboSetById(id);
      if (!s) return false;
      return !topicsOfSet(s).some(t => topicsA.indexOf(t) !== -1);
    };
    const candB = secondary.concat(primary).filter(noOverlap);
    const fallbackB = surveyPool.filter(s => noOverlap(s.id));
    const sidB = candB.length ? rnd(candB)
      : rnd((fallbackB.length ? fallbackB : surveyPool.filter(s => s.id !== setA.id)).map(s => s.id));
    usedSets.push(sidB);
    let setB = comboSetById(sidB);
    if (!setQuestions(setB).length) setB = surveyPool.filter(s => s.id !== setA.id)[0];
    pushCombo(2, setB.label, setQuestions(setB), setB.id);

    /* 콤보 3: 돌발 — 현황 → 변화 → 경험 */
    const examTopics = pickedSurveyTopics();
    const setD = pickDropSet(examTopics, usedSets, dropPool);
    pushCombo(3, '돌발 · ' + setD.label, setQuestions(setD), setD.id);

    /* 콤보 4: 롤플레이 — 서베이·돌발 주제와 이어지는 상황을 우선 (12문항 구간은 2문항) */
    const rpTopics = examTopics.concat(topicsOfSet(setD));
    const setR = pickSetByTopic(rolePool, rpTopics, usedSets);
    pushCombo(4, '롤플레이 · ' + setR.label, setQuestions(setR, band === 'basic' ? 2 : 3), setR.id);

    /* 콤보 5: 14~15 — 난이도 구간에 따라 유형이 갈린다 */
    if (band === 'mid') {
      const midTopics = examTopics.concat(topicsOfSet(setD), topicsOfSet(setR));
      const setE = pickSetByTopic(midPool, midTopics, usedSets);
      pushCombo(5, '일반 · ' + setE.label, setQuestions(setE), setE.id);
    } else if (band === 'adv') {
      const advTopics = examTopics.concat(topicsOfSet(setD), topicsOfSet(setR));
      const setE = pickSetByTopic(advPool, advTopics, usedSets);
      pushCombo(5, '어드밴스 · ' + setE.label, setQuestions(setE), setE.id);
    }

    const out = rows.slice(0, need);
    S.comboMeta = out.map(x => ({ no: x.no, label: x.label, pos: x.pos, size: x.size, set: x.set }));
    return out.map(x => x.q);
  }


  function buildDrill() {
    const cats = [];
    let issueOnly = false;
    S.combos.forEach(id => {
      const c = COMBOS.find(x => x.id === id);
      if (c) c.cats.forEach(cat => { if (cats.indexOf(cat) === -1) cats.push(cat); });
      if (id === 'issue' && S.combos.length === 1) issueOnly = true;
    });
    let pool = QDB.filter(q => cats.indexOf(q.cat) !== -1);
    /* '돌발·사회이슈'만 골랐을 때는 비교·이슈 문항만 출제한다 */
    if (issueOnly) {
      const adv = pool.filter(q => q.fn === '이슈' || q.fn === '비교');
      if (adv.length) pool = adv;
    }
    return shuffle(pool.length ? pool : QDB.slice());
  }

  function shuffle(a) {
    const arr = a.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  /* ==========================================================
     화면 전환
     ========================================================== */
  function show(view, keepScroll) {
    S.view = view;
    $('#view-home').hidden = view !== 'home';
    $('#view-exam').hidden = view !== 'exam';
    $('#view-result').hidden = view !== 'result';
    if (!keepScroll) scrollTop();
  }

  function scrollTop() {
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    html.style.scrollBehavior = prev;
    requestAnimationFrame(() => {
      html.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
      html.style.scrollBehavior = prev;
    });
  }

  /* ==========================================================
     시험 진행
     ========================================================== */
  function startSession() {
    stopSpeech();
    S.answers = [];
    S.idx = 0;
    S.timeLeft = 40 * 60;
    S.startedAt = Date.now();
    S.questions = S.mode === 'exam' ? buildExam() : buildDrill();
    $('#qTotal').textContent = S.mode === 'exam' ? S.questions.length : S.questions.length;
    $('#modeBadge').textContent = S.mode === 'exam' ? `실전 모의고사 · 난이도 ${S.difficulty}` : '주제별 집중 연습';
    $('#selfHint').textContent = S.mode === 'exam'
      ? '실전 모드에서는 이전 문항으로 돌아갈 수 없습니다. 60~90초 분량으로 답해 보세요.'
      : '연습 모드입니다. 답변을 마치면 즉시 진단과 모범 구조가 나타납니다.';
    show('exam');
    startTimer();
    renderQuestion();
  }

  function startTimer() {
    stopTimer();
    /* 집중 연습은 실전 40분 제한이 아니라 경과 시간을 잰다 */
    if (S.mode === 'drill') {
      S.elapsed = 0;
      paintTimer();
      S.timerId = setInterval(() => { S.elapsed++; paintTimer(); }, 1000);
      return;
    }
    S.timerId = setInterval(() => {
      S.timeLeft--;
      paintTimer();
      if (S.timeLeft <= 0) {
        stopTimer();
        toast('40분이 지났습니다. 자동으로 결과를 계산합니다.', 4000);
        finish();
      }
    }, 1000);
    paintTimer();
  }
  function stopTimer() { if (S.timerId) { clearInterval(S.timerId); S.timerId = null; } }

  function paintTimer() {
    const cap = $('#timerCap');
    if (S.mode === 'drill') {
      const t = Math.max(0, S.elapsed || 0);
      const m = String(Math.floor(t / 60)).padStart(2, '0');
      const s = String(t % 60).padStart(2, '0');
      $('#timerText').textContent = m + ':' + s;
      $('#timer').classList.remove('is-warn');
      $('#timer').classList.add('is-drill');
      if (cap) cap.hidden = false;
      $('#timer').title = '집중 연습 · 경과 시간 (제한 없음)';
      return;
    }
    $('#timer').classList.remove('is-drill');
    if (cap) cap.hidden = true;
    const t = Math.max(0, S.timeLeft);
    const m = String(Math.floor(t / 60)).padStart(2, '0');
    const s = String(t % 60).padStart(2, '0');
    $('#timerText').textContent = m + ':' + s;
    $('#timer').classList.toggle('is-warn', t <= 300);
    $('#timer').title = '실전 모의고사 남은 시간';
  }

  function renderQuestion() {
    const q = S.questions[S.idx];
    if (!q) return;
    S.recToken = (S.recToken || 0) + 1;
    stopRecording(true);
    stopRecog();
    S.curDur = 0;
    resetPause();
    S.manualEdit = false;
    S.recogText = '';
    S.lastInterim = '';
    S.lastFinalAt = 0;
    S.sttAutoPeriod = false;
    S.sttConf = [];
    S.sttUsed = false;
    S.sttLowSegs = [];
    S.lastResultAt = 0;
    S.noSpeechWarned = false;
    S.recogBackoff = 0;
    paintInterim('');
    paintSttReview();
    paintMicLevel(0);
    S.replayUsed = 0;
    S.replayLeft = (S.optReplay && S.mode === 'exam') ? 1 : 99;
    S.heardOnce = false;

    const warm = isWarmup(q);
    const cm = (S.comboMeta || [])[S.idx] || null;
    $('#qNow').textContent = S.idx + 1;
    $('#qCat').textContent = (cm && cm.no ? cm.label : (CAT_LABEL[q.cat] || q.cat));
    $('#qFn').textContent = warm
      ? '자기소개 · 워밍업'
      : q.cat === 'roleplay'
      ? ((q.sub || RP_SUB[q.id]) === 'ask' ? '질문하기 3~4개'
        : (q.sub || RP_SUB[q.id]) === 'solve' ? '문제해결'
        : (q.sub || RP_SUB[q.id]) === 'exp' ? '비슷한 경험 말하기'
        : '대안제시')
      : (FN_LABEL[q.fn] || q.fn);
    const comboEl = $('#qCombo');
    if (comboEl) {
      if (cm && cm.no) comboEl.textContent = `콤보 ${cm.no} · ${cm.pos}/${cm.size} · ${cm.label}`;
      else if (warm) comboEl.textContent = '워밍업 1문항 · 채점 미반영';
      else comboEl.textContent = '';
      comboEl.hidden = !comboEl.textContent;
    }
    $('#qLevel').textContent = warm ? '채점 미반영' : '목표 ' + S.target;
    $('#warmupNote').hidden = !warm;
    $('#qText').textContent = q.q;
    $('#qKo').textContent = q.ko;
    const advCard = !warm && cm && cm.no === 5 && bandOfDifficulty(S.difficulty) === 'adv';
    $('#qTip').textContent = warm
      ? '실제 시험과 똑같은 고정 1번 문항입니다. 인사 → 하는 일 → 사는 곳·취미 → 마무리 순서로 30~45초(3~4문장)면 충분하고, 이 답변은 총점·등급 산정에 들어가지 않습니다.'
      : advCard
      ? '어드밴스 14~15번 — AL을 가르는 변별 문항입니다. 목표 IH라면 과감히 스킵해도 되지만(상한 IH), AL이면 반드시 답하세요. 14번은 비교 기준 → 과거·현재 2쌍 → 평가, 15번은 문제 한 문장 → 사례 → 내 의견 순서로 60~90초 분량이면 충분합니다.'
      : q.fn === '롤플레이'
      ? ((q.sub || RP_SUB[q.id]) === 'ask'
        ? `11번 유형입니다. 최소 ${q.asks || 3}개의 완전한 의문문을 만들어 물어보세요. (Who/What/When/How much/Is there …)`
        : (q.sub || RP_SUB[q.id]) === 'solve'
          ? '12번 유형입니다. ① 사실 설명 → ② 내 요청 → ③ 해결되지 않을 때의 대안 순서로 말하세요.'
          : (q.sub || RP_SUB[q.id]) === 'exp'
            ? '13번 유형입니다. 11·12번과 이어지는 경험 문항이니 ① 언제·어디서·누구와(배경) → ② 무엇이 잘못됐는지(문제) → ③ 어떻게 해결했는지(해결) 순서로 60초 분량 답하세요.'
            : '12번 유형입니다. 문제를 한 문장으로 정리하고 대안 2~3개를 제시한 뒤 하나를 추천하세요.')
      : `${FUNCTION_LIB[q.fn] ? FUNCTION_LIB[q.fn].intent : ''} 목표 ${S.target} 기준 ${GRADE_MAP[S.target].words}단어 이상.`;

    $('#answerBox').value = '';
    $('#selfHint').textContent = warm
      ? '1번은 실제 시험과 같은 워밍업 문항입니다. 30~45초(3~4문장)로 가볍게 답하고 넘어가세요. 채점은 2번부터입니다.'
      : (S.mode === 'exam'
        ? '실전 모드에서는 이전 문항으로 돌아갈 수 없습니다. 60~90초 분량으로 답해 보세요.'
        : '연습 모드입니다. 답변을 마치면 즉시 진단과 모범 구조가 나타납니다.');
    $('#answerBox').placeholder = S.mode === 'exam'
      ? '말한 답변이 자동으로 채워집니다. 지원되지 않으면 직접 입력하세요.'
      : '답변을 말하거나 입력하세요.';
    updateWordCount();
    paintSubtitle();
    paintReplay();
    $('#recAudio').hidden = true;
    $('#recAudio').removeAttribute('src');
    $('#recTime').textContent = '00:00';
    paintRecUI(false);
    setMicNote(micIntroText(), '');
    $('#drillFeedback').hidden = true;
    $('#finishBtn').hidden = false;
    $('#nextBtn').hidden = false;
    $('#nextBtn').textContent = S.idx === S.questions.length - 1 ? '마지막 문항 · 결과 보기' : '다음 문항 →';
    $('#progressFill').style.width = ((S.idx) / S.questions.length * 100) + '%';

    if (S.optAudio) {
      setTimeout(() => playQuestion(false), 350);
    } else {
      setAudioStatus('음성 자동 재생이 꺼져 있습니다. "질문 듣기"를 누르세요.');
    }
    scrollTop();
  }

  function paintSubtitle() {
    const hidden = !S.optSubtitle && S.mode === 'exam';
    $('#qText').classList.toggle('is-hidden', hidden);
    $('#qText').setAttribute('aria-hidden', String(hidden));
    $('#qKo').style.visibility = hidden ? 'hidden' : 'visible';
    $('#subBtn').textContent = hidden ? '👁 자막 켜기' : '🙈 자막 끄기';
  }

  function paintReplay() {
    const btn = $('#replayBtn');
    const playBtn = $('#playBtn');
    const limited = S.mode === 'exam' && S.optReplay;
    if (!limited) {
      btn.disabled = false;
      if (playBtn) { playBtn.disabled = false; playBtn.title = ''; }
      $('#replayCnt').textContent = '∞';
      btn.title = '연습 모드에서는 무제한으로 다시 들을 수 있습니다.';
      return;
    }
    const left = Math.max(0, S.replayLeft);
    const spent = left <= 0;
    btn.disabled = spent;
    /* 자동 재생이 차단된 경우처럼 아직 한 번도 못 들었으면 "질문 듣기"는 열어 둔다 */
    if (playBtn) {
      playBtn.disabled = spent && !!S.heardOnce;
      playBtn.title = playBtn.disabled ? '질문은 처음 1회와 Replay 1회까지만 들을 수 있습니다.' : '';
    }
    $('#replayCnt').textContent = left;
    btn.title = spent ? '실전 모드에서는 Replay 1회만 가능합니다.' : '다시 듣기 1회 남음';
  }

  function setAudioStatus(t) { $('#audioStatus').textContent = t; }

  /* ---------------- 음성 낭독 (Ava 음성 MP3 + 브라우저 폴백) ---------------- */
  let VOICE = null;
  const FEMALE_PREF = ['Ava', 'Microsoft Ava', 'AvaMultilingual', 'Microsoft Aria', 'Aria',
    'Samantha', 'Google US English', 'Microsoft Jenny', 'Jenny', 'Microsoft Zira', 'Zira',
    'Karen', 'Tessa', 'Moira', 'Fiona', 'Serena', 'Allison', 'Susan', 'Catherine', 'Linda',
    'Heather', 'Google UK English Female'];
  const MALE_RE = /(david|mark|george|james|guy|alex|daniel|fred|tom|eric|aaron|arthur|oliver|rishi|male)/i;

  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    const vs = (window.speechSynthesis.getVoices() || []).filter(v => /^en([-_]|$)/i.test(v.lang));
    if (!vs.length) return null;
    for (const name of FEMALE_PREF) {
      const v = vs.find(x => x.name === name)
        || vs.find(x => x.name.toLowerCase().indexOf(name.toLowerCase()) !== -1);
      if (v && !MALE_RE.test(v.name)) return v;
    }
    const us = vs.filter(v => /en[-_]US/i.test(v.lang) && !MALE_RE.test(v.name));
    return us.find(v => /female|woman/i.test(v.name)) || us[0] || vs.find(v => !MALE_RE.test(v.name)) || vs[0];
  }
  if ('speechSynthesis' in window) {
    VOICE = pickVoice();
    window.speechSynthesis.onvoiceschanged = () => { VOICE = pickVoice(); };
  }

  /* 질문 오디오: audio/<문항 id>.mp3 (edge-tts en-US-AvaMultilingualNeural로 미리 생성) */
  const AUDIO_DIR = 'audio/';
  function audioFor(q) { return AUDIO_DIR + q.id + '.mp3'; }
  function ensureAudio() {
    if (!S.audEl) {
      S.audEl = new Audio();
      S.audEl.preload = 'auto';
    }
    return S.audEl;
  }

  function playQuestion(isReplay) {
    const q = S.questions[S.idx];
    if (!q) return;
    if (S.mode === 'exam' && S.optReplay && S.heardOnce) {
      /* 처음 들은 뒤로는 "질문 듣기"도 "다시 듣기"와 같은 남은 횟수를 쓴다 */
      if (S.replayLeft <= 0) { toast('실전 모드에서는 질문을 처음 1회와 Replay 1회까지만 들을 수 있습니다.'); return; }
      S.replayLeft--;
      S.replayUsed = (S.replayUsed || 0) + 1;
      paintReplay();
    }
    playPrompt(q);
  }

  function playPrompt(q) {
    stopSpeech();
    const a = ensureAudio();
    const token = (S.speechToken = (S.speechToken || 0) + 1);
    let fellBack = false;
    const timing = setTimeout(() => {
      if (token !== S.speechToken) return;
      if (!a.paused || (window.speechSynthesis && window.speechSynthesis.speaking)) return;
      if (!fellBack) setAudioStatus('질문 듣기 버튼을 눌러 주세요. (자동 재생이 차단되었습니다)');
    }, 1500);
    const fallback = () => {
      if (fellBack || token !== S.speechToken) return;
      fellBack = true;
      speak(q.q);
    };
    const markHeard = () => {
      if (token !== S.speechToken) return;
      if (!S.heardOnce) { S.heardOnce = true; paintReplay(); }
    };
    a.onplaying = markHeard;
    a.onended = () => {
      clearTimeout(timing);
      if (token === S.speechToken && S.view === 'exam') {
        setAudioStatus('✔ 읽기 완료 · 필요하면 "다시 듣기"');
      }
    };
    a.onerror = fallback;
    try {
      a.src = audioFor(q);
      setAudioStatus('🔊 Ava 목소리로 질문을 읽는 중…');
      const p = a.play();
      if (p && p.catch) p.catch(fallback);
    } catch (e) {
      fallback();
    }
    prefetchNext();
  }

  /* 다음 문항 오디오를 미리 받아 대기 시간을 줄인다 */
  function prefetchNext() {
    const nq = S.questions[S.idx + 1];
    if (!nq || !nq.id) return;
    if (S.audNext && S.audNext.dataset.qid === nq.id) return;
    try {
      const a = new Audio();
      a.preload = 'auto';
      a.dataset.qid = nq.id;
      a.src = audioFor(nq);
      S.audNext = a;
    } catch (e) {}
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) {
      setAudioStatus('이 브라우저는 음성 낭독을 지원하지 않습니다. 자막을 확인하세요.');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.95;
      u.pitch = 1.02;
      const v = VOICE || pickVoice();
      if (v) u.voice = v;
      const name = v ? v.name : '';
      u.onstart = () => {
        if (!S.heardOnce) { S.heardOnce = true; paintReplay(); }
        setAudioStatus('🔊 질문을 읽는 중…' + (name ? ' (' + name + ')' : ''));
      };
      u.onend = () => setAudioStatus('✔ 읽기 완료 · 필요하면 "다시 듣기"');
      u.onerror = () => setAudioStatus('음성 재생에 실패했습니다. 자막을 확인하세요.');
      window.speechSynthesis.speak(u);
    } catch (e) {
      setAudioStatus('음성 재생을 사용할 수 없습니다. 자막을 확인하세요.');
    }
  }

  function stopSpeech() {
    S.speechToken = (S.speechToken || 0) + 1;
    if (S.audEl) { try { S.audEl.pause(); } catch (e) {} }
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
  }

  /* ---------------- 녹음 · 음성인식 (Android Chrome 대응) ---------------- */
  const IS_MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const IS_ANDROID = /Android/i.test(navigator.userAgent);

  function recSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined');
  }
  function srSupported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }
  function inAppBrowser() {
    const ua = navigator.userAgent || '';
    if (IS_ANDROID && /;\s*wv[);]/i.test(ua)) return true;
    return /(KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\/|DaumApps|everytime|Pinterest)/i.test(ua);
  }

  function setMicNote(t, tone) {
    const el = $('#micNote');
    if (!el) return;
    el.textContent = t;
    el.dataset.tone = tone || '';
  }

  /* 확정 전 임시 인식문 — 답변 상자와 분리해 보여 준다 (채점에 섞이지 않게) */
  function paintInterim(t) {
    const el = $('#sttInterim');
    if (!el) return;
    el.textContent = t ? '… ' + t : '';
    el.hidden = !t;
  }

  /* 마이크 입력 레벨 (녹음 스트림이 있을 때만 실제로 움직인다) */
  function paintMicLevel(rms) {
    const wrap = $('#micLevel'), fill = $('#micLevelFill');
    if (!wrap || !fill) return;
    if (!S.recWanted) { wrap.hidden = true; fill.style.width = '0'; return; }
    wrap.hidden = false;
    fill.style.width = Math.min(100, Math.round((rms || 0) * 420)) + '%';
  }

  /* confidence가 낮은 확정 구간을 눌러서 바로 고칠 수 있게 표시 */
  function paintSttReview() {
    const el = $('#sttReview');
    if (!el) return;
    const segs = S.sttLowSegs || [];
    if (!segs.length) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '⚠ 인식이 불안정했던 구간입니다. 눌러서 확인하고, 틀렸으면 직접 고치거나 그 부분만 다시 말해 보세요.<br>' +
      segs.map((s, i) => `<button type="button" class="seg" data-seg="${i}">${escapeHtml(s.text)}</button>`).join('');
    el.onclick = (e) => {
      const b = e.target.closest('[data-seg]');
      if (!b) return;
      const seg = segs[Number(b.dataset.seg)];
      const box = $('#answerBox');
      if (!seg || !box) return;
      const at = box.value.indexOf(seg.text);
      box.focus();
      if (at !== -1) {
        box.setSelectionRange(at, at + seg.text.length);
        box.scrollTop = Math.max(0, (at / Math.max(1, box.value.length)) * box.scrollHeight - 60);
      }
    };
  }

  /* 답변 상자를 recogText로 맞춘다. 사용자가 직접 고치는 중이면 커서를 지킨다. */
  function syncAnswerBox() {
    const box = $('#answerBox');
    if (!box) return;
    const focused = document.activeElement === box;
    const sel = focused ? box.selectionStart : null;
    box.value = S.recogText;
    if (focused && sel != null) {
      const pos = Math.min(sel, box.value.length);
      try { box.setSelectionRange(pos, pos); } catch (e) {}
    } else {
      box.scrollTop = box.scrollHeight;
    }
    updateWordCount();
  }

  /* 확정 전 interim을 버리지 않고 답변에 합친다 (중지·다음 문항 직전 동기 호출) */
  function flushInterim() {
    if (!S.lastInterim) { paintInterim(''); return; }
    const m = mergeInterimStt(S.recogText, S.lastInterim);
    if (m.merged) {
      S.recogText = m.text;
      S.sttUsed = true;
      S.sttAutoPeriod = !!m.auto;
      S.lastFinalAt = Date.now();
    }
    S.lastInterim = '';
    paintInterim('');
    syncAnswerBox();
  }

  function micIntroText() {
    if (srSupported()) {
      if (IS_ANDROID && inAppBrowser()) {
        return '지금은 인앱 브라우저입니다. 마이크가 막혀 있으면 아래 "크롬에서 열기"를 눌러 주세요.';
      }
      return S.optRecFile
        ? '버튼을 누르면 녹음과 음성인식이 함께 시작되고, 말한 영어가 그대로 채워집니다.'
        : '버튼을 누르면 영어 음성인식이 시작되고, 말한 대로 답변이 채워집니다.';
    }
    if (recSupported()) return '이 브라우저는 자동 음성인식을 지원하지 않습니다. 녹음만 되니 답변은 텍스트로 입력해 주세요.';
    return '이 환경에서는 녹음·음성인식을 지원하지 않습니다. 답변을 텍스트로 입력해 주세요.';
  }

  function paintRecUI(on) {
    const btn = $('#recBtn');
    if (!btn) return;
    btn.classList.toggle('is-on', !!on);
    btn.innerHTML = on ? '<span class="dot"></span> 녹음 중지' : '<span class="dot"></span> 녹음 시작';
  }

  async function startRecording() {
    if (!srSupported() && !recSupported()) {
      setMicNote('이 환경에서는 음성인식과 녹음을 모두 쓸 수 없습니다. 아래에 답변을 직접 입력해 주세요.', 'warn');
      return;
    }
    S.recWanted = true;
    S.recogRestarts = 0;
    S.recogErr = '';
    S.recogActive = false;
    /* 이미 적힌 답변(직접 수정 포함) 뒤에 이어서 받아쓴다 */
    const box0 = $('#answerBox');
    if (box0 && box0.value.trim()) S.recogText = box0.value.replace(/\s+/g, ' ').trim();
    else S.recogText = S.recogText || '';
    S.manualEdit = false;
    S.lastResultAt = Date.now();
    S.noSpeechWarned = false;
    S.recStart = Date.now();
    S.curDur = 0;
    S.recToken = (S.recToken || 0) + 1;
    paintRecUI(true);
    paintMicLevel(0);
    setMicNote('🎤 음성인식을 시작합니다. 조용한 곳에서 마이크 가까이, 평소 속도로 말하면 인식이 가장 잘 됩니다.', 'on');

    /* 인식은 마이크 권한 요청과 함께 먼저 시작 — Android Chrome 마이크 점유 충돌을 피한다 */
    startRecog();
    if (S.optRecFile) startRecFile();

    if (S.recTick) clearInterval(S.recTick);
    S.recTick = setInterval(() => {
      const d = Math.floor((Date.now() - S.recStart) / 1000);
      $('#recTime').textContent = String(Math.floor(d / 60)).padStart(2, '0') + ':' + String(d % 60).padStart(2, '0');
      S.curDur = d;
      /* 9초 넘게 인식 결과가 없으면 마이크·환경을 점검하게 안내 */
      if (S.recWanted && !S.noSpeechWarned && S.lastResultAt && Date.now() - S.lastResultAt > 9000) {
        S.noSpeechWarned = true;
        setMicNote('🎤 목소리가 잘 안 들립니다. 마이크에 더 가까이 대고, TV·선풍기 소리를 줄인 뒤 다시 말해 보세요. 이어폰 마이크가 있으면 더 정확합니다.', 'warn');
      }
    }, 500);
  }

  async function startRecFile() {
    const token = S.recToken;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (token !== S.recToken || !S.recWanted) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      S.recStream = stream;
      S.recChunks = [];
      startPauseWatch(stream);
      const rec = new MediaRecorder(stream);
      S.rec = rec;
      rec.ondataavailable = e => { if (e.data && e.data.size) S.recChunks.push(e.data); };
      rec.onstop = () => {
        try {
          if (token !== S.recToken) throw new Error('stale');
          const blob = new Blob(S.recChunks, { type: rec.mimeType || 'audio/webm' });
          if (!blob.size) return;
          if (S.recUrl) URL.revokeObjectURL(S.recUrl);
          S.recUrl = URL.createObjectURL(blob);
          const au = $('#recAudio');
          au.src = S.recUrl;
          au.hidden = false;
        } catch (e) {}
        if (S.recStream) S.recStream.getTracks().forEach(t => t.stop());
        S.recStream = null;
      };
      rec.start();
    } catch (err) {
      /* 권한·인식 오류 안내가 이미 떠 있으면 덮어쓰지 않는다 */
      if (!S.recogActive && !S.recogErr) {
        setMicNote('녹음 파일은 저장하지 못했습니다. 음성인식으로 계속 진행합니다.', 'warn');
      }
    }
  }

  function stopRecording(silent) {
    flushInterim();   /* 확정 전 마지막 말을 잃지 않게 먼저 합친다 */
    S.recWanted = false;
    paintMicLevel(0);
    if (S.recTick) { clearInterval(S.recTick); S.recTick = null; }
    if (S.recogTimer) { clearTimeout(S.recogTimer); S.recogTimer = null; }
    stopPauseWatch();
    if (S.rec && S.rec.state !== 'inactive') {
      try { S.rec.stop(); } catch (e) {}
    }
    S.rec = null;
    if (S.recStream) { S.recStream.getTracks().forEach(t => t.stop()); S.recStream = null; }
    stopRecog();
    if (!silent) {
      paintRecUI(false);
      setMicNote(S.recUrl
        ? '녹음이 저장되었습니다. 아래 플레이어에서 다시 들어 보세요.'
        : '녹음이 끝났습니다. 다시 들으려면 "녹음 파일도 저장"을 켜고 말해 보세요.');
    }
  }

  /* ---------------- 긴 침묵 감지 (5초 이상) ----------------
     답변 도중 5초 이상 멈춘 구간을 문항별로 기록해 유창성 점수에 반영한다.
     · 마이크 녹음이 켜져 있으면 AnalyserNode의 RMS 무음을 0.2초마다 측정
     · 녹음 없이 STT만 쓰면 인식 결과 사이 간격으로 근사한다
     · 첫 발화 전 준비·짧은 호흡은 세지 않는다 (발화가 시작된 뒤의 침묵만) */
  const LONG_PAUSE_MS = 5000;
  const PAUSE_RMS = 0.012;

  function resetPause() {
    stopPauseWatch();
    S.pause = { started: false, silenceStart: 0, count: 0, totalSec: 0, lastResultAt: 0,
               ctx: null, analyser: null, timer: null, buf: null };
  }

  function startPauseWatch(stream) {
    resetPause();
    if (!stream) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = new AC();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      S.pause.ctx = ctx;
      S.pause.analyser = analyser;
      S.pause.buf = new Uint8Array(analyser.fftSize);
      S.pause.timer = setInterval(samplePause, 200);
    } catch (e) {
      S.pause.analyser = null;   /* 실패하면 STT 간격 방식으로 대체 */
    }
  }

  function stopPauseWatch() {
    const P = S.pause;
    if (P && P.timer) { clearInterval(P.timer); P.timer = null; }
    if (P && P.ctx) { try { P.ctx.close(); } catch (e) {} P.ctx = null; P.analyser = null; }
  }

  function samplePause() {
    const P = S.pause;
    if (!P || !P.analyser || !S.recWanted) return;
    P.analyser.getByteTimeDomainData(P.buf);
    let sum = 0;
    for (let i = 0; i < P.buf.length; i++) {
      const v = (P.buf[i] - 128) / 128;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / P.buf.length);
    paintMicLevel(rms);
    const now = Date.now();
    if (rms > PAUSE_RMS) {
      if (P.silenceStart) {
        const ms = now - P.silenceStart;
        if (ms >= LONG_PAUSE_MS) {
          P.count++;
          P.totalSec += Math.round(ms / 1000);
        }
        P.silenceStart = 0;
      }
      P.started = true;
    } else if (P.started && !P.silenceStart) {
      P.silenceStart = now;
    }
  }

  /* STT만 쓸 때: 인식 결과 사이 간격이 5초 이상이면 침묵으로 본다 */
  function noteResultGap() {
    const P = S.pause;
    if (!P || P.analyser) return;
    const now = Date.now();
    if (P.started && P.lastResultAt && now - P.lastResultAt >= LONG_PAUSE_MS) {
      P.count++;
      P.totalSec += Math.round((now - P.lastResultAt) / 1000);
    }
    P.lastResultAt = now;
    P.started = true;
  }

  /* ---------------- STT 문장 정리 · 병합 (안드로이드 크롬 끊김 대응) --------------
     안드로이드 크롬은 잠깐 정적이거나 30~60초가 지나면 onend로 세션을 끊는다.
     이때 ① 확정 전 interim이 통째로 사라지고 ② 재연결이 늦으면 첫 단어가 잘린다.
     아래 함수들은 확정 전 말을 건져 병합하고(dedupe), 문장이 이어지는 자리에
     마침표를 찍지 않아 "When I went to the." / "park with my friends." 같은 토막을 막는다. */

  /* 접속사·전치사·관사·조동사·소유격으로 끝나면 문장이 아직 이어진다 */
  const STT_OPEN_TAIL = /(?:^|\s)(and|but|or|nor|so|because|since|as|if|when|while|although|though|that|which|who|whom|whose|where|before|after|until|unless|to|in|on|at|with|for|of|from|by|about|into|onto|over|under|between|through|during|without|like|than|the|a|an|my|your|his|her|its|our|their|this|these|those|some|any|every|each|is|am|are|was|were|be|been|being|have|has|had|do|does|did|can|could|will|would|shall|should|may|might|must)$/i;

  function sttTokens(t) {
    const s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
    return s ? s.split(' ') : [];
  }
  function sttKey(w) {
    return String(w == null ? '' : w).toLowerCase().replace(/[^a-z0-9']/g, '');
  }

  /* 자주 나오는 오인식·구어체 정리 — 채점과 표시를 깔끔하게 */
  function normalizeStt(txt) {
    let t = String(txt == null ? '' : txt).replace(/\s+/g, ' ').trim();
    if (!t) return '';
    /* OPIc — "o pick / oh pick / opik / o.p.i.c." 류 오인식 ("pick up" 같은 진짜 표현은 건드리지 않는다) */
    t = t.replace(/\b(?:opic|opik|ohpic|ohpik|o\.?p\.?i\.?c)\b/gi, 'OPIc');
    t = t.replace(/\b(?:o|oh)\s+pick\b(?!\s*(?:up|it|out|me|them|one|us|him|her|the|a)\b)/gi, 'OPIc');
    t = t.replace(/\ba\s+pick\b(?=\s*(?:test|exam|score|question|questions|practice|study|level|grade|speaking|class|book|app)\b)/gi, 'OPIc');
    /* 구어체 → 표준 표기 (채점 어휘 인식이 안정된다) */
    t = t.replace(/\bwanna\b/gi, 'want to')
         .replace(/\bgonna\b/gi, 'going to')
         .replace(/\bgotta\b/gi, 'got to')
         .replace(/\bkinda\b/gi, 'kind of')
         .replace(/\bsorta\b/gi, 'sort of')
         .replace(/\bcuz\b/gi, 'because')
         .replace(/\blemme\b/gi, 'let me')
         .replace(/\bgimme\b/gi, 'give me');
    /* 같은 단어가 바로 반복되는 인식 오류 — "I I went to to the" */
    t = t.replace(/\b([A-Za-z']+)(?:\s+\1\b)+/gi, '$1');
    /* 소문자 i 는 대명사 I 로 */
    t = t.replace(/(^|[.!?…]\s+|\s)i(?=\s|'|$)/g, (m, p) => p + 'I');
    return t.replace(/\s+/g, ' ').trim();
  }

  /* 앞 텍스트와 겹치는 단어·접두사 제거 (재시작 뒤 같은 구간을 다시 보내는 경우가 많다) */
  function dedupeStt(prev, add) {
    const pw = sttTokens(prev), aw = sttTokens(add);
    if (!pw.length || !aw.length) return { prev: String(prev || ''), add: String(add || '') };
    const max = Math.min(pw.length, aw.length);
    let k = 0;
    for (let n = max; n >= 1; n--) {
      let ok = true;
      for (let i = 0; i < n; i++) {
        if (sttKey(pw[pw.length - n + i]) !== sttKey(aw[i])) { ok = false; break; }
      }
      if (ok) { k = n; break; }
    }
    if (k) return { prev: pw.join(' '), add: aw.slice(k).join(' ') };
    /* 마지막 단어가 잘려 내려온 경우: "the par" + "park with my friends" */
    const lastW = sttKey(pw[pw.length - 1]);
    const firstW = sttKey(aw[0]);
    if (lastW && firstW && firstW.length > lastW.length && firstW.indexOf(lastW) === 0) {
      return { prev: pw.slice(0, -1).concat([aw[0]]).join(' '), add: aw.slice(1).join(' ') };
    }
    return { prev: pw.join(' '), add: aw.join(' ') };
  }

  /* 마지막 마침표 뒤에 이어진 단어 수 — 한 문장이 지나치게 길어지지 않게 */
  function wordsSinceDot(s) {
    const t = String(s || '').replace(/[.!?…]+$/, '');
    const i = Math.max(t.lastIndexOf('.'), t.lastIndexOf('?'), t.lastIndexOf('!'));
    return wordsIn(i === -1 ? t : t.slice(i + 1));
  }

  /* 확정 조각을 앞 텍스트에 붙인다.
     meta.gapMs   — 직전 확정과의 간격 (1.2초 미만이면 한 호흡으로 본다)
     meta.prevAuto — 앞 텍스트 끝 마침표가 자동으로 붙은 것인지 */
  function appendStt(prev, add, meta) {
    meta = meta || {};
    const p0 = String(prev == null ? '' : prev).replace(/\s+/g, ' ').trim();
    let a = normalizeStt(add);
    if (!a) return { text: p0, auto: !!meta.prevAuto };
    const d = dedupeStt(p0, a);
    const p = d.prev; a = d.add;
    if (!a) return { text: p, auto: !!meta.prevAuto };
    let joined;
    if (!p) {
      joined = a;
    } else if (meta.prevAuto !== false && /\.$/.test(p) && /^[a-z]/.test(a) &&
               meta.gapMs != null && meta.gapMs < 1200 &&
               wordsSinceDot(p) + wordsIn(a) <= 24) {
      /* 짧은 호흡으로 소문자가 이어지면 자동 마침표를 지우고 그대로 잇는다
         (단, 한 문장이 24단어를 넘으면 끊어 문장 수가 사라지지 않게) */
      joined = p.replace(/\.$/, '') + ' ' + a;
    } else {
      joined = p + ' ' + (/[.!?…]$/.test(p) && /^[a-z]/.test(a) ? a.charAt(0).toUpperCase() + a.slice(1) : a);
    }
    /* 마침표는 조각이 아니라 지금까지 이어진 문장 전체를 보고 판단한다
       (3단어 조각이 앞 문장을 끊어 버리지 않게) */
    const text = punctuateStt(joined);
    const auto = /[.!?…]$/.test(text) && !/[.!?…]$/.test(joined);
    return { text: text, auto: auto };
  }

  /* onend에서 확정 전 interim을 건져 병합한다.
     · 5단어 이상이면 병합 후보
     · 5단어 미만이면 앞 텍스트와 겹치지 않는 새 말일 때만 병합 */
  function mergeInterimStt(prev, interim) {
    const base = String(prev == null ? '' : prev).replace(/\s+/g, ' ').trim();
    const it = normalizeStt(interim);
    if (!it) return { text: base, merged: false, auto: false };
    const d = dedupeStt(base, it);
    const rest = sttTokens(d.add);
    const heard = sttTokens(it).length;
    if (!rest.length) return { text: base, merged: false, auto: false };
    if (heard < 5 && rest.length < heard) return { text: base, merged: false, auto: false };
    const out = appendStt(d.prev, d.add, { gapMs: null });
    return { text: out.text, merged: out.text !== base, auto: out.auto };
  }

  /* 문항 핵심 어휘 — 대안(alternative) 선택에 쓴다 */
  const STT_STOP = ['about', 'there', 'their', 'which', 'would', 'could', 'should', 'these', 'those', 'where', 'what', 'when', 'have', 'this', 'that', 'with', 'from', 'your', 'tell', 'describe', 'please', 'compare', 'some', 'most', 'they', 'them', 'than', 'then', 'also', 'just', 'like', 'make', 'question', 'questions', 'think', 'thing', 'things', 'opinion', 'experience', 'talk', 'give'];

  function questionKeywords(q) {
    const out = [];
    const push = s => {
      String(s == null ? '' : s).toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).forEach(w => {
        if (w.length >= 4 && STT_STOP.indexOf(w) === -1 && out.indexOf(w) === -1) out.push(w);
      });
    };
    if (!q) return out;
    (q.voc || []).forEach(push);
    if (q.topic) push(q.topic);
    push(q.q || '');
    (q.body || []).forEach(push);
    return out;
  }

  /* 편집 거리 1 이내인지 (발음이 뭉개져 한 글자만 틀린 대안도 부분 인정) */
  function sttNearWord(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, diff = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++diff > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else { i++; j++; }
    }
    return diff + (a.length - i) + (b.length - j) <= 1;
  }

  function sttKeywordScore(text, kws) {
    const toks = sttTokens(text).map(sttKey).filter(Boolean);
    let n = 0;
    kws.forEach(k => {
      if (k.length < 4) return;
      if (toks.some(t => t === k || (t.length >= 4 && (t.indexOf(k) === 0 || k.indexOf(t) === 0)))) n += 1;
      else if (k.length >= 5 && toks.some(t => t.length >= 4 && sttNearWord(t, k))) n += 0.5;
    });
    return n;
  }

  /* 문법적으로 자연스러운 대안에 주는 소폭 가산 — 반복·잡음·토막 감점 */
  const STT_FUNC = ['a', 'an', 'the', 'is', 'am', 'are', 'was', 'were', 'be', 'do', 'does', 'did', 'to', 'in', 'on', 'at', 'of', 'for', 'with', 'and', 'but', 'so', 'because', 'i', 'you', 'we', 'they', 'he', 'she', 'it', 'my', 'your', 'his', 'her', 'our', 'their', 'that', 'this', 'have', 'has', 'had', 'not', 'very', 'really'];

  /* 흔한 동사 — 동사가 없는 토막·명사 나열 대안을 걸러낸다 */
  const STT_VERBS = ['is', 'am', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'go', 'goes', 'went', 'get', 'got', 'like', 'love', 'think', 'feel', 'felt', 'want', 'need', 'use', 'used', 'make', 'made', 'take', 'took', 'see', 'saw', 'live', 'lived', 'work', 'worked', 'play', 'played', 'visit', 'visited', 'enjoy', 'enjoyed', 'spend', 'spent', 'buy', 'bought', 'eat', 'ate', 'drink', 'meet', 'met', 'watch', 'watched', 'listen', 'study', 'studied', 'travel', 'traveled', 'help', 'helped', 'start', 'started', 'try', 'tried', 'keep', 'kept', 'look', 'looked', 'come', 'came', 'give', 'gave', 'find', 'found', 'tell', 'told', 'say', 'said', 'know', 'knew', 'remember', 'prefer'];

  function sttNaturalScore(text) {
    const w = sttTokens(text);
    if (!w.length) return 0;
    let s = 0;
    const low = String(text).toLowerCase();
    const keys = w.map(sttKey);
    const fn = keys.filter(x => STT_FUNC.indexOf(x) !== -1).length / w.length;
    if (fn >= 0.2 && fn <= 0.55) s += 2;
    else if (w.length >= 5 && fn < 0.08) s -= 3;   /* 기능어 없는 단어 나열 */
    if (keys.some(x => STT_VERBS.indexOf(x) !== -1 || /ed$/.test(x))) s += 2;
    else if (w.length >= 4) s -= 3;                 /* 동사 없는 대안 */
    /* 모음 없는 긴 토큰·자음 뭉침 = 잡음 오인식 */
    keys.forEach(x => {
      if (x.length >= 4 && !/[aeiouy]/.test(x)) s -= 2;
      else if (/[^aeiou]{5,}/.test(x)) s -= 2;
    });
    if (/(^|\s)(uh|um|er|ah)(\s|$)/.test(low)) s -= 2;
    for (let i = 1; i < w.length; i++) if (keys[i] && keys[i] === keys[i - 1]) { s -= 2; break; }
    /* 같은 두 단어 쌍 반복 */
    const seen = {};
    for (let i = 1; i < keys.length; i++) {
      const bg = keys[i - 1] + ' ' + keys[i];
      if (seen[bg]) { s -= 2; break; }
      seen[bg] = 1;
    }
    return s;
  }

  /* isFinal 결과의 maxAlternatives 대안 중에서 문항 어휘·문법에 맞는 것을 고른다.
     (1순위 confidence가 압도적으로 높고 키워드 우위도 없으면 1순위를 그대로 둔다) */
  function pickBestAlternative(res, q) {
    const list = [];
    const n = Math.min((res && res.length) || 0, 10);
    for (let j = 0; j < n; j++) {
      const a = res[j];
      const text = normalizeStt(a && a.transcript);
      if (!text) continue;
      list.push({ i: j, text: text, conf: (a && typeof a.confidence === 'number') ? a.confidence : 0 });
    }
    if (!list.length) return { text: '', confidence: 0, index: 0 };
    if (list.length === 1) return { text: list[0].text, confidence: list[0].conf, index: list[0].i };
    const kws = questionKeywords(q);
    let best = list[0], bestScore = -1e9;
    list.forEach(c => {
      let s = c.conf * 100 + sttKeywordScore(c.text, kws) * 8 + sttNaturalScore(c.text) * 3;
      if (c.i === 0) s += 3;   /* 1순위 후보에 약한 가산 — 어휘가 맞는 대안은 뒤집힐 수 있다 */
      c.score = s;
      if (s > bestScore) { bestScore = s; best = c; }
    });
    if (best.i !== 0) {
      const first = list[0];
      const kwBest = sttKeywordScore(best.text, kws), kwFirst = sttKeywordScore(first.text, kws);
      if (first.conf - best.conf > 0.15 && kwBest <= kwFirst) {
        return { text: first.text, confidence: first.conf, index: 0 };
      }
    }
    return { text: best.text, confidence: best.conf, index: best.i };
  }

  /* 문항별 인식 명료도 요약 — 텍스트로만 입력했으면 null (표시 생략) */
  function sttSummary() {
    if (!S.sttUsed || !S.sttConf.length) return null;
    const avg = S.sttConf.reduce((a, b) => a + b, 0) / S.sttConf.length;
    return { clarity: Math.round(avg * 100), samples: S.sttConf.length };
  }

  /* ---------------- 음성인식 ---------------- */
  function startRecog() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      if (!S.manualEdit) {
        setMicNote('이 브라우저는 자동 음성인식을 지원하지 않습니다. 아래에 답변을 직접 입력하면 동일하게 채점됩니다.', 'warn');
      }
      showChromeHint();
      return;
    }
    if (S.recog) return;
    const token = S.recToken;
    try {
      const r = new SR();
      r.lang = 'en-US';
      r.continuous = true;        /* Android Chrome은 무시하고 끊기므로 onend에서 재시작 */
      r.interimResults = true;
      r.maxAlternatives = 10;     /* 발음이 뭉개질 때 문항 어휘·문법에 맞는 대안을 고르기 위해 */
      S.recogSessionGotResult = false;

      r.onstart = () => {
        S.recogRestarts = 0;
        S.recogActive = true;
        S.recogErr = '';
        S.recogSessionGotResult = false;
        if (S.recWanted) setMicNote('🎤 듣는 중입니다. 영어로 말하면 답변이 자동으로 채워집니다.', 'on');
      };
      r.onresult = (ev) => {
        if (token !== S.recToken) return;   /* 문항이 바뀐 뒤 도착한 이전 세션 결과는 버린다 */
        S.recogRestarts = 0;
        S.recogBackoff = 0;
        S.recogSessionGotResult = true;
        const now = Date.now();
        const q = S.questions[S.idx];
        let finalTxt = '', interimTxt = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (res.isFinal) {
            const pick = pickBestAlternative(res, q);
            if (!pick.text) continue;
            finalTxt = finalTxt ? finalTxt + ' ' + pick.text : pick.text;
            S.sttUsed = true;
            /* 인식 명료도(0~1) — 문항별 평균을 결과 화면에 보여 준다 */
            if (pick.confidence > 0) S.sttConf.push(pick.confidence);
            /* 불안정한 구간은 따로 모아 확인·수정할 수 있게 한다 */
            if (pick.confidence > 0 && pick.confidence < 0.65 && pick.text.length >= 3 &&
                !S.sttLowSegs.some(s => s.text === pick.text)) {
              S.sttLowSegs.push({ text: pick.text, conf: pick.confidence });
              if (S.sttLowSegs.length > 8) S.sttLowSegs.shift();
              paintSttReview();
            }
          } else {
            const it = res[0] ? res[0].transcript : '';
            if (it) interimTxt = interimTxt ? interimTxt + ' ' + it : it;
          }
        }
        noteResultGap();
        if (finalTxt || interimTxt) {
          S.lastResultAt = now;
          if (S.noSpeechWarned) {
            S.noSpeechWarned = false;
            setMicNote('🎤 듣는 중입니다. 영어로 말하면 답변이 자동으로 채워집니다.', 'on');
          }
        }
        if (finalTxt) {
          const gap = S.lastFinalAt ? now - S.lastFinalAt : null;
          const out = appendStt(S.recogText, finalTxt, { gapMs: gap, prevAuto: S.sttAutoPeriod });
          S.recogText = out.text;
          S.sttAutoPeriod = out.auto;
          S.lastFinalAt = now;
        }
        S.lastInterim = normalizeStt(interimTxt);
        paintInterim(S.lastInterim);
        syncAnswerBox();
      };
      r.onerror = (e) => {
        const err = e.error || '';
        if (err === 'no-speech' || err === 'aborted') return;  /* onend에서 자동 재시작 */
        if (err === 'audio-capture') {
          /* 녹음이 마이크를 잡고 있어 인식이 막힌 경우 → 녹음을 끄고 인식 지속 */
          if (S.rec && S.rec.state === 'recording') {
            try { S.rec.stop(); } catch (e2) {}
            S.rec = null;
            if (S.recStream) { S.recStream.getTracks().forEach(t => t.stop()); S.recStream = null; }
            S.optRecFile = false;
            const cb = $('#optRecFile');
            if (cb) cb.checked = false;
            setMicNote('이 기기에서는 녹음과 음성인식을 함께 쓸 수 없습니다. 녹음을 끄고 음성인식만 계속합니다.', 'warn');
          } else {
            S.recWanted = false;
            setMicNote('마이크를 다른 앱이 사용 중입니다. 통화·녹음 앱을 닫고 다시 시작해 주세요.', 'warn');
          }
          return;
        }
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          S.recWanted = false;
          S.recogErr = err;
          setMicNote('마이크/음성인식 권한이 없습니다. 주소창 자물쇠 → 마이크 허용 후 다시 시도하거나 텍스트로 입력하세요.', 'warn');
          return;
        }
        if (err === 'network') {
          setMicNote('음성인식 서버에 연결하지 못했습니다. 잠시 후 다시 시도하거나 텍스트로 입력하세요.', 'warn');
          return;
        }
        setMicNote('음성인식 오류(' + err + '). 텍스트로 입력해도 채점됩니다.', 'warn');
      };
      r.onend = () => {
        if (S.recog === r) S.recog = null;
        S.recogActive = false;
        /* 세션이 끊기기 직전까지 듣던 interim을 버리지 않고 병합한다 */
        if (token === S.recToken) flushInterim();
        if (S.recWanted && token === S.recToken) {
          S.recogRestarts = (S.recogRestarts || 0) + 1;
          if (S.recogRestarts > 120) {
            S.recWanted = false;
            setMicNote('음성인식이 계속 끊겨 중단했습니다. 답변을 입력하거나 버튼을 다시 눌러 주세요.', 'warn');
            return;
          }
          let delay;
          if (S.recogSessionGotResult) {
            /* 말이 인식된 정상 세션 — 즉시 재연결해 다음 단어가 잘리지 않게 */
            delay = 60;
          } else {
            /* 실제 무음·오류 재시도만 점진 backoff */
            S.recogBackoff = Math.min(10, (S.recogBackoff || 0) + 1);
            delay = Math.min(1500, 150 + S.recogBackoff * 150);
          }
          S.recogSessionGotResult = false;
          if (S.recogTimer) clearTimeout(S.recogTimer);
          S.recogTimer = setTimeout(() => { if (S.recWanted) startRecog(); }, delay);
        }
      };
      S.recog = r;
      r.start();
    } catch (e) {
      S.recog = null;
      setMicNote('음성인식을 시작하지 못했습니다. 아래에 답변을 입력해 주세요.', 'warn');
    }
  }

  function stopRecog() {
    S.recWanted = false;
    if (S.recogTimer) { clearTimeout(S.recogTimer); S.recogTimer = null; }
    if (S.recog) {
      try { S.recog.abort(); } catch (e) {}
      S.recog = null;
    }
  }

  /* 인앱 브라우저(카톡·네이버 등)는 마이크/음성인식이 막혀 있어 크롬으로 안내 */
  function showChromeHint() {
    const el = $('#openChrome');
    if (!el) return;
    if (IS_ANDROID && inAppBrowser()) {
      el.hidden = false;
      el.href = 'intent://mkkplus1-star.github.io/opic-practice/#Intent;scheme=https;package=com.android.chrome;end';
    } else {
      el.hidden = true;
    }
  }

  function updateWordCount() {
    const t = $('#answerBox').value || '';
    const n = countWords(t);
    const sents = splitSents(t).length;
    $('#wordCount').textContent = n + ' 단어 · ' + sents + ' 문장';
    if (isWarmup(S.questions[S.idx])) {
      $('#speakHint').textContent = '워밍업 · 30~45초 · 3~4문장이면 충분';
      return;
    }
    const g = GRADE_MAP[S.target];
    const target = `목표 ${g.words}단어 · ${g.sentences || 4}문장`;
    $('#speakHint').textContent = target;
  }

  /* ==========================================================
     채점 엔진
     ========================================================== */
  function countWords(t) {
    const m = (t || '').toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g);
    return m ? m.length : 0;
  }
  function wordsIn(s) {
    const m = String(s == null ? '' : s).match(/[A-Za-z']+/g);
    return m ? m.length : 0;
  }

  /* 문장을 새로 시작하는 신호 — STT는 마침표 없이 한 덩어리로 주기 때문에
     긴 덩어리를 이 표현들 앞에서 한 번 더 끊어 실제 말한 문장 수에 가깝게 만든다. */
  const SENT_SPLIT = /\s+(?=(?:and then|and after that|after that|so|but|because|actually|for example|for instance|also|however|first of all|second|next|when i|these days|in the past|at first|overall|to be honest|honestly|eventually|finally)\b)/gi;

  function splitLongSegment(seg) {
    const w = wordsIn(seg);
    if (w <= 24) return [seg];
    const pieces = String(seg).split(SENT_SPLIT);
    if (pieces.length < 2) return [seg];
    const out = [];
    pieces.forEach(p => {
      const pw = wordsIn(p);
      if (!out.length) { out.push(p.trim()); return; }
      const last = wordsIn(out[out.length - 1]);
      /* 너무 짧은 조각은 앞 문장에 붙인다 (문장 중간에서 끊긴 경우) */
      if (pw < 5 || last < 6) out[out.length - 1] += ' ' + p.trim();
      else out.push(p.trim());
    });
    return out;
  }

  function splitSents(t) {
    const text = String(t == null ? '' : t).trim();
    if (!text) return [];
    const base = text.split(/[.!?]+\s*|\n+/).map(x => x.trim()).filter(Boolean);
    const out = [];
    base.forEach(seg => splitLongSegment(seg).forEach(x => out.push(x)));
    return out.filter(x => wordsIn(x) >= 3);
  }

  /* STT 확정 구간에 문장 부호가 없으면 마침표를 붙여 준다.
     (안드로이드 크롬은 마침표 없이 문장을 통째로 돌려주는 경우가 많다) */
  function punctuateStt(txt) {
    const t = String(txt == null ? '' : txt).trim();
    if (!t) return '';
    if (/[.!?…]$/.test(t)) return t;
    /* 접속사·전치사·관사·조동사·소유격으로 끝나면 문장이 아직 이어진다 —
       "When I went to the." / "park with my friends." 처럼 토막내지 않는다 */
    if (STT_OPEN_TAIL.test(t)) return t;
    return wordsIn(t) >= 5 ? t + '.' : t;
  }
  function occurrences(low, markers) {
    let c = 0;
    markers.forEach(m => {
      let i = low.indexOf(m);
      while (i !== -1) { c++; i = low.indexOf(m, i + m.length); }
    });
    return c;
  }
  function uniqHits(low, markers) {
    let c = 0;
    markers.forEach(m => { if (low.indexOf(m) !== -1) c++; });
    return c;
  }

  /* 절대 기준: 목표 등급과 무관하게 같은 답변은 같은 점수가 나온다 */
  const REF_WORDS = 70;
  const REF_SENTS = 7;
  const REF_WPM = 85;

  function analyze(q, ans) {
    const text = (ans.text || '').trim();
    const g = GRADE_MAP[S.target];
    const n = countWords(text);
    /* 음성인식 명료도(confidence 평균) — 음성으로 답한 문항만 값이 있다 */
    const clarity = (ans.stt && typeof ans.stt.clarity === 'number') ? ans.stt.clarity : null;
    const low = ' ' + text.toLowerCase() + ' ';
    const st = splitSents(text);
    const dur = ans.dur || 0;

    if (n < 3) {
      return {
        empty: true, words: n, sentences: st.length, dur: dur, wpm: 0,
        fn: 0, ctx: 0, acc: 0, fl: 0, total: 0, clarity: clarity, grammar: null,
        notes: ['답변이 거의 없습니다. 최소 3~4문장으로 말해야 채점이 가능합니다.']
      };
    }

    /* ---- 1) 과제 수행 ---- */
    let fnScore = Math.min(1.2, n / REF_WORDS) * 50;
    let reqRatio = 0;
    if (q.fn === '묘사') {
      const c = occurrences(low, ['there is', 'there are', 'it is', 'they are', ' has ', ' have ', 'looks', 'located', 'consists', 'is a', 'is an']);
      reqRatio = Math.min(1, c / 3);
    } else if (q.fn === '과거경험') {
      const pr = occurrences(low, PAST_MARKERS) / Math.max(8, n);
      reqRatio = Math.min(1, pr / 0.09);
    } else if (q.fn === '습관/루틴') {
      reqRatio = Math.min(1, uniqHits(low, ['usually', 'every', 'often', 'sometimes', 'on weekends', 'once a', 'twice a', 'always', 'tend to', 'normally']) / 2);
    } else if (q.fn === '비교') {
      reqRatio = Math.min(1, uniqHits(low, COMPARE_MARKERS) / 3);
    } else if (q.fn === '롤플레이') {
      const sub = q.sub || RP_SUB[q.id];
      const qMarks = (text.match(/\?/g) || []).length;
      if (sub === 'ask') {
        reqRatio = Math.min(1, Math.min(qMarks, q.asks || 3) / (q.asks || 3));
      } else if (sub === 'solve') {
        reqRatio = Math.min(1, (uniqHits(low, REQUEST_MARKERS) + uniqHits(low, ['problem', 'sorry', 'issue', 'reservation', 'order', 'could you', 'would you'])) / 3);
      } else if (sub === 'exp') {
        /* 13번: 배경 → 문제 → 해결 3요소를 모두 담아야 과제 수행이 찬다 */
        const past = occurrences(low, PAST_MARKERS) / Math.max(8, n);
        const problem = uniqHits(low, ['problem', 'went wrong', 'broke', 'broken', 'lost', 'missed', 'canceled', 'cancelled', 'late', 'wrong', 'issue', 'mistake', 'damaged', 'stuck', 'could not']);
        const resolved = uniqHits(low, ['so i', 'decided', 'managed', 'ended up', 'fixed', 'solved', 'called', 'asked', 'instead', 'eventually', 'finally', 'later', 'fortunately', 'resolved', 'handled', 'turned out']);
        reqRatio = Math.min(1, Math.min(1, past / 0.08) * 0.4 + Math.min(1, problem / 2) * 0.3 + Math.min(1, resolved / 2) * 0.3);
      } else {
        reqRatio = Math.min(1, uniqHits(low, ALTERNATIVE_MARKERS) / 2);
      }
    } else if (q.fn === '이슈') {
      reqRatio = Math.min(1, (uniqHits(low, OPINION_MARKERS) + uniqHits(low, REASON_MARKERS)) / 2);
    } else {
      reqRatio = Math.min(1, uniqHits(low, ['because', 'like', 'enjoy', 'prefer', 'favorite']) / 2);
    }
    fnScore += reqRatio * 30;
    fnScore += Math.min(1, st.length / REF_SENTS) * 20;
    fnScore = clamp(fnScore, 0, 100);

    /* ---- 2) 문맥·내용 ---- */
    let ctx = 0;
    const vocHits = [];
    (q.voc || []).forEach(v => {
      const key = v.toLowerCase().split(' ')[0].replace(/[^a-z']/g, '');
      if (key.length > 2 && low.indexOf(key) !== -1) vocHits.push(v);
    });
    ctx += Math.min(1, vocHits.length / 4) * 30;
    const STOP_Q = ['about', 'there', 'their', 'which', 'would', 'could', 'should', 'these', 'those', 'where', 'what', 'when', 'have', 'this', 'that', 'with', 'from', 'your', 'tell', 'describe', 'please', 'compare', 'some', 'most', 'they', 'them', 'than', 'then', 'also', 'just', 'like', 'make', 'thing', 'things'];
    const qWords = (q.q.toLowerCase().match(/[a-z]{5,}/g) || []).filter(w => STOP_Q.indexOf(w) === -1);
    const qHits = qWords.filter(w => low.indexOf(w.slice(0, 5)) !== -1).length;
    ctx += Math.min(1, qHits / 3) * 10;
    ctx += Math.min(1, uniqHits(low, REASON_MARKERS) / 2) * 20;
    ctx += Math.min(1, uniqHits(low, EXAMPLE_MARKERS) / 2) * 20;
    const specifics = (text.match(/\b\d+\b|(?:last|this|next)\s+(?:week|month|year|summer|winter|spring|autumn|weekend)|o'?clock|minutes?|hours?|years?|twice|once/gi) || []).length;
    ctx += Math.min(1, specifics / 2) * 20;
    ctx = clamp(ctx, 0, 100);

    /* ---- 3) 정확성·시제 ---- */
    const pastRatio = occurrences(low, PAST_MARKERS) / Math.max(6, n);
    const isPastStory = q.fn === '과거경험' || (q.fn === '롤플레이' && (q.sub || RP_SUB[q.id]) === 'exp');
    let acc = 50;
    if (isPastStory) {
      acc += (Math.min(1, pastRatio / 0.10) - 0.45) * 60;
    } else {
      acc += pastRatio > 0.16 ? -16 : 6;
    }
    const starts = {};
    st.forEach(s => { const w = s.split(/\s+/)[0].toLowerCase().replace(/[^a-z']/g, ''); if (w) starts[w] = 1; });
    acc += Math.min(1, (Object.keys(starts).length / Math.max(3, st.length)) * 1.4) * 20;
    const avgLen = n / Math.max(1, st.length);
    acc += (avgLen >= 7 && avgLen <= 24) ? 15 : (avgLen < 5 ? -8 : 6);
    const filler = occurrences(low, ['very', 'really', 'a lot of', 'good', 'nice']);
    acc -= Math.min(14, Math.max(0, filler - 3) * 4);
    const frags = (text.split(/[.!?]+/).map(s => s.trim()).filter(s => s && s.split(/\s+/).length < 4)).length;
    acc -= frags * 2;
    /* 기초 문장 완성도: 동사가 있는 문장 비율 (IL·NH 진단용) */
    const VERB_HINTS = [' am ', ' is ', ' are ', ' was ', ' were ', ' have ', ' has ', ' had ', ' like ', ' live ', ' go ', ' goes ', ' went ', ' do ', ' does ', ' did ', ' make ', ' made ', ' get ', ' got ', ' play ', ' watch ', ' eat ', ' work ', ' study ', ' take ', ' see ', ' feel ', ' think ', ' want ', ' need ', ' use ', ' buy ', ' come ', ' came ', ' walk ', ' run ', ' swim ', ' cook ', ' read ', ' meet ', ' start ', ' stop ', ' keep ', ' help ', ' give ', ' put ', ' say ', ' said '];
    const verbSents = st.filter(s => occurrences(' ' + s.toLowerCase() + ' ', VERB_HINTS) > 0).length;
    const verbRatio = st.length ? verbSents / st.length : 0;
    acc += (verbRatio - 0.7) * 12;
    acc = clamp(acc, 0, 100);

    /* ---- 4) 유창성·발화량 ---- */
    let fl = Math.min(1, n / REF_WORDS) * 55;
    fl += Math.min(1, uniqHits(low, CONNECTORS) / 4) * 20;
    let wpm = 0;
    if (dur >= 10) {
      wpm = Math.round(n / (dur / 60));
      fl += (wpm >= REF_WPM * 0.72 && wpm <= 195) ? 15 : 6;
    } else {
      fl += 8;
    }
    fl += st.length >= 4 ? 10 : 4;
    /* 긴 침묵(5초 이상) — 1회는 자연스러운 생각 시간으로 보고 소폭만, 2회부터 회당 -4 */
    const pauses = (ans.pauses && ans.pauses.count) ? ans.pauses : null;
    if (pauses) fl -= Math.min(12, pauses.count === 1 ? 2 : 2 + 4 * (pauses.count - 1));
    fl = clamp(fl, 0, 100);

    /* ---- 3-b) 문법 점검(시제·관사·단수/복수) — 정확성에만 소폭 반영 ---- */
    const gram = (typeof OPIC_GRAMMAR !== 'undefined' && OPIC_GRAMMAR) ? OPIC_GRAMMAR.check(text, q) : null;
    if (gram && gram.penalty) acc = clamp(acc - gram.penalty, 0, 100);

    const total = Math.round(fnScore * 0.30 + ctx * 0.25 + acc * 0.20 + fl * 0.25);

    /* ---- 진단 문구 ---- */
    const notes = [];
    if (n < g.words) notes.push(`발화량 ${n}단어 — 목표 ${S.target} 기준 ${g.words}단어보다 ${g.words - n}단어 부족`);
    else notes.push(`발화량 ${n}단어 — 목표 ${g.words}단어를 채웠습니다`);
    const targetSent = g.sentences || (g.words >= 100 ? 9 : g.words >= 75 ? 7 : g.words >= 55 ? 5 : g.words >= 40 ? 4 : 3);
    if (st.length < targetSent) notes.push(`문장 ${st.length}개 — 목표 ${S.target} 기준 ${targetSent}문장 이상으로 늘려 보세요`);
    if (verbRatio < 0.7) notes.push('동사가 없는 문장이 있습니다 — 주어 + 동사 형태의 완전한 문장으로 말하세요');
    if ((S.target === 'NH' || S.target === 'IL')) {
      const attach = uniqHits(low, [' and ', ' because ', ' so ', ' but ']);
      if (attach < 2) notes.push('문장을 and / because / so 로 이어 붙이세요 — NH·IL은 문장 3개를 연결하는 것이 핵심입니다');
    }
    if (q.fn === '과거경험' && pastRatio < 0.07) notes.push('과거 시제 비율이 낮습니다 — was/went/had/did 등으로 경험 전체를 과거로 유지하세요');
    if (q.fn === '롤플레이' && (q.sub || RP_SUB[q.id]) === 'exp') {
      if (pastRatio < 0.07) notes.push('13번은 과거 경험 문항입니다 — was/went/had 등 과거 시제로 경험 전체를 유지하세요');
      if (uniqHits(low, ['problem', 'went wrong', 'broke', 'broken', 'lost', 'missed', 'canceled', 'cancelled', 'wrong', 'issue', 'stuck', 'could not']) === 0) {
        notes.push('무엇이 잘못됐는지(문제)를 한 문장으로 분명히 말하세요');
      }
      if (uniqHits(low, ['so i', 'decided', 'managed', 'ended up', 'fixed', 'solved', 'called', 'asked', 'instead', 'eventually', 'finally', 'resolved', 'handled']) === 0) {
        notes.push('어떻게 해결했는지(행동 → 결과)를 꼭 넣으세요 — 13번의 마지막 요소입니다');
      }
    }
    if (uniqHits(low, REASON_MARKERS) === 0) notes.push('이유 표현이 없습니다 — because / since 로 근거를 붙이세요');
    if (uniqHits(low, EXAMPLE_MARKERS) === 0) notes.push('예시가 없습니다 — for example / for instance / such as 로 구체화하세요');
    if (uniqHits(low, CONNECTORS) < 2) notes.push('연결어가 부족합니다 — actually, honestly, overall 같은 담화 표지를 넣어 보세요');
    if (q.fn === '롤플레이' && (q.sub || RP_SUB[q.id]) === 'ask' && (text.match(/\?/g) || []).length < (q.asks || 3)) {
      notes.push(`질문이 ${(text.match(/\?/g) || []).length}개입니다 — 최소 ${q.asks || 3}개의 의문문이 필요합니다`);
    }
    if (vocHits.length) notes.push('주제 어휘 사용: ' + vocHits.slice(0, 4).join(', '));
    if (pauses) {
      notes.push(`녹음 중 긴 침묵 ${pauses.count}회(총 ${pauses.totalSec}초) 감지 — Well, you know 같은 필러로 이어 말하기 연습`);
    }
    if (clarity != null) {
      if (clarity < 70) notes.push(`음성인식 명료도 ${clarity}% — 마이크에 조금 더 천천히·또박또박 말하면 인식이 더 정확해집니다`);
      else if (clarity < 85) notes.push(`음성인식 명료도 ${clarity}% — 대체로 잘 인식되었습니다. 긴 문장은 짧게 끊어 말하면 더 정확합니다`);
      else notes.push(`음성인식 명료도 ${clarity}% — 발음이 또렷하게 인식되었습니다`);
    }
    if (gram && gram.counts.total) gram.notes.forEach(x => notes.push(x));

    return {
      empty: false, words: n, sentences: st.length, dur: dur, wpm: wpm,
      fn: Math.round(fnScore), ctx: Math.round(ctx), acc: Math.round(acc), fl: Math.round(fl),
      total: total, notes: notes, vocHits: vocHits, pauses: pauses, clarity: clarity,
      grammar: gram
    };
  }

  /* ---------------- 등급 구간 ---------------- */
  const LEVELS = [
    { id: 'NH', min: 0 }, { id: 'IL', min: 26 }, { id: 'IM1', min: 52 },
    { id: 'IM2', min: 66 }, { id: 'IM3', min: 80 }, { id: 'IH', min: 88 }, { id: 'AL', min: 95 }
  ];
  function gradeAt(score) {
    let id = LEVELS[0].id;
    for (let k = 0; k < LEVELS.length; k++) if (score >= LEVELS[k].min) id = LEVELS[k].id;
    return id;
  }
  /* cap을 주면 상한에 걸린 점수를 그 상한 등급으로 그대로 표시한다.
     (예: 상한 IH=88 → "IM3~IH"가 아니라 "IH") */
  function bandOf(score, cap) {
    if (cap != null && cap < 100 && score >= cap) return gradeAt(cap);
    let i = 0;
    for (let k = 0; k < LEVELS.length; k++) if (score >= LEVELS[k].min) i = k;
    const cur = LEVELS[i].id;
    if (i < LEVELS.length - 1 && score >= LEVELS[i + 1].min - 4) return cur + '~' + LEVELS[i + 1].id;
    if (i > 0 && score <= LEVELS[i].min + 3) return LEVELS[i - 1].id + '~' + cur;
    return cur;
  }

  /* ---------------- 스킵(미응답) 처리 — 실제 OPIc 채점 관행 ----------------
     실제 OPIc은 문항별 점수를 더하는 시험이 아니라 녹음된 전체 답변을 ACTFL 기준으로
     총체적으로(Holistic) 평가한다. 스킵 “개수”가 등급을 정하는 공식은 없다
     (강지완오픽TV 스킵전략 2.0 — IH 후기 343건 분석에서 2·3·4·6문항을 비우고 IH를 받은
     사례가 확인된다. 반대로 한 문항도 안 비우고 IM2를 받은 사례도 있다).
     그래서 이 앱은 개수만 보지 않고 다음 네 가지를 함께 본다.

       ① 개수 — 1~2문항은 총체 평가에서 거의 영향이 없고, 3문항부터 발화 표본이 줄어
          점진적으로 불리해진다.
       ② 대체 불가 문항 — 롤플레이 11(질문하기)·12(문제해결)는 시험 전체에 한 번씩만
          나온다. 비우면 그 능력을 보여 줄 기회 자체가 사라진다. 13번은 경험 문제라
          다른 과거 경험 문항이 대신할 수 있다.
       ③ 어드밴스 14·15(난이도 5~6) — AL을 가르는 변별 문항. IH 목표라면 비워도 손해가
          아니고(상한 IH), AL 목표라면 두 문항을 비우는 순간 AL 근거가 남지 않는다.
       ④ 같은 유형 반복 회피 — 가장 위험한 스킵. 한 유형이 두 문항 이상 나왔는데 전부
          비우면 “어려워서”가 아니라 “이 능력은 없다”로 읽힌다. */

  /* 문항이 요구하는 능력 유형 — “같은 유형만 반복해서 피했는지” 판정용 */
  function abilityType(q) {
    if (q.cat === 'roleplay') {
      const sub = q.sub || RP_SUB[q.id];
      return sub === 'ask' ? 'ask' : (sub === 'solve' || sub === 'alt') ? 'solve' : 'exp';
    }
    if (q.fn === '과거경험') return 'exp';
    if (q.fn === '비교') return 'compare';
    if (q.fn === '이슈') return 'issue';
    if (q.fn === '습관/루틴') return 'habit';
    if (q.fn === '선호') return 'pref';
    return 'desc';
  }
  const TYPE_KO = { desc: '묘사', habit: '습관·루틴', exp: '과거 경험', compare: '비교',
    issue: '의견·이슈', pref: '선호', ask: '질문하기', solve: '문제해결' };

  function skipRule(graded) {
    const band = bandOfDifficulty(S.difficulty);
    const meta = S.comboMeta || [];
    const noOf = r => { const m = meta[r.i]; return m ? m.no : 0; };
    const subOf = r => r.q.sub || RP_SUB[r.q.id];

    const skips = graded.filter(r => r.an.empty);
    /* ③ 난이도 5~6의 14~15(어드밴스)는 개수 계산에서 빼고 따로 다룬다 */
    const advSkip = skips.filter(r => band === 'adv' && noOf(r) === 5);
    const rest = skips.filter(r => advSkip.indexOf(r) === -1);
    /* ② 롤플레이 세트(11~13) 안의 스킵만 대체 불가 문항으로 센다.
       (난이도 3~4의 15번은 롤플레이 콤보가 아니라 일반 콤보의 질문하기 문항) */
    const rpAsk = rest.filter(r => noOf(r) === 4 && subOf(r) === 'ask');
    const rpSolve = rest.filter(r => noOf(r) === 4 && (subOf(r) === 'solve' || subOf(r) === 'alt'));
    const rpExp = rest.filter(r => noOf(r) === 4 && ['ask', 'solve', 'alt'].indexOf(subOf(r)) === -1);
    const core = rest.filter(r => noOf(r) !== 4);
    /* 13번은 과거 경험 문제라 일반 스킵과 같은 무게로 센다 */
    const n = core.length + rpExp.length;

    let penalty = 0, ceiling = 100;
    /* ① 개수 — 1~2문항은 감점 없음, 3문항부터 점진 감점 */
    if (n === 2) penalty += 2;
    else if (n === 3) { penalty += 4; ceiling = Math.min(ceiling, 94); }
    else if (n === 4) { penalty += 8; ceiling = Math.min(ceiling, 94); }
    else if (n === 5) { penalty += 13; ceiling = Math.min(ceiling, 88); }
    else if (n > 5) {
      penalty += 13 + 6 * (n - 5);
      ceiling = Math.min(ceiling, n >= 8 ? 80 : 88);
    }
    /* ② 대체 불가 롤플레이 11·12 — AL 근거가 사라지므로 IH 상한 */
    if (rpAsk.length) { penalty += 5; ceiling = Math.min(ceiling, 88); }
    if (rpSolve.length) { penalty += 7; ceiling = Math.min(ceiling, 88); }
    if (rpAsk.length && rpSolve.length) { penalty += 3; ceiling = Math.min(ceiling, 80); }
    if (rpExp.length) penalty += 2;
    /* ③ 어드밴스 14·15 — IH 목표에는 감점 없음. 두 문항을 다 비웠을 때만 IH 상한,
       한 문항을 남기면 AL까지 이론상 열어 둔다. */
    if (advSkip.length >= 2) ceiling = Math.min(ceiling, 88);
    else if (advSkip.length === 1) ceiling = Math.min(ceiling, 94);

    /* ④ 같은 유형 반복 회피 */
    const seen = {}, missed = {};
    graded.forEach(r => {
      const t = abilityType(r.q);
      seen[t] = (seen[t] || 0) + 1;
      if (r.an.empty) missed[t] = (missed[t] || 0) + 1;
    });
    const avoided = Object.keys(seen).filter(t => seen[t] >= 2 && missed[t] === seen[t]);
    let avoidPenalty = 0;
    avoided.forEach(t => {
      const isAdvType = (t === 'compare' || t === 'issue');
      avoidPenalty += isAdvType ? 3 : 5;
      ceiling = Math.min(ceiling, isAdvType ? 94 : 88);
    });
    if (avoided.length >= 2) { avoidPenalty += 3; ceiling = Math.min(ceiling, 80); }
    penalty += avoidPenalty;

    /* 한 콤보를 통째로 비운 경우 — 감점은 위 유형 회피가 이미 잡으므로 문구용으로만 남긴다 */
    const byCombo = {};
    graded.forEach(r => {
      const cm = meta[r.i];
      if (!cm || !cm.no) return;
      if (!byCombo[cm.no]) byCombo[cm.no] = { size: cm.size, empty: 0, label: cm.label };
      if (r.an.empty) byCombo[cm.no].empty++;
    });
    const comboMiss = Object.keys(byCombo)
      .filter(k => byCombo[k].size >= 2 && byCombo[k].empty === byCombo[k].size)
      /* 14~15번을 전략적으로 비운 것은 “콤보 누락”으로 보지 않는다 */
      .filter(k => !(band === 'adv' && k === '5'))
      .map(k => byCombo[k].label);

    return {
      skips: skips.length, count: n, penalty: penalty, ceiling: ceiling,
      rpSkip: rpAsk.length + rpSolve.length + rpExp.length,
      rpAsk: rpAsk.length, rpSolve: rpSolve.length, rpExp: rpExp.length,
      advSkip: advSkip.length, avoided: avoided, typeKo: avoided.map(t => TYPE_KO[t]),
      comboMiss: comboMiss
    };
  }

  /* ---------------- 결과 계산 ---------------- */
  function computeResult() {
    const rows = S.questions.map((q, i) => {
      const a = S.answers[i] || { text: '', dur: 0 };
      const an = analyze(q, a);
      return { q: q, a: a, an: an, i: i };
    });
    /* 1번 자기소개(워밍업)는 채점 제외 — 실제 OPIc과 동일하게 2번부터만 합산 */
    const graded = rows.filter(r => !isWarmup(r.q));
    const valid = graded.filter(r => !r.an.empty);
    /* 실제 OPIc과 같이 “답한 문항의 수준”을 중심으로 본다. 미응답 문항을 0점으로
       분모에 넣어 평균을 깎지 않고, 발화량 부족은 아래 skipRule로 상한·감점 처리한다. */
    const isExam = S.mode === 'exam';
    const pool = valid;
    const denom = valid.length;
    const avg = (key) => denom ? Math.round(pool.reduce((s, r) => s + r.an[key], 0) / denom) : 0;
    const auto = {
      fn: avg('fn'), ctx: avg('ctx'), acc: avg('acc'), fl: avg('fl')
    };
    const autoTotal = Math.round(auto.fn * 0.30 + auto.ctx * 0.25 + auto.acc * 0.20 + auto.fl * 0.25);

    /* 실전 모의고사만 스킵 규칙을 적용한다. 집중 연습은 답한 문항만 평균낸다. */
    const rule = isExam ? skipRule(graded) : null;
    const finalTotal = rule ? clamp(autoTotal - rule.penalty, 0, rule.ceiling) : autoTotal;

    return {
      rows: rows, graded: graded, auto: auto, autoTotal: autoTotal, rule: rule,
      finalTotal: finalTotal, band: bandOf(finalTotal, rule ? rule.ceiling : null), answered: valid.length,
      unanswered: graded.length - valid.length, denom: denom, mode: S.mode,
      gradedTotal: graded.length, warmupRows: rows.length - graded.length
    };
  }

  /* ==========================================================
     결과 화면
     ========================================================== */
  function renderResult(keepScroll) {
    const R = computeResult();
    S.result = R;
    const g = GRADE_MAP[S.target];
    const th = THRESH[S.target];

    $('#resultEyebrow').textContent = S.mode === 'exam'
      ? `실전 모의고사 · 난이도 ${S.difficulty} · ${R.answered}/${R.gradedTotal}문항 답변${R.unanswered ? ` · 스킵 ${R.unanswered}문항` : ''}${R.warmupRows ? ' (1번 자기소개 워밍업 제외)' : ''}`
      : `집중 연습 · 답변한 ${R.answered}문항 기준`;
    $('#resultTitle').textContent = '예상 등급 구간';
    $('#bandText').textContent = R.band;
    const capNote = (R.rule && R.rule.ceiling < 100) ? ` · 등급 상한 ${gradeAt(R.rule.ceiling)}` : '';
    $('#bandSub').textContent = `목표 ${S.target} · ${R.finalTotal}점 · 4대 영역 가중 합산${R.warmupRows ? ' · 1번 워밍업 제외' : ''}${capNote}`;
    const basis = $('#scoreBasis');
    if (basis) {
      basis.textContent = S.mode === 'exam'
        ? (R.answered === 0
          ? '채점 기준: 답변한 문항이 없어 점수를 계산하지 않았습니다. 발화가 있어야 등급을 낼 수 있습니다.'
          : `채점 기준: 실제 OPIc처럼 답변한 ${R.answered}문항 전체를 총체적으로 평가합니다. 스킵은 개수가 아니라 무엇을 비웠는지로 봅니다 — 2~13번 1~2문항은 거의 영향이 없고, 롤플레이 11·12와 같은 유형 반복 회피가 등급을 가릅니다. 어드밴스 14·15번은 AL 변별 문항입니다. 1번 자기소개는 워밍업으로 제외합니다.`)
        : `채점 기준: 집중 연습 — 답변한 ${R.answered}문항 기준 평균(미응답 문항 제외)`;
    }
    $('#targetText').textContent = g.label;
    const reached = R.band === S.target || R.band.split('~').indexOf(S.target) !== -1;
    const targetScore = Math.round(th.fn * 0.30 + th.ctx * 0.25 + th.acc * 0.20 + th.fl * 0.25);
    $('#targetGap').textContent = reached
      ? '목표 구간에 도달했습니다'
      : (R.rule && R.rule.advSkip && S.target === 'AL'
        ? 'AL은 14·15번 답변이 필요합니다'
        : (R.finalTotal >= targetScore * 0.9 ? '거의 도달했습니다' : '핵심 영역 보완이 필요합니다'));

    /* 4대 영역 */
    $('#domainList').innerHTML = DOMAINS.map(d => {
      const v = R.auto[d.key];
      const need = th[d.key];
      const cls = v < need - 12 ? 'is-low' : (v < need ? 'is-mid' : '');
      const note = v >= need
        ? `목표 ${S.target} 기준(${need}점)을 넘었습니다.`
        : `목표 ${S.target} 기준 ${need}점보다 ${need - v}점 부족합니다.`;
      return `<div class="domain">
        <div class="domain-name">${d.name}<small>${d.en}</small></div>
        <div class="bar"><i class="${cls}" style="width:${clamp(v, 2, 100)}%"></i></div>
        <div class="domain-score">${v}<small>/100</small></div>
        <div class="domain-note">${note}</div>
      </div>`;
    }).join('');

    /* 부족 항목 */
    const gaps = [];
    DOMAINS.forEach(d => {
      const v = R.auto[d.key], need = th[d.key];
      if (v < need) {
        let msg = '';
        if (d.key === 'fn') msg = `과제 수행 ${v}점 (기준 ${need}) — 질문이 요구한 기능을 끝까지 수행하지 못했습니다.`;
        if (d.key === 'ctx') msg = `문맥·내용 ${v}점 (기준 ${need}) — 이유·예시·구체적 디테일이 부족합니다.`;
        if (d.key === 'acc') msg = `정확성·시제 ${v}점 (기준 ${need}) — 시제 유지와 문장 구조를 점검하세요.`;
        if (d.key === 'fl') msg = `유창성·발화량 ${v}점 (기준 ${need}) — 문항당 ${g.words}단어 목표에 미달했습니다.`;
        gaps.push(`<li>${msg}</li>`);
      }
    });
    if (!gaps.length) gaps.push('<li class="ok">4개 영역 모두 목표 기준을 넘었습니다. 다음 단계는 시간 압박 속 정확성 유지입니다.</li>');
    const unanswered = R.unanswered;
    if (unanswered) {
      if (S.mode === 'exam') {
        const rule = R.rule || { penalty: 0, ceiling: 100, rpSkip: 0, comboMiss: [], avoided: [], typeKo: [] };
        const detail = [`스킵 ${unanswered}문항 — 감점 ${rule.penalty}점`];
        if (rule.ceiling < 100) detail.push(`등급 상한 ${gradeAt(rule.ceiling)}`);
        gaps.push(`<li>${detail.join(' · ')}</li>`);
        if (rule.advSkip) {
          gaps.push(`<li>어드밴스 ${rule.advSkip}문항(14~15번)을 비웠습니다. 이 두 문항은 AL을 가르는 문항이라 <b>IH 목표라면 건너뛰어도 됩니다</b> — 실제로 14·15번을 비우고 IH를 받은 사례가 많습니다. 다만 <b>목표가 AL이면 반드시 답해야</b> 합니다. 14번은 비교 기준 → 과거·현재 2쌍 → 평가, 15번은 문제 한 문장 → 사례 → 내 의견 순서면 됩니다.</li>`);
        }
        if (rule.rpAsk || rule.rpSolve) {
          const parts = [];
          if (rule.rpAsk) parts.push('11번(질문하기)');
          if (rule.rpSolve) parts.push('12번(문제해결)');
          gaps.push(`<li>${parts.join('·')} 롤플레이를 비웠습니다. 11·12번은 세트에 한 번씩만 나오는 <b>대체 불가 문항</b>이라 비우면 그 능력을 보여 줄 기회가 사라집니다. 어색해도 질문 3~4개와 대안 2개는 말하고 넘어가세요.</li>`);
        }
        if (rule.rpExp) gaps.push('<li>13번(비슷한 경험)은 다른 과거 경험 문항이 대신할 수 있어 상대적으로 손해가 작습니다.</li>');
        if (rule.avoided && rule.avoided.length) {
          gaps.push(`<li>같은 유형 반복 회피: ${rule.typeKo.join('·')} 문항을 전부 비웠습니다. 실제 채점에서 가장 불리하게 읽히는 패턴입니다 — “어려워서”가 아니라 “이 능력은 없다”로 보입니다.</li>`);
        }
        if (rule.comboMiss.length) gaps.push(`<li>콤보 전체 누락: ${rule.comboMiss.join(', ')} — 한 세트를 통째로 비우면 그 주제의 발화 표본이 사라집니다.</li>`);
        if (!rule.advSkip && !rule.rpAsk && !rule.rpSolve && !(rule.avoided && rule.avoided.length)) {
          gaps.push('<li>2~13번에서 비운 문항은 1~2개까지는 총체 평가에서 거의 영향이 없습니다. 3문항부터 점진적으로 불리해집니다.</li>');
        }
      } else {
        gaps.push(`<li>답변하지 않은 문항이 ${unanswered}개 있습니다. 집중 연습은 답변한 ${R.answered}문항만으로 평균을 냅니다. (미응답 문항 제외)</li>`);
      }
    }
    const clarityRows = R.rows.filter(r => r.an.clarity != null);
    if (clarityRows.length) {
      const ca = Math.round(clarityRows.reduce((s, r) => s + r.an.clarity, 0) / clarityRows.length);
      if (ca < 78) {
        gaps.push(`<li>음성인식 명료도 평균 ${ca}% — 말한 문장이 인식기에 또렷하게 들어가지 않았습니다. 마이크에 조금 더 가까이, 천천히·또박또박 말하면 채점에 쓰이는 문장이 그대로 남습니다.</li>`);
      }
    }
    const pauseRows = R.rows.filter(r => r.an.pauses);
    if (pauseRows.length) {
      const pc = pauseRows.reduce((s, r) => s + r.an.pauses.count, 0);
      const ps = pauseRows.reduce((s, r) => s + r.an.pauses.totalSec, 0);
      gaps.push(`<li>녹음 중 긴 침묵 ${pc}회(총 ${ps}초) — 5초 이상 멈춘 구간입니다. 유창성 점수에 반영했습니다. 막힐 때는 “Well, let me think” 같은 필러로 시간을 벌며 이어 말해 보세요.</li>`);
    }
    $('#gapList').innerHTML = gaps.join('');

    renderGrammarPanel(R);

    /* 보완 포인트 */
    const tips = [];
    const lowest = DOMAINS.slice().sort((a, b) => R.auto[a.key] - R.auto[b.key])[0];
    if (lowest.key === 'fl') {
      tips.push(`문항당 ${g.words}단어를 목표로, 답변을 "도입 1문장 + 이유 2문장 + 예시 2문장 + 마무리 1문장"으로 나눠 말해 보세요.`);
      tips.push('답변이 짧다면 마지막에 "Overall, that is why …"로 느낌이나 정리를 한 문장 더 붙이면 자연스럽게 늘어납니다.');
    }
    if (lowest.key === 'ctx') {
      tips.push('이유는 because/since, 예시는 for example/for instance로 시작하는 문장을 각각 1개씩 넣으세요.');
      tips.push('숫자·시간·장소를 하나씩 넣으면 구체성이 크게 올라갑니다 (예: "for about three years", "ten minutes from my office").');
    }
    if (lowest.key === 'fn') {
      tips.push('질문의 동사를 먼저 확인하세요. describe → 특징, tell me about a time → 경험, compare → 차이와 선호까지 답해야 합니다.');
      tips.push('롤플레이 11·12·13번은 한 세트입니다. 11번 질문 3~4개 → 12번 사실·요청·대안 → 13번 배경·문제·해결 순서를 지키면 기능 점수가 안정됩니다.');
    }
    if (lowest.key === 'acc') {
      tips.push('과거 경험 문항은 첫 문장부터 마지막 문장까지 과거 시제로 유지하세요. 현재로 돌아가는 순간 감점됩니다.');
      tips.push('문장 시작을 It/There/I만 반복하지 말고 What I like most is …, The reason is … 같은 구조를 섞으세요.');
    }
    tips.push((S.mode === 'exam' && R.unanswered
      ? `답변 문항 평균 ${R.autoTotal}점 → 스킵 반영 ${R.finalTotal}점 · ${R.band}.`
      : `현재 ${R.finalTotal}점 · ${R.band}.`) + (R.finalTotal >= targetScore
      ? ` 목표 ${S.target} 구간에 도달했습니다 — 이제 정확성과 시간 관리를 유지하세요.`
      : ` 목표 ${S.target} 기준까지 약 ${Math.max(1, targetScore - R.finalTotal)}점 남았습니다.`));
    if (S.target === 'NH' || S.target === 'IL') {
      tips.unshift('어려운 단어를 늘리지 말고 “반응 1문장 + 답 1문장 + 내 생각 1문장” 3문장을 매 문항 30초 안에 말하세요.');
      tips.unshift('문장을 외우고 끝내지 말고, 외운 문장 뒤에 and / because / so 로 내 문장을 하나씩 붙이는 연습이 핵심입니다.');
    }
    $('#tipList').innerHTML = tips.map(t => `<li>${t}</li>`).join('');

    /* 문항별 */
    $('#qlist').innerHTML = R.rows.map((r, i) => {
      const q = r.q, an = r.an;
      const warm = isWarmup(q);
      const struct = `
        <div class="struct">
          <p><span class="lbl">Opening</span>${escapeHtml(q.open)}</p>
          <p style="margin-bottom:2px"><span class="lbl">Body</span></p>
          <ul>${q.body.map(b => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
          <p style="margin-top:8px"><span class="lbl">Closing</span>${escapeHtml(q.close)}</p>
          <div class="chips-mini">${vocTags(q).map(v => `<span>${escapeHtml(v)}</span>`).join('')}</div>
        </div>`;
      const gradeExp = `
        <div class="struct" style="background:rgba(245,196,81,.06);border-color:rgba(245,196,81,.25)">
          <p><span class="lbl">IL 수준</span>${escapeHtml(q.il || IL_LIB[q.cat + '|' + q.fn] || CAT_IL[q.cat] || (FUNCTION_LIB[q.fn] && FUNCTION_LIB[q.fn].IL[0]) || '')}</p>
          <p><span class="lbl">IM 수준</span>${escapeHtml(q.im)}</p>
          <p><span class="lbl">${S.target === 'IH' || S.target === 'AL' ? 'IH·AL 수준' : 'IM3·IH 수준'}</span>${escapeHtml(q.ih)}</p>
          ${FUNCTION_LIB[q.fn] ? `<p class="muted small">${FUNCTION_LIB[q.fn].name} · ${FUNCTION_LIB[q.fn].intent}</p>` : ''}
          ${FUNCTION_LIB[q.fn] && FUNCTION_LIB[q.fn][S.target === 'AL' ? 'AL' : S.target === 'IH' ? 'IH' : S.target === 'IM3' ? 'IM3' : 'IM2']
            ? `<p class="small" style="color:#d8e6ff">목표 ${S.target} 표현: ${FUNCTION_LIB[q.fn][S.target === 'AL' ? 'AL' : S.target === 'IH' ? 'IH' : S.target === 'IM3' ? 'IM3' : 'IM2'].map(x => '“' + escapeHtml(x) + '”').join(' / ')}</p>` : ''}
        </div>`;
      const mistakes = `
        <div class="mistake"><b>피해야 할 실수</b>
          <ul>${q.mis.map(m => `<li>${escapeHtml(m)}</li>`).join('')}</ul>
        </div>`;
      const answerHtml = r.a.text && r.a.text.trim()
        ? `<div class="answer-text">${escapeHtml(r.a.text)}</div>`
        : '<div class="answer-text" style="color:#8797b5">답변 없음</div>';
      const scores = warm
        ? (an.empty
          ? '<div class="warm-ref">🔥 워밍업 문항 · 채점 미반영 — 답변하지 않아도 총점·등급에 영향이 없습니다.</div>'
          : `<div class="warm-ref">🔥 워밍업 문항 · 채점 미반영 — 아래 수치는 참고용이며 총점·등급에 합산되지 않습니다 (참고 점수 <b>${an.total}</b>점).</div>
             <div class="mini-scores">
               <span>발화량 <b>${an.words}</b>단어</span>
               <span>문장 <b>${an.sentences}</b>개</span>
               ${an.wpm ? `<span>속도 <b>${an.wpm}</b> WPM</span>` : ''}
               ${an.clarity != null ? `<span>음성인식 명료도 <b>${an.clarity}%</b></span>` : ''}
             </div>
             <ul style="margin:6px 0 0;padding-left:18px;font-size:.8rem;color:#bccbe4">${an.notes.map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul>`)
        : (an.empty
          ? `<div class="mini-scores">${S.mode === 'exam' ? '미응답 · 스킵(발화 없음)' : '채점 불가 (답변 없음)'}</div>`
          : `<div class="mini-scores">
             <span>발화량 <b>${an.words}</b>단어</span>
             <span>문장 <b>${an.sentences}</b>개</span>
             ${an.wpm ? `<span>속도 <b>${an.wpm}</b> WPM</span>` : ''}
             ${an.clarity != null ? `<span>음성인식 명료도 <b>${an.clarity}%</b></span>` : ''}
             <span>과제 <b>${an.fn}</b></span><span>문맥 <b>${an.ctx}</b></span>
             <span>정확성 <b>${an.acc}</b></span><span>유창성 <b>${an.fl}</b></span>
           </div>
           <ul style="margin:6px 0 0;padding-left:18px;font-size:.8rem;color:#bccbe4">${an.notes.map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul>`);
      return `<details class="qi${warm ? ' is-warm' : ''}">
        <summary>
          <span class="num">${i + 1}</span>
          <span class="qt">${escapeHtml(q.q)}</span>
          <span class="qv">${warm ? '🔥 워밍업 · 채점 미반영' : FN_LABEL[q.fn] + ' · ' + (an.empty ? (S.mode === 'exam' ? '미응답 · 스킵' : '미응답') : an.total + '점')}</span>
        </summary>
        <div class="qbody">
          <p class="muted small">${escapeHtml(q.ko)}</p>
          <h4>내 답변</h4>
          ${answerHtml}
          ${scores}
          ${gramBlockHtml(an)}
          <h4>모범 답변 구조</h4>
          ${struct}
          <h4>등급별 핵심 표현</h4>
          ${gradeExp}
          ${mistakes}
        </div>
      </details>`;
    }).join('');

    renderAffBar();
    show('result', keepScroll);
  }

  /* 모범 답변 키워드 태그 — 내부 기본값("default")은 화면에 내보내지 않는다 */
  function vocTags(q) {
    return (q.voc || []).filter(v => {
      const s = String(v == null ? '' : v).trim().toLowerCase();
      return s && s !== 'default'; 
    });
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ==========================================================
     문법 점검(시제·관사·단수/복수) 표시
     ========================================================== */
  const GRAM_LABEL = { tense: '시제', article: '관사', plural: '단수/복수' };

  function gramItemHtml(f) {
    return `<li class="gram-item gram-${f.type}">
      <span class="gram-badge">${GRAM_LABEL[f.type] || f.type}</span>
      <span class="gram-wrong">${escapeHtml(f.quote)}</span>
      <span class="gram-arrow" aria-hidden="true">→</span>
      <span class="gram-right">${escapeHtml(f.fix)}</span>
      <span class="gram-why">${escapeHtml(f.msg)}</span>
    </li>`;
  }

  /* 문항별 카드·즉시 진단에 들어가는 요약 블록 */
  function gramBlockHtml(an) {
    const g = an && an.grammar;
    if (!g || !g.findings.length) return '';
    const c = g.counts;
    return `<div class="gram-block">
      <div class="gram-head"><b>문법 점검</b>
        <span class="gram-tags">
          ${c.tense ? `<i class="gram-tag">시제 ${c.tense}</i>` : ''}
          ${c.article ? `<i class="gram-tag">관사 ${c.article}</i>` : ''}
          ${c.plural ? `<i class="gram-tag">단수/복수 ${c.plural}</i>` : ''}
          ${g.penalty ? `<i class="gram-tag is-pts">정확성 −${g.penalty}</i>` : ''}
        </span>
      </div>
      <ul class="gram-list">${g.findings.map(gramItemHtml).join('')}</ul>
    </div>`;
  }

  /* 결과 화면의 문법 패널 */
  function renderGrammarPanel(R) {
    const box = $('#grammarPanel');
    if (!box) return;
    const totals = { tense: 0, article: 0, plural: 0 };
    const rows = [];
    R.rows.forEach((r, i) => {
      const g = r.an && r.an.grammar;
      if (!g) return;
      totals.tense += g.counts.tense;
      totals.article += g.counts.article;
      totals.plural += g.counts.plural;
      if (g.findings.length) rows.push({ no: i + 1, q: r.q, g: g, warm: isWarmup(r.q) });
    });
    const total = totals.tense + totals.article + totals.plural;
    const sum = $('#grammarSummary');
    if (sum) {
      sum.innerHTML = total
        ? `<b class="gram-total">${total}건</b> — 시제 <b>${totals.tense}</b> · 관사 <b>${totals.article}</b> · 단수/복수 <b>${totals.plural}</b>. 정확성·시제 점수에 반영했습니다(문항당 최대 12점).
           <span class="gram-note">발음이 아니라 받아쓰인 문장 기준입니다 — 음성인식이 단어를 놓쳤다면 실제 발화와 다를 수 있습니다.</span>`
        : '<b class="gram-total ok">탐지된 문법 오류가 없습니다</b> — 이 답변에서는 시제·관사·단수/복수가 문제 문항 맥락과 맞았습니다.';
    }
    const list = $('#grammarList');
    if (!list) return;
    list.innerHTML = rows.length ? rows.map(r => `
      <div class="gram-row">
        <div class="gram-q"><span class="num">${r.no}</span>${r.warm ? '🔥 워밍업 · ' : ''}${escapeHtml(r.q.q)}</div>
        <ul class="gram-list">${r.g.findings.map(gramItemHtml).join('')}</ul>
      </div>`).join('') : '';
  }

  /* ---------------- 결과 액션 ---------------- */
  function buildCopyText() {
    const R = S.result || computeResult();
    const lines = [];
    lines.push(S.mode === 'exam' ? 'OPIc 실전 모의고사 · 등급별 분석 결과' : 'OPIc 주제별 집중 연습 · 등급별 분석 결과');
    lines.push('목표 등급: ' + S.target + ' | 예상 구간: ' + R.band + ' | 총점 ' + R.finalTotal + '점(자동 채점 100%)' + (R.warmupRows ? ' | 1번 자기소개 워밍업 제외' : ''));
    lines.push(S.mode === 'exam'
      ? '채점 기준: 답변한 ' + R.answered + '/' + R.gradedTotal + '문항 총체 평가 · 스킵 ' + R.unanswered + '문항(감점 ' + ((R.rule && R.rule.penalty) || 0) + '점' + ((R.rule && R.rule.ceiling < 100) ? ' · 등급 상한 ' + gradeAt(R.rule.ceiling) : '') + ')'
      : '채점 기준: 답변한 ' + R.answered + '문항 기준 평균(미응답 문항 제외)');
    lines.push('4대 영역 — 과제 수행 ' + R.auto.fn + ' / 문맥·내용 ' + R.auto.ctx + ' / 정확성·시제 ' + R.auto.acc + ' / 유창성·발화량 ' + R.auto.fl);
    const gT = R.rows.reduce((s, r) => s + ((r.an.grammar && r.an.grammar.counts.tense) || 0), 0);
    const gA = R.rows.reduce((s, r) => s + ((r.an.grammar && r.an.grammar.counts.article) || 0), 0);
    const gP = R.rows.reduce((s, r) => s + ((r.an.grammar && r.an.grammar.counts.plural) || 0), 0);
    lines.push(gT + gA + gP
      ? '문법 점검 — 시제 ' + gT + ' · 관사 ' + gA + ' · 단수/복수 ' + gP + '건 (정확성에 반영)'
      : '문법 점검 — 탐지된 시제·관사·단수/복수 오류 없음');
    lines.push('');
    R.rows.forEach((r, i) => {
      const warm = isWarmup(r.q);
      lines.push('[' + (i + 1) + '] ' + r.q.q + (warm ? '  (워밍업 · 채점 미반영)' : ''));
      lines.push('(' + r.q.ko + ')');
      lines.push('내 답변: ' + (r.a.text && r.a.text.trim() ? r.a.text.trim() : '(답변 없음)'));
      if (!r.an.empty) lines.push((warm ? '참고 진단(총점 미반영): ' : '진단: ') + r.an.words + '단어 / ' + r.an.sentences + '문장 / 과제 ' + r.an.fn + ' · 문맥 ' + r.an.ctx + ' · 정확성 ' + r.an.acc + ' · 유창성 ' + r.an.fl + (r.an.clarity != null ? ' / 음성인식 명료도 ' + r.an.clarity + '%' : ''));
      if (r.an.grammar && r.an.grammar.findings.length) {
        r.an.grammar.findings.forEach(f => {
          lines.push(' · [' + (GRAM_LABEL[f.type] || f.type) + '] ' + f.quote + ' → ' + f.fix + '  (' + f.msg + ')');
        });
      }
      lines.push('모범 구조: ' + r.q.open + ' → ' + r.q.body.join(' / ') + ' → ' + r.q.close);
      lines.push('');
    });
    return lines.join('\n');
  }

  function copyAll() {
    const text = buildCopyText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => toast('질문·답변 전체를 복사했습니다.'),
        () => fallbackCopy(text)
      );
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('질문·답변 전체를 복사했습니다.'); }
    catch (e) { toast('복사가 차단되었습니다. 텍스트로 저장을 이용하세요.'); }
    document.body.removeChild(ta);
  }

  function downloadTxt() {
    const text = buildCopyText();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const d = new Date();
    a.href = url;
    a.download = 'opic-result-' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('텍스트 파일로 저장했습니다.');
  }

  /* ---------------- 제휴 바 ---------------- */
  function renderAffBar() {
    const bar = $('#affBar');
    if (!bar) return;
    bar.innerHTML = `<b>OPIc 준비에 도움되는 책</b>
      <a href="https://link.coupang.com/a/i4L1LD8uxo" target="_blank" rel="sponsored noopener">시원스쿨 오픽 실전 모의고사 10회</a>
      <a href="https://link.coupang.com/a/i4L3cXMOce" target="_blank" rel="sponsored noopener">파고다 오픽의 신 IM2-AL</a>
      <span class="aff-fine">이 페이지의 링크로 구매해도 구매 가격에는 변동이 없으며, 판매자로부터 일정 수수료를 제공받습니다.</span>`;
  }

  /* ==========================================================
     흐름 제어
     ========================================================== */
  function saveAnswer() {
    flushInterim();
    const q = S.questions[S.idx];
    const text = ($('#answerBox').value || '').trim();
    const P = S.pause || {};
    S.answers[S.idx] = { text: text, dur: S.curDur || 0, replayUsed: S.replayUsed,
      pauses: { count: P.count || 0, totalSec: P.totalSec || 0 }, stt: sttSummary() };
    return { q: q, text: text };
  }

  function nextQuestion() {
    const saved = saveAnswer();
    if (!saved.text) toast(S.mode === 'exam'
      ? '답변 없이 넘어갑니다 — 스킵으로 처리됩니다. (14·15번은 IH 목표면 괜찮고, 11·12번은 반드시 답하세요)'
      : '답변이 비어 있습니다. 답변한 문항만 평균에 들어갑니다.', 2600);
    stopRecording(true);
    stopRecog();
    stopSpeech();

    if (S.mode === 'drill') {
      showDrillFeedback(S.idx);
      return;
    }

    if (S.idx >= S.questions.length - 1) { finish(); return; }
    S.idx++;
    renderQuestion();
  }

  function drillNext() {
    stopSpeech();
    if (S.idx >= S.questions.length - 1) { finish(); return; }
    S.idx++;
    renderQuestion();
  }

  function showDrillFeedback(i) {
    const q = S.questions[i];
    const a = S.answers[i] || { text: '', dur: 0 };
    const an = analyze(q, a);
    const g = GRADE_MAP[S.target];
    const box = $('#drillFeedback');
    const struct = `${escapeHtml(q.open)} → ${q.body.map(b => escapeHtml(b)).join(' → ')} → ${escapeHtml(q.close)}`;
    box.hidden = false;
    $('#nextBtn').hidden = true;
    $('#finishBtn').hidden = true;
    box.innerHTML = `
      <h3>즉시 진단 · ${an.empty ? '답변 없음' : an.total + '점 (' + bandOf(an.total) + ')'}</h3>
      ${an.empty ? '<p>답변이 없어 채점하지 못했습니다.</p>' : `
        <div class="mini-scores" style="display:flex;gap:14px;flex-wrap:wrap;font-size:.8rem;color:#b9cbe4">
          <span>발화량 <b>${an.words}</b>/${g.words}단어</span>
          <span>문장 <b>${an.sentences}</b>개</span>
          ${an.wpm ? `<span><b>${an.wpm}</b> WPM</span>` : ''}
          ${an.clarity != null ? `<span>음성인식 명료도 <b>${an.clarity}%</b></span>` : ''}
          <span>과제 <b>${an.fn}</b></span><span>문맥 <b>${an.ctx}</b></span>
          <span>정확성 <b>${an.acc}</b></span><span>유창성 <b>${an.fl}</b></span>
        </div>
        <ul>${an.notes.map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
        ${gramBlockHtml(an)}`}
      <p style="margin-top:12px"><b>모범 구조</b><br>${struct}</p>
      <p style="margin-top:8px"><b>등급 표현</b> · IL: ${escapeHtml(q.il || IL_LIB[q.cat + '|' + q.fn] || CAT_IL[q.cat] || '')} / IM: ${escapeHtml(q.im)} / IH: ${escapeHtml(q.ih)}</p>
      <p style="margin-top:8px;color:#e9b9ae"><b>피해야 할 실수</b> · ${q.mis.map(escapeHtml).join(' · ')}</p>
      <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
        <button class="btn btn-primary" id="drillNextBtn">${i >= S.questions.length - 1 ? '연습 마치고 결과 보기' : '다음 문항 →'}</button>
        <button class="btn btn-ghost" id="drillFinishBtn">결과 보기</button>
      </div>`;
    $('#drillNextBtn').onclick = drillNext;
    $('#drillFinishBtn').onclick = finish;
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function finish() {
    flushInterim();
    stopTimer();
    stopSpeech();
    stopRecording(true);
    stopRecog();
    /* 마지막 문항에서 "결과 보기"를 바로 눌러도 입력 중인 답변이 사라지지 않게 저장 (연습 모드 포함) */
    if ($('#answerBox').value.trim() && S.questions[S.idx]) {
      const P = S.pause || {};
      S.answers[S.idx] = { text: $('#answerBox').value.trim(), dur: S.curDur || 0, replayUsed: S.replayUsed,
        pauses: { count: P.count || 0, totalSec: P.totalSec || 0 }, stt: sttSummary() };
    }
    if (!S.answers.filter(Boolean).length) {
      toast('답변이 하나도 없습니다. 최소 1문항은 답변해 주세요.');
      return;
    }
    renderResult();
  }

  function goHome() {
    stopTimer();
    stopRecording(true);
    stopRecog();
    stopSpeech();
    show('home');
  }

  /* ==========================================================
     이벤트 바인딩
     ========================================================== */
  function bind() {
    $$('.mode-card').forEach(card => {
      card.onclick = () => { S.mode = card.dataset.mode; renderMode(); };
    });

    $('#startBtn').onclick = () => {
      if (S.mode === 'exam' && !surveyReady()) {
        toast(`Background Survey: Part 3~6에서 합계 ${SURVEY_MIN_TOTAL}개 이상을 골라야 합니다. (현재 ${surveyTotal()}개)`, 3400);
        return;
      }
      startSession();
    };

    $('#optAudio').onchange = e => { S.optAudio = e.target.checked; };
    $('#optSubtitle').onchange = e => { S.optSubtitle = e.target.checked; if (S.view === 'exam') paintSubtitle(); };
    $('#optReplay').onchange = e => { S.optReplay = e.target.checked; if (S.view === 'exam') paintReplay(); };

    $('#playBtn').onclick = () => playQuestion(false);
    $('#replayBtn').onclick = () => playQuestion(true);
    $('#subBtn').onclick = () => {
      S.optSubtitle = !S.optSubtitle;
      $('#optSubtitle').checked = S.optSubtitle;
      paintSubtitle();
    };

    $('#recBtn').onclick = () => {
      if (S.recWanted) stopRecording(false);
      else startRecording();
    };

    const recOpt = $('#optRecFile');
    if (recOpt) {
      recOpt.checked = S.optRecFile;
      recOpt.onchange = () => {
        S.optRecFile = recOpt.checked;
        if (!S.recWanted) setMicNote(micIntroText(), '');
      };
    }

    $('#answerBox').addEventListener('input', () => {
      /* 직접 고쳐도 이후 음성인식이 그 뒤에 이어 붙는다 (예전엔 수정 후 인식이 버려졌다) */
      S.manualEdit = true;
      S.recogText = $('#answerBox').value;
      updateWordCount();
    });

    $('#clearBtn').onclick = () => {
      $('#answerBox').value = '';
      S.recogText = '';
      S.lastInterim = '';
      S.sttLowSegs = [];
      S.sttConf = [];
      S.manualEdit = false;
      paintInterim('');
      paintSttReview();
      updateWordCount();
    };

    $('#nextBtn').onclick = nextQuestion;
    $('#finishBtn').onclick = finish;
    $('#quitBtn').onclick = () => {
      if (confirm('지금까지의 답변으로 결과를 볼 수 있습니다. 그만할까요?')) finish();
    };

    $('#copyAllBtn').onclick = copyAll;
    $('#downloadBtn').onclick = downloadTxt;
    $('#retryBtn').onclick = () => { startSession(); };
    $('#homeBtn').onclick = () => { goHome(); };

    document.addEventListener('keydown', (e) => {
      if (S.view !== 'exam') return;
      if (e.key === 'Escape') { stopSpeech(); }
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); nextQuestion(); }
    });

    window.addEventListener('beforeunload', (e) => {
      if (S.view === 'exam' && S.answers.filter(Boolean).length) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  /* ==========================================================
     초기화
     ========================================================== */
  function init() {
    renderGradeChips();
    renderGradeBrief();
    renderSurvey();
    renderCombos();
    renderDiff();
    renderMode();
    renderGradeGrid();
    bind();
    updateStartBtn();
    updateWordCount();

    // 음성 안내 (브라우저 지원 여부)
    if (!('speechSynthesis' in window)) {
      setAudioStatus('이 브라우저는 음성 낭독을 지원하지 않습니다. 자막으로 확인하세요.');
    }
    /* 모바일은 녹음+음성인식 동시 사용이 막히는 기기가 많아 기본값을 끔 */
    S.optRecFile = !IS_MOBILE;
    const recOpt = $('#optRecFile');
    if (recOpt) recOpt.checked = S.optRecFile;
    showChromeHint();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      const note = $('#startHint');
      if (note) note.textContent += ' 이 브라우저는 음성인식을 지원하지 않아 텍스트 입력으로 채점합니다. (크롬·엣지 권장)';
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  /* 테스트·디버깅용 읽기 핸들 (UI에는 영향 없음) */
  window.__OPIC = { state: S, analyze: analyze, computeResult: computeResult, bandOf: bandOf,
    gradeAt: gradeAt, skipRule: skipRule, abilityType: abilityType, bandOfDifficulty: bandOfDifficulty,
    grammar: (typeof OPIC_GRAMMAR !== 'undefined' ? OPIC_GRAMMAR : null),
    renderResult: renderResult,
    splitSents: splitSents, punctuateStt: punctuateStt, wordsIn: wordsIn, resetPause: resetPause,
    normalizeStt: normalizeStt, appendStt: appendStt, mergeInterimStt: mergeInterimStt,
    dedupeStt: dedupeStt, pickBestAlternative: pickBestAlternative, questionKeywords: questionKeywords,
    sttNaturalScore: sttNaturalScore, sttKeywordScore: sttKeywordScore, flushInterim: flushInterim,
    sttSummary: sttSummary,
    LONG_PAUSE_MS: LONG_PAUSE_MS,
    buildExam: buildExam, surveyReady: surveyReady, surveyTopics: surveyTopics };
})();
