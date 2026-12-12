/* ============================================================
   OPIc 답변 문법 점검 — 시제 · 관사(a/an/the) · 단수/복수
   ------------------------------------------------------------
   app.js의 analyze()가 답변 텍스트와 문항 맥락(q.fn·q.q)을 넘기면
   규칙 기반으로 세 항목을 찾아 "지적 문장 + 교정 표현 + 감점"을 돌려준다.

   · 문항·음성·출제 구조와는 무관하다 — 채점 피드백만 보강한다.
   · 오탐(false positive)을 줄이려고 불가산명사·고유명사·관용표현을 예외 처리하고,
     확신이 낮은 규칙(과거 이야기 속 현재형)은 감점을 낮게 잡는다.
   · 브라우저에서는 window.OPIC_GRAMMAR, 테스트에서는 module.exports로 쓴다.
   ============================================================ */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.OPIC_GRAMMAR = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ============================================================
     1. 어휘 사전
     ============================================================ */

  /* 가산 단수명사 — 관사 누락·수량사 뒤 단수·a + 복수 판정의 기준.
     불가산명사(time·work·money·food·room 등)는 넣지 않는다. */
  const SING_WORDS = `
    person man woman boy girl child baby kid friend classmate coworker colleague neighbor
    relative cousin parent mother father brother sister son daughter husband wife member
    guest customer student teacher professor engineer doctor nurse dentist driver worker
    manager boss employee owner partner scientist researcher designer developer programmer
    accountant lawyer officer soldier chef cook barista pilot singer actor actress writer
    artist musician dancer photographer
    book magazine newspaper article letter email message note card ticket receipt menu bill
    bag box gift present toy tool key wallet phone computer laptop camera picture photo app
    website game movie film show concert musical exhibition festival event party meeting
    lesson exam test interview trip tour vacation holiday journey flight train bus subway
    taxi car bike bicycle motorcycle boat ship plane airport station road street bridge
    building house apartment kitchen bathroom bedroom yard garden park river lake beach
    mountain hill forest tree flower grass bench table chair desk bed sofa lamp door window
    wall roof floor stair elevator shop store market mall supermarket cafe restaurant bakery
    center centre pharmacy hospital bank office factory school college university library museum
    theater cinema gym pool stadium church hotel motel campsite place spot area zone region
    room office
    neighborhood town village county district block corner pen pencil notebook eraser clock
    towel blanket pillow cushion soap brush comb mirror drawer cabinet fridge freezer stove
    sink shower toilet curtain carpet mat wire plug charger battery cable tray napkin tissue
    pot pan knife fork spoon chopstick jar box shelf dish recipe ingredient vegetable
    apple banana egg sandwich pizza noodle soup salad cake cookie snack drink cup bottle
    plate bowl job task project product process machine device system program service
    company team department position career skill hobby sport activity walk run hike swim
    song instrument subject topic question answer problem solution idea plan decision choice
    reason example story memory event situation chance opportunity mistake accident day week
    month year weekend morning afternoon evening night hour minute second season summer
    winter spring fall autumn birthday anniversary dog cat pet bird animal insect
    smartphone tablet document screen battery file folder account password update video blog
    channel keyboard speaker printer scanner network router link post comment review coupon
    order cart wallet app icon message photo camera laptop desktop monitor headset earbud
    time
  `.split(/\s+/).filter(Boolean);

  /* 불가산명사 — 뒤에 -s를 붙이면 틀리는 것들 (관사·수량사 판정에서도 제외) */
  const UNCOUNT_WORDS = `
    information advice music homework housework work furniture equipment luggage baggage
    software hardware research money cash change water bread rice food news weather
    traffic pollution air electricity knowledge help fun health sleep love art education
    transportation scenery evidence mail clothing jewelry feedback progress access damage
    rain snow noise garbage trash paper glass fruit coffee tea milk sugar salt meat fish
    space experience exercise staff vocabulary grammar english korean juice beer wine cake
    soup
  `.split(/\s+/).filter(Boolean);

  function mkSet(arr) { const o = Object.create(null); arr.forEach(w => { o[w] = 1; }); return o; }
  const SING = mkSet(SING_WORDS);
  const UNCOUNT = mkSet(UNCOUNT_WORDS);

  /* 불규칙 복수 */
  const IRREG_PLURAL = {
    person: 'people', man: 'men', woman: 'women', child: 'children', foot: 'feet',
    tooth: 'teeth', mouse: 'mice', goose: 'geese', life: 'lives', knife: 'knives',
    wife: 'wives', shelf: 'shelves', leaf: 'leaves', half: 'halves', thief: 'thieves',
    potato: 'potatoes', tomato: 'tomatoes', hero: 'heroes', echo: 'echoes',
    photo: 'photos', piano: 'pianos', video: 'videos', radio: 'radios', zoo: 'zoos'
  };
  function pluralOf(w) {
    if (IRREG_PLURAL[w]) return IRREG_PLURAL[w];
    if (/(s|x|z|ch|sh)$/.test(w)) return w + 'es';
    if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
    return w + 's';
  }
  /* 복수 → 단수 (a friends · each books 판정) */
  const PLUR = Object.create(null);
  SING_WORDS.forEach(w => { const p = pluralOf(w); if (p !== w) PLUR[p] = w; });
  ['people', 'children', 'men', 'women', 'feet', 'teeth', 'mice'].forEach(p => { PLUR[p] = 'plural'; });

  /* 불가산명사를 복수로 쓴 형태 — 확실한 것만 */
  const UNCOUNT_PLURAL = mkSet([
    'informations', 'advices', 'furnitures', 'homeworks', 'houseworks', 'equipments',
    'luggages', 'baggages', 'softwares', 'hardwares', 'moneys', 'breads', 'rices',
    'knowledges', 'evidences', 'sceneries', 'traffics', 'pollutions', 'clothings',
    'jewelries', 'feedbacks', 'progresses', 'vocabularies', 'musics', 'newses', 'weathers',
    'staffs'
  ]);

  /* 관사가 필요 없는 관용 표현 */
  /* go/come/walk ... to + (관사 없이) 쓰는 명사 */
  const BARE_GO = mkSet([
    'school', 'work', 'bed', 'church', 'college', 'class', 'town', 'sleep', 'lunch',
    'dinner', 'breakfast', 'war', 'court', 'prison', 'jail', 'sea', 'practice', 'hospital'
  ]);
  /* have + (관사 없이) 쓰는 명사 */
  const BARE_HAVE = mkSet([
    'breakfast', 'lunch', 'dinner', 'fun', 'time', 'trouble', 'work', 'homework', 'kids',
    'children', 'friends', 'family', 'money', 'food', 'water', 'coffee', 'tea', 'beer',
    'wine', 'experience', 'access', 'class', 'school', 'practice', 'plans', 'problems',
    'questions', 'break', 'rest', 'sleep'
  ]);
  /* 전치사 뒤에서 관사 없이 굳어진 표현 — 관사 누락 오탐 방지 */
  const BARE_PREP = mkSet([
    'home', 'work', 'school', 'class', 'church', 'college', 'university', 'bed', 'town',
    'night', 'noon', 'midnight', 'least', 'most', 'once', 'last', 'first', 'present',
    'all', 'fact', 'general', 'particular', 'addition', 'return', 'progress', 'charge',
    'case', 'detail', 'advance', 'common', 'total', 'order', 'short', 'public', 'line',
    'sale', 'time', 'foot', 'purpose', 'top', 'board', 'person', 'place', 'action', 'love',
    'peace', 'war', 'average', 'full', 'part', 'end', 'front', 'back', 'middle', 'side',
    'car', 'bus', 'train', 'subway', 'bike', 'taxi', 'plane', 'boat', 'ship', 'air',
    'hand', 'mind', 'heart', 'trouble', 'danger', 'need', 'use', 'stock', 'business',
    'school', 'town', 'room', 'house', 'hospital', 'prison', 'jail', 'court', 'sea',
    'holiday', 'vacation', 'trip', 'business', 'duty', 'practice', 'church', 'college',
    'example', 'instance', 'least', 'doubt', 'short', 'sum', 'conclusion', 'contrast',
    'sight', 'touch', 'focus', 'balance', 'shape', 'date', 'fashion', 'style', 'tune'
  ]);
  /* 관사가 필요한 장소 — the 를 붙이는 쪽이 자연스럽다 */
  const THE_PLACES = mkSet([
    'park', 'gym', 'office', 'station', 'airport', 'bank', 'mall', 'supermarket', 'market',
    'library', 'museum', 'beach', 'river', 'hospital', 'pharmacy', 'bakery', 'restaurant',
    'cafe', 'theater', 'cinema', 'hotel', 'pool', 'stadium', 'post', 'store', 'shop'
  ]);

  /* 관사 없이 동사 목적어 자리에 쓰는 말 (took time, take care) */
  const A10_BARE = mkSet(['time', 'care', 'place', 'part', 'action', 'effect', 'notice', 'shape',
    'form', 'hold', 'control', 'charge', 'risk', 'advantage', 'pride', 'interest', 'money',
    'energy', 'effort', 'space', 'experience', 'advice', 'help']);

  /* 모음 소리로 읽는 h 예외 → an */
  const H_VOWEL = mkSet(['hour', 'hours', 'honest', 'honor', 'honour', 'heir']);
  /* 약어는 글자 이름으로 읽는다 — 첫 글자 이름이 모음으로 시작하면 an (MP3·MRI → an, USB → a) */
  const LETTER_VOWEL = mkSet(['a', 'e', 'f', 'h', 'i', 'l', 'm', 'n', 'o', 'r', 's', 'x']);
  /* 자음 소리로 읽는 u/eu/one 예외 → a */
  const U_CONSONANT = mkSet([
    'university', 'universities', 'unique', 'unit', 'union', 'uniform', 'user', 'users',
    'useful', 'usual', 'usually', 'european', 'one', 'once', 'ukulele', 'urine', 'url',
    'usb', 'utopia', 'utility', 'unicorn', 'unicycle', 'eulogy', 'used', 'use', 'using',
    'euro', 'euros', 'ubiquitous'
  ]);

  /* ============================================================
     2. 동사 사전 — 시제 판정
     ============================================================ */
  const VERB_BASE_WORDS = `
    go come have do make take get see eat meet buy bring think feel find give say tell know
    leave spend send sit stand sleep speak run swim drink begin become break choose drive
    fall fly forget grow hear keep lose pay put read ride rise sell sing teach understand
    wear win write wake hit cut let set shut hurt cost build catch fight throw want need
    like love live work study play watch visit start stop try help look seem use call ask
    decide happen move arrive stay walk clean cook travel enjoy prefer remember change
    improve learn practice relax rest hike jog camp shop talk wait plan hope wish mind care
    miss return finish open close carry borrow lend rent order deliver cancel book repair fix
    check compare discuss explain describe recommend suggest agree disagree believe guess mean
    add allow avoid cause continue create develop increase decrease protect reduce save share
    show sound worry wonder park hang pack
  `.split(/\s+/).filter(Boolean);
  const BASE = mkSet(VERB_BASE_WORDS);
  /* 철자가 같아 과거·현재 구분이 안 되는 동사 */
  const AMBIG = mkSet(['read', 'put', 'cut', 'let', 'set', 'shut', 'hurt', 'cost', 'hit', 'beat']);

  const IRREG_PAST = {
    go: 'went', come: 'came', have: 'had', do: 'did', make: 'made', take: 'took', get: 'got',
    see: 'saw', eat: 'ate', meet: 'met', buy: 'bought', bring: 'brought', think: 'thought',
    feel: 'felt', find: 'found', give: 'gave', say: 'said', tell: 'told', know: 'knew',
    leave: 'left', spend: 'spent', send: 'sent', sit: 'sat', stand: 'stood', sleep: 'slept',
    speak: 'spoke', run: 'ran', swim: 'swam', drink: 'drank', begin: 'began',
    become: 'became', break: 'broke', choose: 'chose', drive: 'drove', fall: 'fell',
    fly: 'flew', forget: 'forgot', grow: 'grew', hear: 'heard', keep: 'kept', lose: 'lost',
    pay: 'paid', ride: 'rode', rise: 'rose', sell: 'sold', sing: 'sang', teach: 'taught',
    understand: 'understood', wear: 'wore', win: 'won', write: 'wrote', wake: 'woke',
    build: 'built', catch: 'caught', fight: 'fought', throw: 'threw'
  };
  function pastOf(w) {
    if (w === 'am' || w === 'is') return 'was';
    if (w === 'are') return 'were';
    if (IRREG_PAST[w]) return IRREG_PAST[w];
    if (AMBIG[w]) return w;
    if (/e$/.test(w)) return w + 'd';
    if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ied';
    if (/^[a-z]*[aeiou][bdgklmnprtvz]$/.test(w) && !/[aeiou]{2}[bdgklmnprtvz]$/.test(w)) {
      return w + w.slice(-1) + 'ed';
    }
    return w + 'ed';
  }
  function sForm(w) {
    if (w === 'have') return 'has';
    if (w === 'be') return 'is';
    if (w === 'do') return 'does';
    if (w === 'go') return 'goes';
    if (/(s|x|z|ch|sh|o)$/.test(w)) return w + 'es';
    if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
    return w + 's';
  }
  const PAST_SET = mkSet(VERB_BASE_WORDS.map(pastOf).concat([
    'was', 'were', 'had', 'did', 'said', 'told', 'thought', 'bought', 'brought', 'caught',
    'taught', 'found', 'felt', 'left', 'met', 'paid', 'sold', 'sent', 'spent', 'stood',
    'understood', 'wore', 'woke', 'won', 'wrote', 'knew', 'grew', 'threw', 'flew', 'drew'
  ]));
  const PRESENT_S = mkSet(VERB_BASE_WORDS.map(sForm));
  /* 과거형으로만 쓰이는 형태(원형과 철자가 다름) — 현재형 판정에서 뺀다 */
  const PAST_ONLY = mkSet(Object.keys(IRREG_PAST).map(k => IRREG_PAST[k]).concat([
    'was', 'were', 'had', 'did'
  ]).filter(w => !BASE[w]));

  /* have/has + 단순 과거 → 과거분사 (틀린 것만) */
  const PARTICIPLE = {
    went: 'gone', saw: 'seen', did: 'done', ate: 'eaten', took: 'taken', gave: 'given',
    wrote: 'written', spoke: 'spoken', broke: 'broken', chose: 'chosen', came: 'come',
    became: 'become', ran: 'run', drank: 'drunk', began: 'begun', forgot: 'forgotten',
    knew: 'known', grew: 'grown', threw: 'thrown', wore: 'worn', rode: 'ridden',
    rose: 'risen', sang: 'sung', swam: 'swum', flew: 'flown', fell: 'fallen', got: 'gotten',
    drove: 'driven', ate: 'eaten', woke: 'woken', won: 'won', met: 'met'
  };
  const PARTICIPLE_SET = mkSet(Object.keys(PARTICIPLE));

  /* 현재형을 써도 되는 동사 — 과거 이야기 속 화자의 생각·감정·평가 */
  const SAFE_PRESENT = mkSet([
    'think', 'guess', 'remember', 'know', 'mean', 'believe', 'feel', 'hope', 'want', 'like',
    'love', 'need', 'seem', 'sound', 'look', 'say', 'wonder', 'wish', 'mind', 'care',
    'prefer', 'enjoy', 'matter'
  ]);
  /* 과거 이야기에서 현재형이면 어색한 서술 동사 */
  const CAUSATIVE = mkSet(['let', 'make', 'makes', 'made', 'help', 'helps', 'helped', 'have', 'has', 'had', 'watch', 'watched', 'see', 'saw', 'hear', 'heard', 'need', 'needs', 'want', 'wants']);
  const PREP_SET = mkSet(['at', 'in', 'on', 'with', 'for', 'to', 'from', 'near', 'around', 'behind', 'under', 'of', 'outside', 'inside', 'about', 'by', 'like', 'than', 'as']);
  const MODAL_BEFORE = mkSet(['can', 'could', 'will', 'would', 'should', 'may', 'might', 'must', 'shall',
    'does', 'did', 'do', 'to', 'is', 'are', 'was', 'were', 'than', 'as', 'whether', 'if']);
  const NARRATIVE = mkSet([
    'go', 'come', 'make', 'take', 'get', 'eat', 'meet', 'buy', 'visit', 'play',
    'watch', 'stay', 'arrive', 'leave', 'spend', 'call', 'decide', 'move', 'start', 'work',
    'study', 'sit', 'stand', 'sleep', 'speak', 'drive', 'walk', 'run', 'see', 'find', 'give',
    'live'
  ]);
  const ADVERBS = mkSet([
    'usually', 'often', 'always', 'sometimes', 'never', 'also', 'really', 'just', 'still',
    'actually', 'only', 'mostly', 'normally', 'already', 'almost', 'even', 'first', 'then',
    'finally', 'suddenly', 'probably', 'maybe', 'certainly', 'definitely', 'quite', 'very',
    'too', 'so', 'much', 'more', 'most', 'not', 'kind', 'sort', 'a', 'bit'
  ]);
  const SUBJ = mkSet([
    'i', 'we', 'they', 'he', 'she', 'it', 'you', 'people', 'children', 'students', 'friends',
    'parents', 'everyone', 'everybody', 'somebody', 'nobody', 'family', 'man', 'woman',
    'person', 'boss', 'wife', 'husband', 'son', 'daughter', 'mother', 'father', 'brother',
    'sister', 'cousin', 'neighbor', 'coworker', 'colleague', 'teacher', 'doctor', 'engineer',
    'customer', 'guest', 'team', 'company', 'government', 'owner', 'staff', 'classmate',
    'everyone', 'nephew', 'niece', 'grandmother', 'grandfather', 'tourist', 'driver'
  ]);
  /* 동사 앞에 오면 정형동사가 아닌 신호 */
  const SKIP_BEFORE = mkSet([
    'to', 'do', 'does', 'did', 'will', 'would', 'can', 'could', 'should', 'may', 'might',
    'must', 'shall', 'not', "don't", "doesn't", "didn't", 'cannot', "can't", "won't",
    "wouldn't", "shouldn't", "couldn't", "i'll", "i'd", "we'll", 'let', "let's", 'please',
    'than', 'as', 'if', 'that', 'who', 'which', 'while', 'because', 'and', 'or', 'but',
    'the', 'a', 'an', 'my', 'your', 'his', 'her', 'our', 'their', 'its', 'this', 'these',
    'those', 'some', 'any', 'no', 'every', 'each', 'another', 'other', 'more', 'most',
    'much', 'many', 'few', 'several', 'two', 'three', 'four', 'five', 'six', 'seven',
    'eight', 'nine', 'ten', 'last', 'next', 'first', 'second', 'one', 'about', 'for',
    'from', 'with', 'without', 'of', 'in', 'on', 'at', 'by', 'into', 'over', 'under',
    'between', 'during', 'after', 'before', 'until', 'like', 'unlike', 'such', 'including'
  ]);

  /* ============================================================
     3. 문장·토큰 유틸
     ============================================================ */
  function splitSents(text) {
    const t = String(text == null ? '' : text).trim();
    if (!t) return [];
    return t.split(/[.!?]+\s*|[;:]\s*|\n+/).map(s => s.trim()).filter(s => s && /[a-z]/i.test(s));
  }
  /* 절 단위 분리 — 시제 일치는 절마다 본다 (and/but/so/접속사·쉼표) */
  function clausesOf(sent) {
    return String(sent == null ? '' : sent)
      .split(/[,;]\s*|\s+(?:and|but|so|because|then|although|though|while|which|who)\s+/i)
      .map(s => s.trim()).filter(s => s && /[a-z]/i.test(s));
  }
  function tokenize(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean);
  }
  function clip(s, n) {
    const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1).trim() + '…' : t;
  }
  function cap(s) {
    const t = String(s == null ? '' : s);
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  }
  function replacePhrase(sent, from, to) {
    const i = String(sent).toLowerCase().indexOf(String(from).toLowerCase());
    if (i === -1) return '';
    return sent.slice(0, i) + to + sent.slice(i + from.length);
  }
  function isVowelSound(w) {
    if (H_VOWEL[w]) return true;
    if (/^[a-z]{1,5}[0-9]+$/.test(w)) return !!LETTER_VOWEL[w[0]];  /* MP3·MRI·USB 같은 약어 */
    if (/^x[-']?/.test(w)) return true;            /* x-ray → an x-ray */
    if (U_CONSONANT[w] || /^one[-']/.test(w) || /^eu/.test(w)) return false;
    return /^[aeiou]/.test(w);
  }
  /* 다음 단어가 명사처럼 보이면 합성명사(concert tickets · sports center)로 보고 건너뛴다 */
  function looksNounish(w) {
    const t = String(w || '');
    if (!t) return false;
    if (PLUR[t] || UNCOUNT[t] || SING[t]) return true;
    if (/(?:tion|ment|ing|ness|ity|ence|ance|ship|ery|ics)$/.test(t)) return true;
    return /s$/.test(t) && t.length > 3 && !BASE[t.slice(0, -1)];
  }

  /* 정형동사(주어가 있는 동사) 찾기 */
  function finiteVerbs(toks) {
    const out = [];
    for (let i = 0; i < toks.length; i++) {
      const w = toks[i];
      /* 조동사·to 부정사 뒤면 정형동사가 아니다 (앞 2칸까지 부사를 건너뛰고 본다) */
      let blocked = false;
      for (let k = i - 1; k >= 0 && k >= i - 3; k--) {
        const t = toks[k];
        if (ADVERBS[t]) continue;
        if (SKIP_BEFORE[t]) blocked = true;
        break;
      }
      if (blocked) continue;
      let form = null;
      if (w === 'is' || w === 'are' || w === 'am' || w === 'has' || w === 'does' || w === 'do') form = 'present';
      else if (w === 'was' || w === 'were' || w === 'had' || w === 'did') form = 'past';
      else if (AMBIG[w]) form = 'both';
      else if (BASE[w] || PRESENT_S[w]) form = 'present';
      else if (PAST_ONLY[w] || PAST_SET[w]) form = 'past';
      if (!form) continue;
      /* 뒤에 과거분사가 오면 현재완료 — 정형동사로 보지 않는다 (have never trusted 포함) */
      if (w === 'have' || w === 'has' || w === 'had') {
        for (let k = 1; k <= 3; k++) {
          const n = toks[i + k];
          if (!n) break;
          if (n === 'been' || PARTICIPLE_SET[n] || /ed$/.test(n)) { form = null; break; }
          if (!ADVERBS[n]) break;
        }
        if (!form) continue;
      }
      /* 주어 찾기: 부사만 건너뛰고 2칸까지 — 대명사·사람명사만 주어로 인정 */
      let subj = null;
      for (let k = i - 1; k >= 0 && k >= i - 3; k--) {
        const t = toks[k];
        if (ADVERBS[t]) continue;
        if (SUBJ[t]) { subj = t; break; }
        break;
      }
      if (!subj) continue;
      out.push({ i: i, verb: w, form: form, subj: subj, next: toks[i + 1] || '' });
    }
    return out;
  }

  /* ============================================================
     4. 문항 맥락 → 요구 시제
     ============================================================ */
  function requiredTense(q) {
    const qq = String((q && q.q) || '').toLowerCase();
    const fn = q && q.fn;
    const sub = q && q.sub;
    let future = /\b(will you|are you going to|do you plan|in the future|next (year|month|week)|someday|your plan)\b/.test(qq);
    if (future) return 'future';
    if (fn === '과거경험' || sub === 'exp') return 'past';
    if (/\b(when you were|used to|in the past|childhood|a time (when|you)|last (year|summer|week|month)|memorable|happened)\b/.test(qq)) return 'past';
    if (fn === '습관/루틴') return 'present';
    return 'present';
  }

  /* ============================================================
     5. 시제 점검
     ============================================================ */
  const PAST_ANCHOR_RE = /\b(yesterday|last night|last week|last month|last year|last summer|last winter|last spring|last fall|last autumn|last weekend|last time|back then|in the past|when i was|when we were|a few days ago|two days ago|three days ago|a week ago|a month ago|a year ago|years ago|months ago|weeks ago|days ago)\b/;
  const YEAR_ANCHOR_RE = /\b(in|since) (19|20)\d\d\b/;
  const PRESENT_MARK_RE = /\b(now|nowadays|these days|usually|always|every|often|sometimes|normally|mostly|currently|still)\b/;

  function sentHasPast(fin) { return fin.some(f => f.form === 'past'); }

  function tenseFindings(orig, ctx) {
    const out = [];
    const sents = splitSents(orig);
    return runTense(sents, orig, ctx, out);
  }
  function runTense(sents, orig, ctx, out) {
    sents.forEach(sent => {
      const low = sent.toLowerCase();
      const toks = tokenize(low);
      if (!toks.length) return;
      const sentFin = finiteVerbs(toks);
      const sentPast = sentHasPast(sentFin);
      const prevAnchored = PAST_ANCHOR_RE.test(
        (sents[sents.indexOf(sent) - 1] || '').toLowerCase());
      const subordinated = /^(when|if|because|since|after|before|while|although|though|until|unless)\b/.test(low) ||
        /\b(when|if|because|since|after|before|while|although|though|until|unless) i\b/.test(low);
      const compareAgo = /\b(than|as)\b[^.]{0,16}\b(ago|last (year|month|week|summer|winter))\b/.test(low);

      /* T1b — 시간 종속절이 과거인데 주절이 현재형 (When I was a child, I live in …) */
      const mSub = low.match(/^(when|while|before|after)\s+([^,]+),\s*(.+)$/);
      if (mSub) {
        const c1 = finiteVerbs(tokenize(mSub[2]));
        const c2 = finiteVerbs(tokenize(mSub[3]));
        const c1past = c1.some(f => f.form === 'past');
        const c2pres = c2.filter(f => f.form === 'present' &&
          NARRATIVE[f.verb] && !SAFE_PRESENT[f.verb]);
        if (c1past && c2pres.length && !PRESENT_MARK_RE.test(low)) {
          const f = c2pres[0];
          const base = baseOfS(f.verb) || f.verb;
          const to = pastOf(base) || pastOf(f.verb);
          out.push({
            type: 'tense', rule: 'T1b', sev: 'high',
            quote: clip(f.subj + ' ' + f.verb, 60),
            fix: clip(f.subj + ' ' + to, 60),
            msg: `앞 절(${mSub[1]} … ${mSub[2]})이 과거인데 이 절은 현재형(${f.verb})입니다 — ${to}로 맞추세요.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, f.subj + ' ' + f.verb, f.subj + ' ' + to), 110)
          });
        }
      }

      /* 절 단위로 나눠 본다 — "When I was a child, I live in …"의 뒷절을 놓치지 않으려고 */
      clausesOf(sent).forEach(cl => {
        const clow = cl.toLowerCase();
        const ctoks = tokenize(clow);
        if (!ctoks.length) return;
        const fin = finiteVerbs(ctoks);
        const anchor = PAST_ANCHOR_RE.test(clow) || YEAR_ANCHOR_RE.test(clow);
        const pastF = fin.filter(f => f.form === 'past' || f.form === 'both');
        const presF = fin.filter(f => f.form === 'present' &&
          !SAFE_PRESENT[f.verb] && !SAFE_PRESENT[baseOfS(f.verb)]);

        /* T1 — 과거 시점 표현 + 현재형 동사만 있는 절 */
        if (anchor && presF.length && !pastF.length && !compareAgo) {
          const f = presF[0];
          const base = baseOfS(f.verb) || f.verb;
          const to = pastOf(base) || pastOf(f.verb);
          out.push({
            type: 'tense', rule: 'T1', sev: 'high',
            quote: clip(f.subj + ' ' + f.verb, 60),
            fix: clip(f.subj + ' ' + to, 60),
            msg: `과거 시점(${anchorWord(clow)})인데 동사가 현재형(${f.verb})입니다 — ${to}로 쓰세요.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, f.subj + ' ' + f.verb, f.subj + ' ' + to), 110)
          });
        }

        /* T4 — 한 문장 안에서 과거 → 현재로 튼 경우만 (확신이 높을 때만, mid) */
        if (ctx.narrative && sentPast && !anchor && !subordinated &&
            !PRESENT_MARK_RE.test(low) && out.filter(o => o.rule === 'T4').length < 1) {
          const f = presF.filter(x => (x.subj === 'i' || x.subj === 'we') &&
            NARRATIVE[x.verb] && !PARTICIPLE_SET[x.next] && x.next !== 'been')[0];
          if (f && !pastF.length) {
            const base = baseOfS(f.verb) || f.verb;
            const to = pastOf(base) || pastOf(f.verb);
            out.push({
              type: 'tense', rule: 'T4', sev: 'mid',
              quote: clip(f.subj + ' ' + f.verb, 60),
              fix: clip(f.subj + ' ' + to, 60),
              msg: `한 문장 안에서 과거와 현재가 섮였습니다 — 대개 ${to}로 맞춥니다.`,
              sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, f.subj + ' ' + f.verb, f.subj + ' ' + to), 110)
            });
          }
        }
      });

      /* T2 — did/didn't/doesn't + 과거형 */
      low.replace(/\b(did|didn't|did not|doesn't|does not|don't|do not)\s+([a-z']+)/g, (mDid, aux, bad) => {
        if (!bad || !(PAST_SET[bad] || bad === 'was' || bad === 'were') || AMBIG[bad]) return mDid;
        const to = baseOfPast(bad);
        if (!to) return mDid;
        out.push({
          type: 'tense', rule: 'T2', sev: 'high',
          quote: clip(aux + ' ' + bad, 40),
          fix: clip(aux + ' ' + to, 40),
          msg: `did/didn't 뒤에는 동사원형을 씁니다 — ${bad} → ${to}.`,
          sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, mDid, aux + ' ' + to), 110)
        });
        return mDid;
      });

      /* T3 — have/has + 단순 과거 (과거분사가 따로 있는 동사만). 관계절 속 have는 제외 */
      low.replace(/\b(have|has|haven't|hasn't)\s+([a-z']+)/g, (mHv, aux, bad) => {
        if (!PARTICIPLE[bad] || PARTICIPLE[bad] === bad) return mHv;
        if (/\b[a-z]+\s+(i|we|you|they|he|she)\s*$/.test(low.slice(0, low.indexOf(mHv)))) return mHv;  /* the memory I have came */
        const to = PARTICIPLE[bad];
        out.push({
          type: 'tense', rule: 'T3', sev: 'high',
          quote: clip(aux + ' ' + bad, 40),
          fix: clip(aux + ' ' + to, 40),
          msg: `현재완료에는 과거분사를 씁니다 — ${aux} ${bad} → ${aux} ${to}.`,
          sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, mHv, aux + ' ' + to), 110)
        });
        return mHv;
      });
    });

    /* T5 — 미래 계획 문항인데 미래 표현이 없음 (감점 없이 조언만) */
    if (ctx.required === 'future') {
      const low = ' ' + String(orig).toLowerCase() + ' ';
      const fut = /\b(will|going to|gonna|plan to|planning to|would like to|hope to|intend to|next (year|month|week|summer))\b/.test(low);
      if (!fut) {
        ctx.hints = ctx.hints || [];
        ctx.hints.push('미래 계획을 묻는 문항인데 will / be going to / plan to 표현이 없습니다 — “I\'m going to …”, “I will …”로 계획을 밝히세요.');
      }
    }

    /* 같은 문장에서 두 번 잡히지 않게 */
    return dedupe(out);
  }
  function anchorWord(low) {
    const m = low.match(PAST_ANCHOR_RE) || low.match(/in (19|20)\d\d/);
    return m ? m[0] : '과거';
  }
  function baseOfPast(p) {
    for (const k in IRREG_PAST) if (IRREG_PAST[k] === p) return k;
    if (/ied$/.test(p)) return p.slice(0, -3) + 'y';
    if (/ed$/.test(p)) {
      const stem = p.slice(0, -2);
      if (BASE[stem]) return stem;
      if (BASE[stem.slice(0, -1)] && stem.slice(-1) === stem.slice(-2, -1)) return stem.slice(0, -1);
      return stem;
    }
    return '';
  }

  /* ============================================================
     6. 관사 점검 (a / an / the)
     ============================================================ */
  function articleFindings(orig) {
    const out = [];
    splitSents(orig).forEach(sent => {
      const low = sent.toLowerCase();

      /* A1 · a + 모음소리 */
      low.replace(/\ba\s+([a-z][a-z0-9'-]*)/g, (m, w, idx) => {
        if (isVowelSound(w)) {
          out.push({
            type: 'article', rule: 'A1', sev: 'high',
            quote: 'a ' + w, fix: 'an ' + w,
            msg: `모음 소리 앞에는 an을 씁니다 — a ${w} → an ${w}.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, 'a ' + w, 'an ' + w), 110)
          });
        }
        return m;
      });

      /* A2 · an + 자음소리 */
      low.replace(/\ban\s+([a-z][a-z0-9'-]*)/g, (m, w) => {
        if (!isVowelSound(w)) {
          out.push({
            type: 'article', rule: 'A2', sev: 'high',
            quote: 'an ' + w, fix: 'a ' + w,
            msg: `자음 소리 앞에는 a를 씁니다 — an ${w} → a ${w}.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, 'an ' + w, 'a ' + w), 110)
          });
        }
        return m;
      });

      /* A3 · go/come/walk … to + 관사 없는 단수가산명사 */
      low.replace(/\b(go|goes|going|went|come|comes|came|coming|walk|walks|walked|drive|drove|head|headed|move|moved|get|got|return|returned|travel|traveled|run|ran)\s+to\s+([a-z][a-z'-]*)/g,
        (m, v, w) => {
          if (!SING[w] || BARE_GO[w]) return m;
          const nextW = (low.slice(low.indexOf(m) + m.length).match(/^\s+([a-z][a-z'-]*)/) || [])[1] || '';
          if (looksNounish(nextW)) return m;  /* stadium shows 처럼 합성명사 */
          const art = THE_PLACES[w] ? 'the' : 'a';
          out.push({
            type: 'article', rule: 'A3', sev: 'high',
            quote: v + ' to ' + w, fix: v + ' to ' + art + ' ' + w,
            msg: `가산 단수명사 앞에 관사가 빠졌습니다 — ${v} to ${w} → ${v} to ${art} ${w}.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, 'to ' + w, 'to ' + art + ' ' + w), 110)
          });
          return m;
        });

      /* A4 · have + 관사 없는 단수가산명사 (동사원형과 겹치는 단어는 제외: have run) */
      low.replace(/\b(have|has|had)\s+([a-z][a-z'-]*)/g, (m, v, w) => {
        if (!SING[w] || BARE_HAVE[w] || UNCOUNT[w] || BASE[w]) return m;
        out.push({
          type: 'article', rule: 'A4', sev: 'mid',
          quote: v + ' ' + w, fix: v + ' a ' + w,
          msg: `가산 단수명사에는 관사가 필요합니다 — ${v} ${w} → ${v} a ${w}.`,
          sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, v + ' ' + w, v + ' a ' + w), 110)
        });
        return m;
      });
      /* A5 · be동사 + 형용사 + 관사 없는 단수가산명사 (It is good movie) */
      low.replace(/\b(is|was|are|were|am)\s+(a |an |the )?(very |really |so |quite |pretty |super |too |kind of |a bit )?(good|nice|great|bad|big|small|large|new|old|fun|funny|interesting|famous|popular|beautiful|favorite|favourite|quiet|noisy|busy|clean|dirty|expensive|cheap|lovely|wonderful|terrible|amazing|huge|tiny|modern|traditional|boring|exciting|cozy|spacious|crowded|convenient|comfortable|delicious|friendly|hard|easy|simple|useful)\s+([a-z][a-z'-]*)/g,
        (m, be, art0, adv0, adj, w) => {
          if (art0 || !SING[w] || UNCOUNT[w]) return m;
          const adv = adv0 || '';
          const art = isVowelSound(adj) ? 'an' : 'a';
          out.push({
            type: 'article', rule: 'A5', sev: 'high',
            quote: clip(be + ' ' + adv + adj + ' ' + w, 60),
            fix: be + ' ' + art + ' ' + adv + adj + ' ' + w,
            msg: `형용사가 붙은 가산 단수명사에도 관사가 필요합니다 — ${be} ${adv}${adj} ${w} → ${be} ${art} ${adv}${adj} ${w}.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, adj + ' ' + w, art + ' ' + adj + ' ' + w), 110)
          });
          return m;
        });

      /* A6 · be동사 + 직업 (She is teacher) */
      low.replace(/\b(is|was|am|are|were)\s+(teacher|student|doctor|nurse|engineer|driver|worker|manager|professor|lawyer|singer|actor|writer|designer|developer|programmer|accountant|soldier|officer|farmer|chef|cook|barista|dentist|pilot|scientist|researcher|employee|owner|businessman|freelancer|intern|volunteer)\b/g,
        (m, be, w) => {
          const art = isVowelSound(w) ? 'an' : 'a';
          out.push({
            type: 'article', rule: 'A6', sev: 'high',
            quote: clip(be + ' ' + w, 40), fix: be + ' ' + art + ' ' + w,
            msg: `직업을 말할 때는 관사가 필요합니다 — ${be} ${w} → ${be} ${art} ${w}.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, be + ' ' + w, be + ' ' + art + ' ' + w), 110)
          });
          return m;
        });

      /* A10 · 타동사 + 관사 없는 단수가산명사 (met friend / bought book / took bus) */
      low.replace(/\b(met|meet|meets|bought|buy|buys|watched|watch|watches|saw|see|sees|visited|visit|visits|read|reads|ate|eat|eats|cooked|cooks|ordered|orders|received|receives|found|finds|took|takes|rented|rents|sold|sells|borrowed|borrows|cleaned|cleans|opened|opens|closed|closes|repaired|repairs|delivered|delivers|mailed|mails|use|uses|print|prints|printed|send|sends|upload|uploads|download|downloads|share|shares|save|saves|waste|wastes)\s+([a-z][a-z'-]*)/g,
        (m, v, w) => {
          if (!SING[w] || UNCOUNT[w] || BASE[w] || A10_BARE[w]) return m;
          const beforeToks = low.slice(0, low.indexOf(m)).trim().split(/\s+/);
          const prevW = beforeToks[beforeToks.length - 1] || '';
          if (/^(the|a|an|this|that|my|your|his|her|our|their|its|one)$/.test(prevW)) return m;  /* the closed door */
          const nextW = (low.slice(low.indexOf(m) + m.length).match(/^\s+([a-z][a-z'-]*)/) || [])[1] || '';
          if (looksNounish(nextW)) return m;  /* concert tickets 처럼 합성명사 */
          const vehicle = /^(bus|subway|train|taxi)$/.test(w);
          const art = vehicle ? 'the' : (isVowelSound(w) ? 'an' : 'a');
          out.push({
            type: 'article', rule: 'A10', sev: 'high',
            quote: v + ' ' + w, fix: v + ' ' + art + ' ' + w,
            msg: `가산 단수명사 앞에 관사가 빠졌습니다 — ${v} ${w} → ${v} ${art} ${w}.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, v + ' ' + w, v + ' ' + art + ' ' + w), 110)
          });
          return m;
        });

      /* A7 · 장소 전치사 + 관사 없는 단수가산명사 (at cafe / in park) */
      low.replace(/\b(at|in|to|near|inside|outside)\s+([a-z][a-z'-]*)/g, (m, p, w) => {
        if (!SING[w] || !THE_PLACES[w] || BARE_PREP[w] || UNCOUNT[w] || BASE[w]) return m;
        /* to + 동사원형("a place to walk")은 관사 문제가 아니다 */
        if (p === 'to' && BASE[w]) return m;
        const nextW = (low.slice(low.indexOf(m) + m.length).match(/^\s+([a-z][a-z'-]*)/) || [])[1] || '';
        if (looksNounish(nextW)) return m;  /* stadium concerts 처럼 합성명사 */
        const art = (p === 'at' || p === 'in' || p === 'to') ? 'the' : 'a';
        out.push({
          type: 'article', rule: 'A7', sev: 'mid',
          quote: p + ' ' + w, fix: p + ' ' + art + ' ' + w,
          msg: `가산 단수명사 앞에 관사가 빠졌습니다 — ${p} ${w} → ${p} ${art} ${w}.`,
          sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, p + ' ' + w, p + ' ' + art + ' ' + w), 110)
        });
        return m;
      });

      /* A8 · 최상급 앞 the 누락 (It is best place) */
      low.replace(/\b(is|was|are|were|like|love|enjoy|visit|visited|go to|went to)\s+(best|worst|biggest|largest|nicest|greatest)\s+([a-z][a-z'-]*)/g,
        (m, v, sup, w) => {
          if (!SING[w] || PLUR[w]) return m;
          out.push({
            type: 'article', rule: 'A8', sev: 'mid',
            quote: clip(v + ' ' + sup + ' ' + w, 60),
            fix: v + ' the ' + sup + ' ' + w,
            msg: `최상급 앞에는 the를 씁니다 — ${v} ${sup} ${w} → ${v} the ${sup} ${w}.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, v + ' ' + sup, v + ' the ' + sup), 110)
          });
          return m;
        });

      /* A9 · 굳어진 표현 (관용구) */
      FIXED_ART.forEach(rule => {
        const mm = low.match(rule.re);
        if (mm) {
          out.push({
            type: 'article', rule: 'A9', sev: 'high',
            quote: mm[0], fix: rule.fix(mm),
            msg: rule.msg(mm),
            sent: clip(sent, 120),
            sentFix: clip(replacePhrase(sent, mm[0], rule.fix(mm)), 110)
          });
        }
      });
    });
    return dedupe(out);
  }

  const FIXED_ART = [
    { re: /\bin\s+(morning|afternoon|evening)\b/, fix: m => 'in the ' + m[1],
      msg: m => `시간대에는 the를 씁니다 — ${m[0]} → in the ${m[1]}.` },
    { re: /\bon weekend\b(?!\s+[a-z])/, fix: () => 'on the weekend',
      msg: m => '주말은 on the weekend(미국식) 또는 on weekends로 씁니다.' },
    { re: /\bin\s+internet\b/, fix: () => 'on the Internet',
      msg: m => 'internet은 on the Internet으로 씁니다.' },
    { re: /\bon\s+internet\b/, fix: () => 'on the Internet',
      msg: m => 'internet 앞에는 the가 필요합니다 — on internet → on the Internet.' },
    { re: /\bplay\s+(piano|guitar|violin|drums|flute|cello|trumpet)\b/, fix: m => 'play the ' + m[0].split(/\s+/)[1],
      msg: m => `악기를 연주할 때는 the를 씁니다 — ${m[0]} → play the ${m[0].split(/\s+/)[1]}.` },
    { re: /\bfor\s+first\s+time\b/, fix: () => 'for the first time',
      msg: () => 'for first time → for the first time.' },
    { re: /\bat\s+same\s+time\b/, fix: () => 'at the same time',
      msg: () => 'at same time → at the same time.' },
    { re: /\bin\s+end\b/, fix: () => 'in the end',
      msg: () => 'in end → in the end.' },
    { re: /\btake\s+(bus|subway|train|taxi)\b/, fix: m => 'take the ' + m[0].split(/\s+/)[1],
      msg: m => `교통수단은 take the ${m[0].split(/\s+/)[1]}로 씁니다.` },
    { re: /\bin\s+night\b/, fix: () => 'at night',
      msg: () => '밤은 at night로 씁니다 (in night ✗).' },
    { re: /\bwatch\s+movie\b/, fix: () => 'watch a movie',
      msg: () => 'watch movie → watch a movie (또는 watch movies).' }
  ];

  /* ============================================================
     7. 단수/복수 점검
     ============================================================ */
  const NUM_WORDS = 'two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen twenty thirty forty fifty hundred thousand';  const QUANT_RE = new RegExp('\\b(' + NUM_WORDS.split(' ').join('|') + '|many|several|few|both|various|a few|a couple of|couple of|a lot of|lots of|plenty of)\\s+([a-z][a-z\'-]*)', 'g');

  /* 수량 표현 뒤에서도 단수인 채로 쓰는 명사 (a lot of room 같은 것) */
  const MASS_AMBIG = mkSet(['room', 'space', 'time', 'work', 'food', 'water', 'money', 'paper',
    'glass', 'exercise', 'experience', 'sleep', 'fun', 'help', 'coffee', 'tea', 'soup', 'cake']);

  function pluralFindings(orig) {
    const out = [];
    splitSents(orig).forEach(sent => {
      const low = sent.toLowerCase();

      /* P1 · 수량사 + 단수명사 (two book / many friend / several year) */
      low.replace(QUANT_RE, (m, q, w) => {
        if (!SING[w] || UNCOUNT[w]) return m;
        /* a lot of room / plenty of space — 수량 표현 + 불가산 뜻으로 쓰는 명사 */
        if (MASS_AMBIG[w] && !/^\d+$/.test(q) && ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'].indexOf(q) === -1) return m;
        const nextW = (low.slice(low.indexOf(m) + m.length).match(/^\s+([a-z][a-z'-]*)/) || [])[1] || '';
        if (looksNounish(nextW)) return m;  /* many subway lines 처럼 합성명사 */
        if (BASE[w] && !/^\d+$/.test(q) && ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'].indexOf(q) === -1) return m;
        const pl = pluralOf(w);
        out.push({
          type: 'plural', rule: 'P1', sev: 'high',
          quote: q + ' ' + w, fix: q + ' ' + pl,
          msg: `수량 표현 뒤에는 복수명사를 씁니다 — ${q} ${w} → ${q} ${pl}.`,
          sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, q + ' ' + w, q + ' ' + pl), 110)
        });
        return m;
      });

      /* P2 · a/an/each/every + 복수명사 (a friends / every days) */
      low.replace(/\b(a|an|each|every)\s+([a-z][a-z'-]*)/g, (m, det, w) => {
        if (!PLUR[w]) return m;
        const nextW = (low.slice(low.indexOf(m) + m.length).match(/^\s+([a-z][a-z'-]*)/) || [])[1] || '';
        if (looksNounish(nextW)) return m;  /* a sports center 처럼 형용사처럼 쓰인 복수형 */
        const sg = PLUR[w] === 'plural' ? (w === 'people' ? 'person' : w.replace(/s$/, '')) : PLUR[w];
        out.push({
          type: 'plural', rule: 'P2', sev: 'high',
          quote: det + ' ' + w, fix: (det === 'a' || det === 'an' ? 'a ' : det + ' ') + sg,
          msg: `${det} 뒤에는 단수명사를 씁니다 — ${det} ${w} → ${det} ${sg}.`,
          sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, det + ' ' + w, (det === 'a' || det === 'an' ? 'a ' : det + ' ') + sg), 110)
        });
        return m;
      });

      /* P3 · these/those + 단수명사 (these book) */
      low.replace(/\b(these|those)\s+([a-z][a-z'-]*)/g, (m, det, w) => {
        if (!SING[w]) return m;
        const pl = pluralOf(w);
        out.push({
          type: 'plural', rule: 'P3', sev: 'high',
          quote: det + ' ' + w, fix: det + ' ' + pl,
          msg: `${det} 뒤에는 복수명사를 씁니다 — ${det} ${w} → ${det} ${pl}.`,
          sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, det + ' ' + w, det + ' ' + pl), 110)
        });
        return m;
      });

      /* P4 · there is/was + 복수 (there is many people) */
      const mThere = low.match(/\bthere\s+(is|was)\s+([a-z][a-z'-]*)/);
      if (mThere) {
        const w = mThere[2];
        const quant = /^(many|several|some|a lot of|lots of|two|three|four|five|few)$/.test(w);
        if (PLUR[w] || quant) {
          const to = mThere[1] === 'was' ? 'were' : 'are';
          out.push({
            type: 'plural', rule: 'P4', sev: 'high',
            quote: clip('there ' + mThere[1] + ' ' + w, 50),
            fix: 'there ' + to + (quant ? ' ' + w : ' ' + w),
            msg: `뒤에 복수가 오면 there ${to}를 씁니다 — there ${mThere[1]} ${w} → there ${to} ${w}.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, 'there ' + mThere[1], 'there ' + to), 110)
          });
        }
      }

      /* P5 · 주어-동사 수일치 — 복수 주어 + 단수 동사 */
      const mAgr = low.match(/\b(people|children|men|women|students|friends|parents|they|we|classmates|coworkers|neighbors|customers|guests|tourists)\s+(is|was|has|does|goes|plays|likes|wants|needs|makes|takes|lives|works|studies|watches|eats|comes|sees|feels|thinks|knows|gets|buys|says|uses|helps|visits|starts|tries|looks|seems|speaks|teaches|reads|writes|runs|swims|walks|wakes|stays|spends|calls|asks|enjoys|prefers|keeps|finds|gives|tells|brings|drinks|sings|sits|stands|sleeps|drives|begins|becomes|breaks|chooses|grows|hears|loses|pays|puts|rides|sells|understands|wins)\b/);
      if (mAgr) {
        const v = mAgr[2];
        const to = v === 'is' ? 'are' : v === 'was' ? 'were' : v === 'has' ? 'have' : v === 'does' ? 'do' : v === 'goes' ? 'go' : baseOfS(v);
        if (to) {
          out.push({
            type: 'plural', rule: 'P5', sev: 'high',
            quote: clip(mAgr[1] + ' ' + v, 40), fix: mAgr[1] + ' ' + to,
            msg: `복수 주어에는 복수 동사를 씁니다 — ${mAgr[1]} ${v} → ${mAgr[1]} ${to}.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, mAgr[1] + ' ' + v, mAgr[1] + ' ' + to), 110)
          });
        }
      }

      /* P6 · he/she/it + 동사원형 (he go) */
      const mHe = low.match(/\b(he|she|it)\s+([a-z][a-z'-]*)/);
      if (mHe && BASE[mHe[2]] && !AMBIG[mHe[2]]) {
        const beforeArr = low.slice(0, low.indexOf(mHe[0])).trim().split(/\s+/);
        const prevWord = beforeArr[beforeArr.length - 1] || '';
        if (PREP_SET[prevWord] || CAUSATIVE[prevWord]) return;  /* outside it / heard my father make */
        if (!CAUSATIVE[prevWord] && !/\b(does|did|will|would|can|could|should|may|might|must|to)\s*$/.test(low.slice(0, low.indexOf(mHe[0])))) {
          const to = sForm(mHe[2]);
          out.push({
            type: 'plural', rule: 'P6', sev: 'high',
            quote: clip(mHe[1] + ' ' + mHe[2], 40), fix: mHe[1] + ' ' + to,
            msg: `3인칭 단수 주어에는 동사에 -s를 붙입니다 — ${mHe[1]} ${mHe[2]} → ${mHe[1]} ${to}.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, mHe[1] + ' ' + mHe[2], mHe[1] + ' ' + to), 110)
          });
        }
      }

      /* P7 · I/we/they + 동사 -s (I goes / they likes) */
      const mI = low.match(/\b(i|we|they|you)\s+([a-z][a-z'-]*)/);
      if (mI && PRESENT_S[mI[2]]) {
        const to = baseOfS(mI[2]);
        if (to) {
          out.push({
            type: 'plural', rule: 'P7', sev: 'high',
            quote: clip(mI[1] + ' ' + mI[2], 40), fix: mI[1] + ' ' + to,
            msg: `I/we/they 뒤에는 동사원형을 씁니다 — ${mI[1]} ${mI[2]} → ${mI[1]} ${to}.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, mI[1] + ' ' + mI[2], mI[1] + ' ' + to), 110)
          });
        }
      }

      /* P8 · one of the best + 단수명사 (one of the best movie) */
      const mOne = low.match(/\bone of (?:the |my |our |his |her |their )?(?:(?:best|worst|biggest|largest|greatest|nicest|most [a-z]+|favorite|favourite)\s+)?([a-z][a-z'-]*)/);
      if (mOne && SING[mOne[1]] && !UNCOUNT[mOne[1]]) {
        const pl = pluralOf(mOne[1]);
        out.push({
          type: 'plural', rule: 'P8', sev: 'high',
          quote: clip(mOne[0], 60), fix: clip(mOne[0].replace(new RegExp('\\b' + mOne[1] + '$'), pl), 60),
          msg: `one of 뒤에는 복수명사를 씁니다 — ${mOne[0]} → ${mOne[0].replace(new RegExp('\\b' + mOne[1] + '$'), pl)}.`,
          sent: clip(sent, 120),
          sentFix: clip(replacePhrase(sent, mOne[0], mOne[0].replace(new RegExp('\\b' + mOne[1] + '$'), pl)), 110)
        });
      }

      /* P9 · 불가산명사에 -s (informations / advices) */
      low.replace(/\b([a-z]+)\b/g, (m, w) => {
        if (UNCOUNT_PLURAL[w]) {
          const sg = w === 'works' ? 'work' : w.replace(/es$|s$/, '');
          out.push({
            type: 'plural', rule: 'P9', sev: 'high',
            quote: w, fix: sg,
            msg: `${sg}는 불가산명사라 -s를 붙이지 않습니다 — ${w} → ${sg}.`,
            sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, w, sg), 110)
          });
        }
        return m;
      });

      /* P10 · two person → two people */
      const mPerson = low.match(/\b(two|three|four|five|many|several|a few)\s+person\b/);
      if (mPerson) {
        const q = mPerson[1];
        out.push({
          type: 'plural', rule: 'P10', sev: 'high',
          quote: q + ' person', fix: q + ' people',
          msg: `person의 복수는 people입니다 — ${q} person → ${q} people.`,
          sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, q + ' person', q + ' people'), 110)
        });
      }

      /* P11 · 단수 주어 + 동사원형 (my brother go / the company make) */
      const mSng = low.match(/\b(my|his|her|the|our|their|your|this)\s+(brother|sister|father|mother|son|daughter|friend|wife|husband|boss|teacher|doctor|neighbor|cousin|child|kid|manager|coworker|classmate|company|team|school|store|shop|owner|landlord|driver)\s+([a-z][a-z'-]*)/);
      if (mSng && BASE[mSng[3]] && !AMBIG[mSng[3]]) {
        const beforeArr = low.slice(0, low.indexOf(mSng[0])).trim().split(/\s+/);
        const prevW = beforeArr[beforeArr.length - 1] || '';
        if (MODAL_BEFORE[prevW] || CAUSATIVE[prevW]) return;  /* can my brother go / heard my father make */
        const to = sForm(mSng[3]);
        out.push({
          type: 'plural', rule: 'P11', sev: 'high',
          quote: clip(mSng[2] + ' ' + mSng[3], 40), fix: mSng[2] + ' ' + to,
          msg: `단수 주어에는 동사에 -s를 붙입니다 — ${mSng[2]} ${mSng[3]} → ${mSng[2]} ${to}.`,
          sent: clip(sent, 120), sentFix: clip(replacePhrase(sent, mSng[2] + ' ' + mSng[3], mSng[2] + ' ' + to), 110)
        });
      }
    });
    return dedupe(out);
  }
  function baseOfS(v) {
    if (v === 'is') return 'are';
    if (/ies$/.test(v)) return v.slice(0, -3) + 'y';
    if (/es$/.test(v)) {
      const stem = v.slice(0, -2);
      if (BASE[stem]) return stem;
      if (BASE[v.slice(0, -1)]) return v.slice(0, -1);
    }
    if (/s$/.test(v) && BASE[v.slice(0, -1)]) return v.slice(0, -1);
    return BASE[v] ? v : '';
  }

  /* ============================================================
     8. 묶기
     ============================================================ */
  function dedupe(list) {
    const seen = Object.create(null);
    const uniq = [];
    list.forEach(f => {
      const k = f.type + '|' + (f.quote || '').toLowerCase() + '|' + (f.fix || '').toLowerCase();
      if (seen[k]) return;
      seen[k] = 1;
      uniq.push(f);
    });
    /* 같은 문장에서 짧은 인용이 긴 인용에 포함되면(중복 지적) 긴 쪽만 남긴다 */
    return uniq.filter(a => !uniq.some(b => b !== a && b.type === a.type && b.sent === a.sent &&
      b.quote.toLowerCase() !== a.quote.toLowerCase() &&
      b.quote.toLowerCase().indexOf(a.quote.toLowerCase()) !== -1 &&
      (b.sev === 'high' || a.sev !== 'high')));
  }

  const TYPE_LABEL = { tense: '시제', article: '관사', plural: '단수/복수' };
  const PTS = { high: 3, mid: 1.5 };

  /**
   * @param {string} text 답변 텍스트
   * @param {object} [q]   문항(q.fn·q.q·q.sub) — 시제 맥락 판정용
   * @returns {{counts:object, findings:Array, penalty:number, notes:string[], requiredTense:string, hints:string[]}}
   */
  function check(text, q) {
    const t = String(text == null ? '' : text);
    const words = tokenize(t).length;
    const ctx = { required: requiredTense(q), hints: [],
      narrative: !!(q && (q.fn === '과거경험' || q.sub === 'exp')) };
    const res = { counts: { tense: 0, article: 0, plural: 0, total: 0 }, findings: [],
      penalty: 0, notes: [], requiredTense: ctx.required, hints: [] };
    if (words < 3) return res;

    let all = [];
    all = all.concat(tenseFindings(t, ctx));
    all = all.concat(articleFindings(t));
    all = all.concat(pluralFindings(t));
    all = dedupe(all);

    /* 같은 유형은 최대 4건까지 보여주고, 감점도 4건까지만 센다 */
    const shown = { tense: [], article: [], plural: [] };
    all.forEach(f => {
      if (shown[f.type].length >= 4) return;
      shown[f.type].push(f);
    });
    const findings = [].concat(shown.tense, shown.article, shown.plural);
    res.findings = findings;
    res.counts.tense = all.filter(f => f.type === 'tense').length;
    res.counts.article = all.filter(f => f.type === 'article').length;
    res.counts.plural = all.filter(f => f.type === 'plural').length;
    res.counts.total = res.counts.tense + res.counts.article + res.counts.plural;

    /* 감점 — 정확성(acc)에서만, 최대 12점 (발화량·과제 점수는 건드리지 않는다) */
    let pen = 0;
    findings.forEach(f => { pen += (PTS[f.sev] || 2); });
    res.penalty = Math.min(12, Math.round(pen));

    /* 진단 문구 (문항별 카드·즉시 진단에 그대로 붙는다) */
    ['tense', 'article', 'plural'].forEach(k => {
      const arr = shown[k];
      if (!arr.length) return;
      const first = arr[0];
      res.notes.push(`${TYPE_LABEL[k]} ${res.counts[k]}건 — "${first.quote}" → "${first.fix}"${arr.length > 1 ? ' 외 ' + (res.counts[k] - 1) + '건' : ''}`);
    });
    res.hints = ctx.hints;
    if (ctx.hints.length) ctx.hints.forEach(h => res.notes.push(h));
    return res;
  }

  return {
    check: check,
    /* 테스트용 내부 노출 */
    _internal: {
      SING: SING, PLUR: PLUR, UNCOUNT: UNCOUNT, pluralOf: pluralOf, pastOf: pastOf,
      sForm: sForm, finiteVerbs: finiteVerbs, tokenize: tokenize, splitSents: splitSents,
      requiredTense: requiredTense, TYPE_LABEL: TYPE_LABEL
    }
  };
}));
