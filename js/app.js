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

  const FN_LABEL = {
    '묘사': '묘사', '과거경험': '과거 경험', '습관/루틴': '습관·루틴',
    '비교': '비교', '롤플레이': '롤플레이', '이슈': '의견·이슈', '선호': '선호'
  };
  const CAT_LABEL = {};
  SURVEY.forEach(s => { CAT_LABEL[s.id] = s.label; });
  CAT_LABEL.intro = '자기소개';
  CAT_LABEL.issue = '돌발·사회이슈';
  CAT_LABEL.roleplay = '롤플레이';

  const RP_SUB = {
    rp01: 'ask', rp02: 'ask', rp03: 'ask', rp04: 'ask', rp05: 'ask',
    rp06: 'solve', rp07: 'solve', rp08: 'solve', rp09: 'solve', rp10: 'solve',
    rp11: 'alt', rp12: 'alt', rp13: 'alt', rp14: 'alt', rp15: 'alt'
  };

  /* 목표 등급별 영역 최소 기준 */
  const THRESH = {
    IM1: { fn: 42, ctx: 32, acc: 42, fl: 34 },
    IM2: { fn: 55, ctx: 45, acc: 52, fl: 46 },
    IM3: { fn: 66, ctx: 56, acc: 62, fl: 57 },
    IH: { fn: 76, ctx: 68, acc: 72, fl: 67 },
    AL: { fn: 86, ctx: 80, acc: 82, fl: 78 }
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
    survey: ['home', 'work', 'hobby', 'travel'],
    combos: ['home'],
    optAudio: true,
    optSubtitle: true,
    optReplay: true,
    questions: [],
    idx: 0,
    answers: [],
    startedAt: 0,
    duration: 40 * 60,
    timeLeft: 40 * 60,
    timerId: null,
    replayLeft: 1,
    replayUsed: 0,
    curDur: 0,
    rec: null,
    recChunks: [],
    recStream: null,
    recUrl: null,
    recStart: 0,
    recTick: null,
    recog: null,
    recogText: '',
    manualEdit: false,
    selfChecks: { fn: null, ctx: null, acc: null, fl: null },
    result: null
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

  function renderSurvey() {
    const box = $('#surveyChips');
    box.innerHTML = SURVEY.map(s =>
      `<button class="chip${S.survey.includes(s.id) ? ' is-on' : ''}" data-cat="${s.id}" aria-pressed="${S.survey.includes(s.id)}" title="${s.hint}">
        <span aria-hidden="true">${s.icon}</span>${s.label}
      </button>`
    ).join('');
    box.onclick = (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      const id = b.dataset.cat;
      if (S.survey.includes(id)) {
        if (S.survey.length <= 4) { toast('서베이는 최소 4개를 골라야 합니다.'); return; }
        S.survey = S.survey.filter(c => c !== id);
      } else {
        S.survey.push(id);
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
    const cnt = $('#surveyChips');
    if (cnt) cnt.closest('.setup-block').classList.toggle('dim', false);
    $('#surveyHint').textContent = `선택 ${S.survey.length}개 · ${
      S.mode === 'exam'
        ? `이 서베이로 ${n}문항 콤보가 구성됩니다.`
        : '집중 연습에서는 서베이 대신 콤보를 고릅니다.'
    }`;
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
    box.innerHTML = [1, 2, 3, 4, 5, 6].map(d =>
      `<button class="diff-btn${d === S.difficulty ? ' is-on' : ''}" data-diff="${d}" role="radio" aria-checked="${d === S.difficulty}" title="${d <= 2 ? '12문항' : '15문항'}">${d}</button>`
    ).join('');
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
    $('#surveyBlock').hidden = S.mode !== 'exam';
    $('#comboBlock').hidden = S.mode !== 'drill';
    $('#difficultyBlock').hidden = S.mode !== 'exam';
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
    let arr = QDB.filter(q => cats.indexOf(q.cat) !== -1 && (!fns || fns.indexOf(q.fn) !== -1) && !used[q.id]);
    if (!arr.length && fallbackCats) arr = QDB.filter(q => fallbackCats.indexOf(q.cat) !== -1 && !used[q.id]);
    if (!arr.length) arr = QDB.filter(q => (!fns || fns.indexOf(q.fn) !== -1) && !used[q.id]);
    if (!arr.length) arr = QDB.filter(q => !used[q.id]);
    if (!arr.length) return null;
    const q = rnd(arr);
    used[q.id] = true;
    return q;
  }

  function pickRoleplay(sub, used) {
    const arr = QDB.filter(q => q.cat === 'roleplay' && RP_SUB[q.id] === sub && !used[q.id]);
    if (!arr.length) return pickQ(['roleplay'], null, used);
    const q = rnd(arr);
    used[q.id] = true;
    return q;
  }

  function buildExam() {
    const used = {};
    const has = c => S.survey.indexOf(c) !== -1;
    const firstOf = list => list.find(c => has(c)) || list[0];

    const A = firstOf(['home', 'school', 'work', 'hobby']);
    const B = firstOf(['work', 'school', 'hobby', 'travel']);
    const C = firstOf(['hobby', 'music', 'movie', 'shopping', 'food', 'exercise']);
    const D = firstOf(['travel', 'exercise', 'food', 'shopping']);

    const out = [];
    const add = q => { if (q && out.indexOf(q) === -1) out.push(q); };

    add(pickQ(['intro'], null, used));
    add(pickQ([A], ['묘사'], used));
    add(pickQ([A], ['과거경험', '습관/루틴'], used));
    add(pickQ([B], ['묘사'], used));
    add(pickQ([B], ['습관/루틴', '과거경험'], used));
    add(pickQ([C], ['묘사', '선호'], used));
    add(pickQ([C], ['과거경험'], used));

    if (S.difficulty <= 2) {
      add(pickQ([D], ['묘사'], used));
      add(pickRoleplay('ask', used));
      add(pickRoleplay('solve', used));
      add(pickQ([A, B, C, D], ['비교'], used));
      add(pickQ([A, B, C, D], ['습관/루틴', '묘사'], used));
    } else {
      add(pickQ([C], ['습관/루틴', '비교'], used));
      add(pickQ([D], ['묘사'], used));
      add(pickQ([D], ['과거경험'], used));
      add(pickRoleplay('ask', used));
      add(pickRoleplay('solve', used));
      add(pickRoleplay('alt', used));
      add(pickQ(['issue'], ['비교'], used));
      add(pickQ(['issue'], ['이슈'], used));
    }

    // 안전장치: 목표 문항 수에 못 미치면 무작위로 채움
    const need = S.difficulty <= 2 ? 12 : 15;
    let guard = 0;
    while (out.length < need && guard++ < 60) {
      const q = pickQ(Object.keys(CAT_LABEL), null, used);
      if (!q) break;
      add(q);
    }
    return out.slice(0, need);
  }

  function buildDrill() {
    const cats = [];
    S.combos.forEach(id => {
      const c = COMBOS.find(x => x.id === id);
      if (c) c.cats.forEach(cat => { if (cats.indexOf(cat) === -1) cats.push(cat); });
    });
    const pool = QDB.filter(q => cats.indexOf(q.cat) !== -1);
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
  function show(view) {
    S.view = view;
    $('#view-home').hidden = view !== 'home';
    $('#view-exam').hidden = view !== 'exam';
    $('#view-result').hidden = view !== 'result';
    scrollTop();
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
    const t = Math.max(0, S.timeLeft);
    const m = String(Math.floor(t / 60)).padStart(2, '0');
    const s = String(t % 60).padStart(2, '0');
    $('#timerText').textContent = m + ':' + s;
    $('#timer').classList.toggle('is-warn', t <= 300);
  }

  function renderQuestion() {
    const q = S.questions[S.idx];
    if (!q) return;
    S.recToken = (S.recToken || 0) + 1;
    stopRecording(true);
    stopRecog();
    S.curDur = 0;
    S.manualEdit = false;
    S.recogText = '';
    S.replayUsed = 0;
    S.replayLeft = (S.optReplay && S.mode === 'exam') ? 1 : 99;

    $('#qNow').textContent = S.idx + 1;
    $('#qCat').textContent = CAT_LABEL[q.cat] || q.cat;
    $('#qFn').textContent = q.cat === 'roleplay'
      ? (RP_SUB[q.id] === 'ask' ? '질문하기 3~4개' : RP_SUB[q.id] === 'solve' ? '문제해결' : '대안제시')
      : (FN_LABEL[q.fn] || q.fn);
    $('#qLevel').textContent = '목표 ' + S.target;
    $('#qText').textContent = q.q;
    $('#qKo').textContent = q.ko;
    $('#qTip').textContent = q.fn === '롤플레이'
      ? (RP_SUB[q.id] === 'ask'
        ? `질문하기 유형입니다. 최소 ${q.asks || 3}개의 완전한 의문문을 만들어 물어보세요. (Who/What/When/How much/Is there …)`
        : RP_SUB[q.id] === 'solve'
          ? '문제해결 유형입니다. ① 사실 설명 → ② 내 요청 → ③ 해결되지 않을 때의 대안 순서로 말하세요.'
          : '대안제시 유형입니다. 대안 2~3개를 제시하고 마지막에 하나를 추천하며 선택을 요청하세요.')
      : `${FUNCTION_LIB[q.fn] ? FUNCTION_LIB[q.fn].intent : ''} 목표 ${S.target} 기준 ${GRADE_MAP[S.target].words}단어 이상.`;

    $('#answerBox').value = '';
    $('#answerBox').placeholder = S.mode === 'exam'
      ? '말한 답변이 자동으로 채워집니다. 지원되지 않으면 직접 입력하세요.'
      : '답변을 말하거나 입력하세요.';
    updateWordCount();
    paintSubtitle();
    paintReplay();
    $('#recAudio').hidden = true;
    $('#recAudio').removeAttribute('src');
    $('#recTime').textContent = '00:00';
    $('#micNote').textContent = (navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
      ? '마이크 권한을 허용하면 녹음과 음성인식이 함께 시작됩니다.'
      : '이 환경에서는 녹음을 지원하지 않습니다. 답변을 텍스트로 입력해 주세요.';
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
    if (S.mode !== 'exam' || !S.optReplay) {
      btn.disabled = false;
      $('#replayCnt').textContent = '∞';
      btn.title = '연습 모드에서는 무제한으로 다시 들을 수 있습니다.';
    } else {
      btn.disabled = S.replayLeft <= 0;
      $('#replayCnt').textContent = Math.max(0, S.replayLeft);
      btn.title = S.replayLeft <= 0 ? '실전 모드에서는 Replay 1회만 가능합니다.' : '다시 듣기 1회 남음';
    }
  }

  function setAudioStatus(t) { $('#audioStatus').textContent = t; }

  /* ---------------- 음성 낭독 ---------------- */
  let VOICE = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    const vs = window.speechSynthesis.getVoices() || [];
    if (!vs.length) return null;
    const pref = ['Google US English', 'Samantha', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Zira', 'Karen', 'Alex'];
    for (const name of pref) {
      const v = vs.find(x => x.name === name);
      if (v) return v;
    }
    return vs.find(v => /en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  }
  if ('speechSynthesis' in window) {
    VOICE = pickVoice();
    window.speechSynthesis.onvoiceschanged = () => { VOICE = pickVoice(); };
  }

  function playQuestion(isReplay) {
    const q = S.questions[S.idx];
    if (!q) return;
    if (isReplay) {
      if (S.mode === 'exam' && S.optReplay) {
        if (S.replayLeft <= 0) { toast('실전 모드에서는 다시 듣기가 1회로 제한됩니다.'); return; }
        S.replayLeft--;
        paintReplay();
      }
    }
    speak(q.q);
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
      u.rate = 0.94;
      u.pitch = 1;
      const v = VOICE || pickVoice();
      if (v) u.voice = v;
      u.onstart = () => setAudioStatus('🔊 질문을 읽는 중…');
      u.onend = () => setAudioStatus('✔ 읽기 완료 · 필요하면 "다시 듣기"');
      u.onerror = () => setAudioStatus('음성 재생에 실패했습니다. 자막을 확인하세요.');
      window.speechSynthesis.speak(u);
    } catch (e) {
      setAudioStatus('음성 재생을 사용할 수 없습니다. 자막을 확인하세요.');
    }
  }
  function stopSpeech() {
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
  }

  /* ---------------- 녹음 ---------------- */
  async function startRecording() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      $('#micNote').textContent = '이 환경에서는 녹음을 지원하지 않습니다. 답변을 텍스트로 입력해 주세요.';
      toast('녹음 미지원 환경입니다. 텍스트 입력으로 연습할 수 있습니다.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      S.recStream = stream;
      S.recChunks = [];
      const rec = new MediaRecorder(stream);
      S.rec = rec;
      const token = S.recToken;
      rec.ondataavailable = e => { if (e.data && e.data.size) S.recChunks.push(e.data); };
      rec.onstop = () => {
        try {
          if (token !== S.recToken) throw new Error('stale');
          const blob = new Blob(S.recChunks, { type: rec.mimeType || 'audio/webm' });
          if (!blob.size) { $('#micNote').textContent = '녹음 데이터를 받지 못했습니다. 텍스트로 답변해 주세요.'; return; }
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
      S.recStart = Date.now();
      $('#recBtn').classList.add('is-on');
      $('#recBtn').innerHTML = '<span class="dot"></span> 녹음 중지';
      $('#micNote').textContent = '녹음 중입니다. 답변이 끝나면 중지하고 다시 들어 보세요.';
      S.recTick = setInterval(() => {
        const d = Math.floor((Date.now() - S.recStart) / 1000);
        $('#recTime').textContent = String(Math.floor(d / 60)).padStart(2, '0') + ':' + String(d % 60).padStart(2, '0');
        S.curDur = d;
      }, 500);
      startRecog();
    } catch (err) {
      $('#micNote').textContent = '마이크 권한이 거부되었습니다. 브라우저 설정에서 허용하거나 텍스트로 답변하세요.';
      toast('마이크를 사용할 수 없어 텍스트 입력으로 진행합니다.');
      startRecog();
    }
  }

  function stopRecording(silent) {
    if (S.recTick) { clearInterval(S.recTick); S.recTick = null; }
    if (S.rec && S.rec.state !== 'inactive') {
      try { S.rec.stop(); } catch (e) {}
    }
    S.rec = null;
    if (S.recStream) { S.recStream.getTracks().forEach(t => t.stop()); S.recStream = null; }
    if (!silent) {
      $('#recBtn').classList.remove('is-on');
      $('#recBtn').innerHTML = '<span class="dot"></span> 녹음 시작';
      $('#micNote').textContent = '녹음이 저장되었습니다. 아래 플레이어에서 다시 들어 보세요.';
    }
  }

  /* ---------------- 음성인식 ---------------- */
  function startRecog() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      if (!S.manualEdit) {
        $('#micNote').textContent = '이 브라우저는 음성인식을 지원하지 않습니다. 아래에 답변을 직접 입력하면 동일하게 채점됩니다.';
      }
      return;
    }
    if (S.recog) return;
    try {
      const r = new SR();
      r.lang = 'en-US';
      r.continuous = true;
      r.interimResults = true;
      r.onresult = (ev) => {
        let finalTxt = '', interimTxt = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (res.isFinal) finalTxt += res[0].transcript + ' ';
          else interimTxt += res[0].transcript;
        }
        if (finalTxt) S.recogText = (S.recogText + ' ' + finalTxt).replace(/\s+/g, ' ').trim();
        const box = $('#answerBox');
        if (!S.manualEdit) {
          box.value = (S.recogText + (interimTxt ? ' ' + interimTxt : '')).trim();
        }
        updateWordCount();
      };
      r.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          $('#micNote').textContent = '음성인식 권한이 없습니다. 답변을 텍스트로 입력해 주세요.';
        }
      };
      r.onend = () => { S.recog = null; };
      r.start();
      S.recog = r;
    } catch (e) {
      S.recog = null;
    }
  }

  function stopRecog() {
    if (S.recog) {
      try { S.recog.stop(); } catch (e) {}
      S.recog = null;
    }
  }

  function updateWordCount() {
    const t = $('#answerBox').value || '';
    const n = countWords(t);
    $('#wordCount').textContent = n + ' 단어';
    const g = GRADE_MAP[S.target];
    const target = `목표 ${g.words}단어 · ${g.words >= 100 ? 9 : g.words >= 75 ? 7 : 5}문장`;
    $('#speakHint').textContent = target;
  }

  /* ==========================================================
     채점 엔진
     ========================================================== */
  function countWords(t) {
    const m = (t || '').toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g);
    return m ? m.length : 0;
  }
  function splitSents(t) {
    return (t || '').split(/[.!?]+|\n+/)
      .map(x => x.trim())
      .filter(x => x.split(/\s+/).filter(Boolean).length >= 3);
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

  function analyze(q, ans) {
    const text = (ans.text || '').trim();
    const g = GRADE_MAP[S.target];
    const n = countWords(text);
    const low = ' ' + text.toLowerCase() + ' ';
    const st = splitSents(text);
    const dur = ans.dur || 0;

    if (n < 3) {
      return {
        empty: true, words: n, sentences: st.length, dur: dur, wpm: 0,
        fn: 0, ctx: 0, acc: 0, fl: 0, total: 0,
        notes: ['답변이 거의 없습니다. 최소 3~4문장으로 말해야 채점이 가능합니다.']
      };
    }

    /* ---- 1) 과제 수행 ---- */
    let fnScore = Math.min(1.15, n / g.words) * 50;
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
      const sub = RP_SUB[q.id];
      const qMarks = (text.match(/\?/g) || []).length;
      if (sub === 'ask') {
        reqRatio = Math.min(1, Math.min(qMarks, q.asks || 3) / (q.asks || 3));
      } else if (sub === 'solve') {
        reqRatio = Math.min(1, (uniqHits(low, REQUEST_MARKERS) + uniqHits(low, ['problem', 'sorry', 'issue', 'reservation', 'order', 'could you', 'would you'])) / 3);
      } else {
        reqRatio = Math.min(1, uniqHits(low, ALTERNATIVE_MARKERS) / 2);
      }
    } else if (q.fn === '이슈') {
      reqRatio = Math.min(1, (uniqHits(low, OPINION_MARKERS) + uniqHits(low, REASON_MARKERS)) / 2);
    } else {
      reqRatio = Math.min(1, uniqHits(low, ['because', 'like', 'enjoy', 'prefer', 'favorite']) / 2);
    }
    fnScore += reqRatio * 30;
    const targetSent = g.words >= 100 ? 9 : g.words >= 75 ? 7 : 5;
    fnScore += Math.min(1, st.length / targetSent) * 20;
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
    let acc = 50;
    if (q.fn === '과거경험') {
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
    acc = clamp(acc, 0, 100);

    /* ---- 4) 유창성·발화량 ---- */
    let fl = Math.min(1, n / g.words) * 55;
    fl += Math.min(1, uniqHits(low, CONNECTORS) / 4) * 20;
    let wpm = 0;
    if (dur >= 10) {
      wpm = Math.round(n / (dur / 60));
      fl += (wpm >= g.wpm * 0.72 && wpm <= 195) ? 15 : 6;
    } else {
      fl += 8;
    }
    fl += st.length >= Math.round(g.words / 12) ? 10 : 4;
    fl = clamp(fl, 0, 100);

    const total = Math.round(fnScore * 0.30 + ctx * 0.25 + acc * 0.20 + fl * 0.25);

    /* ---- 진단 문구 ---- */
    const notes = [];
    if (n < g.words) notes.push(`발화량 ${n}단어 — 목표 ${S.target} 기준 ${g.words}단어보다 ${g.words - n}단어 부족`);
    else notes.push(`발화량 ${n}단어 — 목표 ${g.words}단어를 채웠습니다`);
    if (st.length < targetSent) notes.push(`문장 ${st.length}개 — ${targetSent}문장 이상으로 늘려 보세요`);
    if (q.fn === '과거경험' && pastRatio < 0.07) notes.push('과거 시제 비율이 낮습니다 — was/went/had/did 등으로 경험 전체를 과거로 유지하세요');
    if (uniqHits(low, REASON_MARKERS) === 0) notes.push('이유 표현이 없습니다 — because / since 로 근거를 붙이세요');
    if (uniqHits(low, EXAMPLE_MARKERS) === 0) notes.push('예시가 없습니다 — for example / for instance / such as 로 구체화하세요');
    if (uniqHits(low, CONNECTORS) < 2) notes.push('연결어가 부족합니다 — actually, honestly, overall 같은 담화 표지를 넣어 보세요');
    if (q.fn === '롤플레이' && RP_SUB[q.id] === 'ask' && (text.match(/\?/g) || []).length < (q.asks || 3)) {
      notes.push(`질문이 ${(text.match(/\?/g) || []).length}개입니다 — 최소 ${q.asks || 3}개의 의문문이 필요합니다`);
    }
    if (vocHits.length) notes.push('주제 어휘 사용: ' + vocHits.slice(0, 4).join(', '));

    return {
      empty: false, words: n, sentences: st.length, dur: dur, wpm: wpm,
      fn: Math.round(fnScore), ctx: Math.round(ctx), acc: Math.round(acc), fl: Math.round(fl),
      total: total, notes: notes, vocHits: vocHits
    };
  }

  /* ---------------- 등급 구간 ---------------- */
  const LEVELS = [
    { id: 'IM1', min: 0 }, { id: 'IM2', min: 40 }, { id: 'IM3', min: 55 },
    { id: 'IH', min: 70 }, { id: 'AL', min: 84 }
  ];
  function bandOf(score) {
    let i = 0;
    for (let k = 0; k < LEVELS.length; k++) if (score >= LEVELS[k].min) i = k;
    const cur = LEVELS[i].id;
    if (i < LEVELS.length - 1 && score >= LEVELS[i + 1].min - 4) return cur + '~' + LEVELS[i + 1].id;
    if (i > 0 && score <= LEVELS[i].min + 3) return LEVELS[i - 1].id + '~' + cur;
    return cur;
  }

  /* ---------------- 결과 계산 ---------------- */
  function computeResult() {
    const rows = S.questions.map((q, i) => {
      const a = S.answers[i] || { text: '', dur: 0 };
      const an = analyze(q, a);
      return { q: q, a: a, an: an };
    });
    const valid = rows.filter(r => !r.an.empty);
    const avg = (key) => valid.length ? Math.round(valid.reduce((s, r) => s + r.an[key], 0) / valid.length) : 0;
    const auto = {
      fn: avg('fn'), ctx: avg('ctx'), acc: avg('acc'), fl: avg('fl')
    };
    const autoTotal = Math.round(auto.fn * 0.30 + auto.ctx * 0.25 + auto.acc * 0.20 + auto.fl * 0.25);

    const selfVals = Object.keys(S.selfChecks).map(k => S.selfChecks[k]).filter(v => v !== null);
    const selfScore = selfVals.length
      ? Math.round(selfVals.reduce((s, v) => s + v, 0) / selfVals.length)
      : null;
    const finalTotal = selfScore === null ? autoTotal : Math.round(autoTotal * 0.7 + selfScore * 0.3);

    return {
      rows: rows, auto: auto, autoTotal: autoTotal, selfScore: selfScore,
      finalTotal: finalTotal, band: bandOf(finalTotal), answered: valid.length
    };
  }

  /* ==========================================================
     결과 화면
     ========================================================== */
  const SELF_ITEMS = [
    { key: 'fn', text: '질문 의도에 맞게 끝까지 답했다 (묘사/경험/비교/롤플레이)' },
    { key: 'ctx', text: '구체적인 이유와 예시, 디테일을 넣었다' },
    { key: 'acc', text: '시제와 문장 구조를 정확하게 말했다' },
    { key: 'fl', text: '막힘 없이 충분히 길게 말했다' }
  ];
  const SELF_OPTS = [
    { v: 100, t: '충분' }, { v: 65, t: '보통' }, { v: 25, t: '부족' }
  ];

  function renderResult() {
    const R = computeResult();
    S.result = R;
    const g = GRADE_MAP[S.target];
    const th = THRESH[S.target];

    $('#resultEyebrow').textContent = S.mode === 'exam'
      ? `실전 모의고사 · ${R.answered}/${S.questions.length}문항 답변`
      : `집중 연습 · ${R.answered}문항 답변`;
    $('#resultTitle').textContent = '예상 등급 구간';
    $('#bandText').textContent = R.band;
    $('#bandSub').textContent = `목표 ${S.target} · 자동 ${R.autoTotal}점${R.selfScore !== null ? ` + 자가 ${R.selfScore}점 → ${R.finalTotal}점` : ' (자가 점검 미반영)'}`;
    $('#targetText').textContent = g.label;
    const reached = R.band === S.target || R.band.split('~').indexOf(S.target) !== -1;
    $('#targetGap').textContent = reached
      ? '목표 구간에 도달했습니다'
      : (R.finalTotal >= th.fn * 0.82 ? '거의 도달했습니다' : '핵심 영역 보완이 필요합니다');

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

    /* 자가 점검 */
    $('#selfGrid').innerHTML = SELF_ITEMS.map(it => `
      <div class="self-item">
        <p>${it.text}</p>
        <div class="self-opts" data-key="${it.key}">
          ${SELF_OPTS.map(o => `<button data-v="${o.v}" class="${S.selfChecks[it.key] === o.v ? 'is-on' : ''}">${o.t}</button>`).join('')}
        </div>
      </div>`).join('');
    $$('#selfGrid .self-opts').forEach(box => {
      box.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        S.selfChecks[box.dataset.key] = Number(b.dataset.v);
        renderResult();
      };
    });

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
    const unanswered = R.rows.filter(r => r.an.empty).length;
    if (unanswered) gaps.push(`<li>답변하지 않은 문항이 ${unanswered}개 있습니다. 빈 문항은 0점으로 계산됩니다.</li>`);
    $('#gapList').innerHTML = gaps.join('');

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
      tips.push('롤플레이는 질문 3개 → 요청 → 대안 순서를 지키면 기능 점수가 안정됩니다.');
    }
    if (lowest.key === 'acc') {
      tips.push('과거 경험 문항은 첫 문장부터 마지막 문장까지 과거 시제로 유지하세요. 현재로 돌아가는 순간 감점됩니다.');
      tips.push('문장 시작을 It/There/I만 반복하지 말고 What I like most is …, The reason is … 같은 구조를 섞으세요.');
    }
    tips.push(`현재 자동 점수 ${R.autoTotal}점 · ${R.band}.` + (R.finalTotal >= th.fn
      ? ` 목표 ${S.target} 구간에 도달했습니다 — 이제 정확성과 시간 관리를 유지하세요.`
      : ` 목표 ${S.target} 기준까지 약 ${Math.max(1, Math.round(th.fn * 0.7) - R.finalTotal)}점 남았습니다.`));
    $('#tipList').innerHTML = tips.map(t => `<li>${t}</li>`).join('');

    /* 문항별 */
    $('#qlist').innerHTML = R.rows.map((r, i) => {
      const q = r.q, an = r.an;
      const isRP = q.cat === 'roleplay';
      const struct = `
        <div class="struct">
          <p><span class="lbl">Opening</span>${escapeHtml(q.open)}</p>
          <p style="margin-bottom:2px"><span class="lbl">Body</span></p>
          <ul>${q.body.map(b => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
          <p style="margin-top:8px"><span class="lbl">Closing</span>${escapeHtml(q.close)}</p>
          <div class="chips-mini">${(q.voc || []).map(v => `<span>${escapeHtml(v)}</span>`).join('')}</div>
        </div>`;
      const gradeExp = `
        <div class="struct" style="background:rgba(245,196,81,.06);border-color:rgba(245,196,81,.25)">
          <p><span class="lbl">IM 수준</span>${escapeHtml(q.im)}</p>
          <p><span class="lbl">${S.target === 'IH' || S.target === 'AL' ? 'IH·AL 수준' : 'IM3·IH 수준'}</span>${escapeHtml(q.ih)}</p>
          ${FUNCTION_LIB[q.fn] ? `<p class="muted small">${FUNCTION_LIB[q.fn].name} · ${FUNCTION_LIB[q.fn].intent}</p>` : ''}
          ${FUNCTION_LIB[q.fn] && FUNCTION_LIB[q.fn][S.target === 'AL' ? 'AL' : S.target === 'IH' ? 'IH' : S.target === 'IM3' ? 'IM3' : 'IM2']
            ? `<p class="small" style="color:#d8e6ff">등급 표현: ${FUNCTION_LIB[q.fn][S.target === 'AL' ? 'AL' : S.target === 'IH' ? 'IH' : S.target === 'IM3' ? 'IM3' : 'IM2'].map(x => '“' + escapeHtml(x) + '”').join(' / ')}</p>` : ''}
        </div>`;
      const mistakes = `
        <div class="mistake"><b>피해야 할 실수</b>
          <ul>${q.mis.map(m => `<li>${escapeHtml(m)}</li>`).join('')}</ul>
        </div>`;
      const answerHtml = r.a.text && r.a.text.trim()
        ? `<div class="answer-text">${escapeHtml(r.a.text)}</div>`
        : '<div class="answer-text" style="color:#8797b5">답변 없음</div>';
      const scores = an.empty
        ? '<div class="mini-scores">채점 불가 (답변 없음)</div>'
        : `<div class="mini-scores">
             <span>발화량 <b>${an.words}</b>단어</span>
             <span>문장 <b>${an.sentences}</b>개</span>
             ${an.wpm ? `<span>속도 <b>${an.wpm}</b> WPM</span>` : ''}
             <span>과제 <b>${an.fn}</b></span><span>문맥 <b>${an.ctx}</b></span>
             <span>정확성 <b>${an.acc}</b></span><span>유창성 <b>${an.fl}</b></span>
           </div>
           <ul style="margin:6px 0 0;padding-left:18px;font-size:.8rem;color:#bccbe4">${an.notes.map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul>`;
      return `<details class="qi">
        <summary>
          <span class="num">${i + 1}</span>
          <span class="qt">${escapeHtml(q.q)}</span>
          <span class="qv">${FN_LABEL[q.fn]} · ${an.empty ? '미응답' : an.total + '점'}</span>
        </summary>
        <div class="qbody">
          <p class="muted small">${escapeHtml(q.ko)}</p>
          <h4>내 답변</h4>
          ${answerHtml}
          ${scores}
          <h4>모범 답변 구조</h4>
          ${struct}
          <h4>등급별 핵심 표현</h4>
          ${gradeExp}
          ${mistakes}
        </div>
      </details>`;
    }).join('');

    renderAffBar();
    show('result');
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------------- 결과 액션 ---------------- */
  function buildCopyText() {
    const R = S.result || computeResult();
    const lines = [];
    lines.push('OPIc 실전 모의고사 · 등급별 분석 결과');
    lines.push('목표 등급: ' + S.target + ' | 예상 구간: ' + R.band + ' | 자동 ' + R.autoTotal + '점' + (R.selfScore !== null ? ' | 자가 ' + R.selfScore + '점 → 최종 ' + R.finalTotal + '점' : ''));
    lines.push('4대 영역 — 과제 수행 ' + R.auto.fn + ' / 문맥·내용 ' + R.auto.ctx + ' / 정확성·시제 ' + R.auto.acc + ' / 유창성·발화량 ' + R.auto.fl);
    lines.push('');
    R.rows.forEach((r, i) => {
      lines.push('[' + (i + 1) + '] ' + r.q.q);
      lines.push('(' + r.q.ko + ')');
      lines.push('내 답변: ' + (r.a.text && r.a.text.trim() ? r.a.text.trim() : '(답변 없음)'));
      if (!r.an.empty) lines.push('진단: ' + r.an.words + '단어 / ' + r.an.sentences + '문장 / 과제 ' + r.an.fn + ' · 문맥 ' + r.an.ctx + ' · 정확성 ' + r.an.acc + ' · 유창성 ' + r.an.fl);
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
      <span class="aff-fine">이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</span>`;
  }

  /* ==========================================================
     흐름 제어
     ========================================================== */
  function saveAnswer() {
    const q = S.questions[S.idx];
    const text = ($('#answerBox').value || '').trim();
    S.answers[S.idx] = { text: text, dur: S.curDur || 0, replayUsed: S.replayUsed };
    return { q: q, text: text };
  }

  function nextQuestion() {
    const saved = saveAnswer();
    if (!saved.text) toast('답변이 비어 있습니다. 말하거나 입력한 뒤 넘어가세요.', 2600);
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
          <span>과제 <b>${an.fn}</b></span><span>문맥 <b>${an.ctx}</b></span>
          <span>정확성 <b>${an.acc}</b></span><span>유창성 <b>${an.fl}</b></span>
        </div>
        <ul>${an.notes.map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul>`}
      <p style="margin-top:12px"><b>모범 구조</b><br>${struct}</p>
      <p style="margin-top:8px"><b>등급 표현</b> · ${escapeHtml(q.im)} / ${escapeHtml(q.ih)}</p>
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
    stopTimer();
    stopSpeech();
    stopRecording(true);
    stopRecog();
    if (S.mode === 'exam' && $('#answerBox').value.trim() && S.questions[S.idx]) {
      S.answers[S.idx] = { text: $('#answerBox').value.trim(), dur: S.curDur || 0 };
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
      if (S.mode === 'exam' && S.survey.length < 4) { toast('서베이를 최소 4개 골라 주세요.'); return; }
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
      if (S.rec && S.rec.state === 'recording') { stopRecording(false); stopRecog(); }
      else startRecording();
    };

    $('#answerBox').addEventListener('input', () => {
      S.manualEdit = true;
      updateWordCount();
    });

    $('#clearBtn').onclick = () => {
      $('#answerBox').value = '';
      S.recogText = '';
      updateWordCount();
    };

    $('#nextBtn').onclick = nextQuestion;
    $('#finishBtn').onclick = finish;
    $('#quitBtn').onclick = () => {
      if (confirm('지금까지의 답변으로 결과를 볼 수 있습니다. 그만할까요?')) finish();
    };

    $('#copyAllBtn').onclick = copyAll;
    $('#downloadBtn').onclick = downloadTxt;
    $('#retryBtn').onclick = () => {
      S.selfChecks = { fn: null, ctx: null, acc: null, fl: null };
      startSession();
    };
    $('#homeBtn').onclick = () => {
      S.selfChecks = { fn: null, ctx: null, acc: null, fl: null };
      goHome();
    };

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
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      const note = $('#startHint');
      if (note) note.textContent += ' 이 브라우저는 음성인식을 지원하지 않아 텍스트 입력으로 채점합니다. (크롬·엣지 권장)';
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  /* 테스트·디버깅용 읽기 핸들 (UI에는 영향 없음) */
  window.__OPIC = { state: S, analyze: analyze, computeResult: computeResult, bandOf: bandOf };
})();
