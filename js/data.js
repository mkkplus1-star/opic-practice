/* ============================================================
   OPIc 실전 모의고사 · 등급별 분석 연습기
   문항: 사용자 제공 기출 정리(135) + 응시 후기·기출 정리글로 확인한 기출(175) + 실제 1번 고정 문항(1)
   구성: 목표 등급 기준(IL 포함 6단계) · 실제 시험 6파트 Background Survey ·
        주제 매칭 출제용 TOPIC_FALLBACK · 과제 유형별 등급 표현 · 질문 DB
   ============================================================ */

/* ---------- 목표 등급 기준 (ACTFL / OPIc 공개 기술 기준 요약) ----------
   IL: 일상 소재를 짧은 문장 3~4개로 답하는 단계.
   NH: 단어·외운 표현 수준. 결과 화면에서 'NH~IL' 구간으로만 표시한다. */
const GRADES = [
  {
    id: 'NH',
    label: 'NH',
    sub: 'Novice High · 초급 상',
    words: 15,
    wpm: 40,
    sentences: 2,
    desc: '외운 표현과 짧은 문장 한두 개로 답한다. 단어만 나열하면 여기서 멈춘다.',
    req: [
      '질문의 핵심 단어를 골라 15~20단어로 답한다',
      '외운 문장 1~2개(I like …, It is …)로 완전한 문장을 만든다',
      'Yes/No 뒤에 이유 한 문장을 더 붙인다',
      '모르면 Well, I am not sure, but … 로 시작해 아는 것만 말한다'
    ],
    warn: '단어만 나열하거나(Yes. Good. Very nice.) 침묵하면 NH다. 문장 하나를 끝까지 만드는 것이 목표.'
  },
  {
    id: 'IL',
    label: 'IL',
    sub: 'Intermediate Low · 중하',
    words: 30,
    wpm: 55,
    sentences: 3,
    desc: '익숙한 소재라면 짧은 문장 3~4개로 답한다. 질문마다 한 문장에서 멈추면 여기에 머문다.',
    req: [
      '질문 하나에 완전한 문장 3문장 이상으로 답한다 (30초 분량)',
      '한 문장 뒤에 and / because / so 로 문장을 하나씩 더 붙인다',
      '현재 시제는 현재로, 경험은 과거로 — 한 답변 안에서 섞지 않는다',
      '외운 표현 2개(There is …, I usually …)를 자연스럽게 붙인다'
    ],
    warn: '단어만 나열하면 NH, 질문마다 한 문장으로 끝내면 IL에서 올라가지 못한다.'
  },
  {
    id: 'IM1',
    label: 'IM1',
    sub: 'Intermediate Mid 1',
    words: 40,
    wpm: 70,
    sentences: 4,
    desc: '문장으로 답할 수 있지만 주제가 넓어지면 끊긴다.',
    req: [
      '질문 하나에 4~5문장으로 답한다',
      '현재 시제 중심의 짧은 문장을 정확히 만든다',
      '외운 표현 2~3개를 자연스럽게 붙인다',
      '말이 막혀도 침묵 대신 필러(well, you know)를 쓴다'
    ],
    warn: '한 단어·한 문장으로 끝내거나, 질문과 상관없는 암기 답변을 그대로 쓰면 IM1에 머문다.'
  },
  {
    id: 'IM2',
    label: 'IM2',
    sub: 'Intermediate Mid 2',
    words: 55,
    wpm: 80,
    sentences: 5,
    desc: '익숙한 주제라면 이유와 예를 붙여 문단으로 말한다.',
    req: [
      '문항당 55단어 이상, 5~7문장으로 답한다',
      'because / for example 로 이유와 예를 붙인다',
      '과거 경험을 과거 시제로 끝까지 유지한다',
      '연결어 2개 이상(actually, so, but, also)을 쓴다'
    ],
    warn: '시제가 현재로 돌아가거나, 이유 없이 사실만 나열하면 IM2에서 멈춘다.'
  },
  {
    id: 'IM3',
    label: 'IM3',
    sub: 'Intermediate High 진입 구간',
    words: 75,
    wpm: 90,
    sentences: 7,
    desc: '대부분의 주제에서 문단 단위로, 구체적 근거와 함께 말한다.',
    req: [
      '문항당 75단어 이상, 7~9문장으로 답한다',
      '구체적 디테일(장소·사람·숫자·감정)을 넣는다',
      '시제를 자유롭게 전환한다(과거 경험 → 현재 느낌)',
      '문장 구조를 바꿔가며(단문+복문) 말한다'
    ],
    warn: '내용이 일반론으로만 흐르고 본인 경험이 없으면 IH로 올라가기 어렵다.'
  },
  {
    id: 'IH',
    label: 'IH',
    sub: 'Intermediate High',
    words: 100,
    wpm: 100,
    sentences: 9,
    desc: '여러 문장을 엮어 설명·서사·비교를 스스로 구성한다.',
    req: [
      '문항당 100단어 이상, 9문장 이상으로 답한다',
      '설명 → 근거 → 반대 관점 → 정리 구조를 만든다',
      '돌발·사회 이슈에서도 의견과 이유를 말한다',
      '정확성을 크게 잃지 않고 속도를 유지한다'
    ],
    warn: '어려운 단어만 넣고 문장이 무너지면 오히려 등급이 내려간다. 정확성 우선.'
  },
  {
    id: 'AL',
    label: 'AL',
    sub: 'Advanced Low',
    words: 130,
    wpm: 110,
    sentences: 10,
    desc: '복잡한 주제를 논리적으로 길게 전개하고 뉘앙스를 조절한다.',
    req: [
      '문항당 130단어 이상, 10문장 이상으로 답한다',
      '가정·조건·양보(if, even though, unless)를 활용한다',
      '어휘를 반복 없이 바꿔 쓰고 담화 표지를 쓴다',
      '결론에서 자기 관점을 분명히 밝힌다'
    ],
    warn: '길기만 하고 중심이 없으면 AL이 아니라 감점이다. 한 문항 = 한 메시지.'
  }
];

/* ---------- Background Survey (실제 OPIc 6파트 구조) ----------
   Part 1 현재 분야·직업 + 학생/수강 여부 (각 1개)
   Part 2 거주 형태 (1개)
   Part 3~6 여가·취미·운동·휴가/출장 → 합계 12개 이상 (실제 시험과 동일 규칙)
   item.topics 는 출제 매칭에 쓰는 주제 태그다. */
const SURVEY_MIN_TOTAL = 12;

const SURVEY = [
  {
    id: 'p1', part: 1, block: 'field', title: '현재 분야 / 직업',
    intro: '어느 분야에 종사하고 있나요?', type: 'single',
    note: '일 경험 없음을 고르면 일을 전제로 한 질문 없이 다른 주제로 출제됩니다.',
    items: [
      { id: 'office',    label: '사무·관리직',            icon: '🏢', topics: ['work'] },
      { id: 'pro',       label: '전문직 (의료·법률·회계)', icon: '🧑‍⚕️', topics: ['work'] },
      { id: 'eng',       label: '엔지니어링·IT',          icon: '⚙️', topics: ['work'] },
      { id: 'self',      label: '자영업·사업',            icon: '🏪', topics: ['work'] },
      { id: 'teacher',   label: '교사·교육',              icon: '🏫', topics: ['school', 'work'] },
      { id: 'nowork',    label: '일 경험 없음',           icon: '🙅', topics: [] }
    ]
  },
  {
    id: 'p1b', part: 1, block: 'student', step: 2, title: '학생 여부',
    intro: '현재 학교에 다니고 계십니까?', type: 'single',
    note: '“예”를 고르면 전공·수업 주제가 열립니다.',
    items: [
      { id: 'student',    label: '예, 학생입니다', icon: '🎓', topics: ['school'] },
      { id: 'notstudent', label: '아니요',        icon: '🙅', topics: [] }
    ]
  },
  {
    id: 'p1c', part: 1, block: 'course', step: 3, title: '최근 수강',
    intro: '최근 어떤 강의를 수강했습니까?', type: 'single',
    when: { block: 'student', not: 'student' },
    note: '실제 서베이와 같은 4개 선택지입니다. “수강 후 5년 이상 지남”은 수업 주제를 열지 않습니다.',
    items: [
      { id: 'degree',   label: '학위 과정 수업',                icon: '🎓', topics: ['school'] },
      { id: 'lifelong', label: '전문 기술 향상을 위한 평생 학습', icon: '🔧', topics: ['school'] },
      { id: 'language', label: '어학 수업',                     icon: '🗣️', topics: ['school'] },
      { id: 'old',      label: '수강 후 5년 이상 지남',          icon: '🕰️', topics: [] }
    ]
  },
  {
    id: 'p2', part: 2, block: 'housing', title: '거주 형태',
    intro: '현재 어디에 살고 있나요?', type: 'single',
    note: '집 묘사 콤보와 가족·룸메이트 파생 질문이 여기서 갈립니다.',
    items: [
      { id: 'alone',    label: '개인 주택·아파트에 홀로 거주', icon: '🏠', topics: ['home'] },
      { id: 'family',   label: '가족과 함께 거주',             icon: '👨‍👩‍👧', topics: ['home', 'family'] },
      { id: 'roommate', label: '룸메이트와 함께',              icon: '🛋️', topics: ['home', 'roommate'] },
      { id: 'dorm',     label: '기숙사·단체 숙소',             icon: '🏫', topics: ['home', 'dorm'] }
    ]
  },
  {
    id: 'p3', part: 3, block: 'leisure', title: '여가 활동', type: 'multi', min: 2,
    note: '2개 이상 · 실제 시험에서 가장 많이 출제되는 파트',
    items: [
      { id: 'movie',      label: '영화 보기',            icon: '🎬', topics: ['movie'] },
      { id: 'performance',label: '공연 보기',            icon: '🎭', topics: ['performance', 'movie'] },
      { id: 'concert',    label: '콘서트 보기',          icon: '🎤', topics: ['concert', 'music'] },
      { id: 'museum',     label: '박물관·미술관 가기',   icon: '🖼️', topics: ['museum'] },
      { id: 'park',       label: '공원 가기',            icon: '🌳', topics: ['park'] },
      { id: 'beach',      label: '해변 가기',            icon: '🏖️', topics: ['beach'] },
      { id: 'cafe',       label: '카페·커피전문점 가기', icon: '☕', topics: ['cafe', 'food'] },
      { id: 'camping',    label: '캠핑 가기',            icon: '⛺', topics: ['camping'] },
      { id: 'game',       label: '게임하기',             icon: '🎮', topics: ['game'] },
      { id: 'shopping',   label: '쇼핑하기',             icon: '🛍️', topics: ['shopping'] },
      { id: 'sportsview', label: '스포츠 경기 관람',     icon: '⚾', topics: ['sportsview', 'exercise'] },
      { id: 'drive',      label: '드라이브하기',         icon: '🚗', topics: ['drive', 'travel'] },
      { id: 'volunteer',  label: '자원봉사하기',         icon: '🤝', topics: ['volunteer'] },
      { id: 'interior',   label: '집 꾸미기',            icon: '🪴', topics: ['interior', 'home'] },
      { id: 'tv',         label: 'TV 시청',              icon: '📺', topics: ['tv'] },
      { id: 'reality',    label: '리얼리티쇼 보기',      icon: '📡', topics: ['reality'] },
      { id: 'news',       label: '뉴스 보기',            icon: '📰', topics: ['news'] },
      { id: 'bar',        label: '술집·바 가기',         icon: '🍺', topics: ['bar'] }
    ]
  },
  {
    id: 'p4', part: 4, block: 'hobby', title: '취미 / 관심사', type: 'multi', min: 1,
    note: '1개 이상 · 실제로는 평균 2개만 고릅니다',
    items: [
      { id: 'music',       label: '음악 감상',       icon: '🎧', topics: ['music'] },
      { id: 'instrument',  label: '악기 연주',       icon: '🎹', topics: ['instrument', 'music'] },
      { id: 'singing',     label: '노래 부르기',     icon: '🎙️', topics: ['singing', 'music'] },
      { id: 'reading',     label: '독서',            icon: '📖', topics: ['reading'] },
      { id: 'cooking',     label: '요리하기',        icon: '🍳', topics: ['cooking', 'food'] },
      { id: 'photography', label: '사진 찍기',       icon: '📷', topics: ['photography'] },
      { id: 'writing',     label: '글쓰기',          icon: '✍️', topics: ['writing'] },
      { id: 'drawing',     label: '그림 그리기',     icon: '🎨', topics: ['drawing'] },
      { id: 'pet',         label: '반려동물 기르기', icon: '🐶', topics: ['pet'] },
      { id: 'stock',       label: '주식 투자',       icon: '📈', topics: ['stock', 'issue'] },
      { id: 'dance',       label: '춤추기',          icon: '💃', topics: ['dance', 'music'] },
      { id: 'gardening',   label: '식물·텃밭 가꾸기', icon: '🌱', topics: ['gardening', 'home'] }
    ]
  },
  {
    id: 'p5', part: 5, block: 'exercise', title: '운동', type: 'multi', min: 1,
    note: '1개 이상 · “운동을 전혀 하지 않음”을 고르면 다른 운동은 자동 해제되고, 운동 주제 콤보는 출제되지 않습니다',
    items: [
      { id: 'jogging',  label: '조깅',          icon: '🏃', topics: ['jogging', 'park'] },
      { id: 'walking',  label: '걷기',          icon: '🚶', topics: ['walking', 'park'] },
      { id: 'gym',      label: '헬스',          icon: '🏋️', topics: ['gym'] },
      { id: 'swimming', label: '수영',          icon: '🏊', topics: ['swimming'] },
      { id: 'cycling',  label: '자전거',        icon: '🚴', topics: ['cycling', 'park'] },
      { id: 'hiking',   label: '등산·트레킹',   icon: '⛰️', topics: ['hiking'] },
      { id: 'golf',     label: '골프',          icon: '⛳', topics: ['golf'] },
      { id: 'yoga',     label: '요가·필라테스', icon: '🧘', topics: ['yoga'] },
      { id: 'soccer',   label: '축구',          icon: '⚽', topics: ['soccer'] },
      { id: 'badminton',label: '배드민턴',      icon: '🏸', topics: ['badminton'] },
      { id: 'tennis',   label: '테니스',        icon: '🎾', topics: ['tennis'] },
      { id: 'baseball', label: '야구',            icon: '⚾', topics: ['baseball', 'exercise'] },
      { id: 'noexercise', label: '운동을 전혀 하지 않음', icon: '🛌', topics: ['noexercise'] }
    ]
  },
  {
    id: 'p6', part: 6, block: 'vacation', title: '휴가 / 출장', type: 'multi', min: 1,
    note: '1개 이상 · 여행 경험담 콤보가 여기서 나옵니다',
    items: [
      { id: 'trip_domestic',  label: '국내 여행',        icon: '🚆', topics: ['trip_domestic', 'travel'] },
      { id: 'trip_overseas',  label: '해외 여행',        icon: '✈️', topics: ['trip_overseas', 'travel'] },
      { id: 'staycation',     label: '집에서 보내는 휴가', icon: '🏡', topics: ['staycation', 'home'] },
      { id: 'biz_domestic',   label: '국내 출장',        icon: '💼', topics: ['biz', 'work'] },
      { id: 'biz_overseas',   label: '해외 출장',        icon: '🌏', topics: ['biz_overseas', 'biz', 'travel'] }
    ]
  }
];

/* 주제 → 대체 주제 체인 (세부 항목에 질문이 부족할 때 넓은 주제로 내려간다) */
const TOPIC_FALLBACK = {
  movie: ['movie'], performance: ['performance', 'movie', 'music'],
  concert: ['concert', 'music', 'performance'], museum: ['museum'],
  park: ['park', 'hobby', 'exercise'], beach: ['beach', 'travel', 'hobby'],
  cafe: ['cafe', 'food', 'hobby'], camping: ['camping', 'travel'],
  game: ['game', 'hobby'], shopping: ['shopping'], sportsview: ['sportsview', 'exercise'],
  drive: ['drive', 'travel'], volunteer: ['volunteer', 'hobby'], interior: ['interior', 'home'],
  music: ['music'], instrument: ['instrument', 'music'], singing: ['singing', 'music'],
  reading: ['reading', 'hobby'], cooking: ['cooking', 'food'], photography: ['photography', 'hobby'],
  writing: ['writing', 'hobby'], drawing: ['drawing', 'hobby'], pet: ['pet', 'hobby'],
  stock: ['stock', 'issue'], dance: ['dance', 'music'], gardening: ['gardening', 'home'],
  jogging: ['jogging', 'exercise', 'park'], walking: ['walking', 'exercise', 'park'],
  gym: ['gym', 'exercise'], swimming: ['swimming', 'exercise'], cycling: ['cycling', 'exercise'],
  hiking: ['hiking', 'exercise'], golf: ['golf', 'exercise'], yoga: ['yoga', 'exercise'],
  soccer: ['soccer', 'exercise'], badminton: ['badminton', 'exercise'], tennis: ['tennis', 'exercise'],
  noexercise: ['noexercise'],
  trip_domestic: ['trip_domestic', 'travel'], trip_overseas: ['trip_overseas', 'travel'],
  staycation: ['staycation', 'home'], biz: ['biz', 'work'], biz_overseas: ['biz_overseas', 'biz', 'travel'],
  tv: ['tv', 'hobby'], reality: ['reality', 'hobby'], news: ['news', 'hobby'], bar: ['bar', 'hobby'],
  baseball: ['baseball', 'sportsview', 'exercise'],
  neighborcountry: ['neighborcountry', 'geography'], dentist: ['dentist', 'health'],
  leisuretech: ['leisuretech', 'hobby'], internet: ['internet', 'tech'], phone: ['phone', 'tech'],
  holiday: ['holiday'], anniversary: ['anniversary', 'holiday'], appointment: ['appointment'],
  community: ['community'], language: ['language', 'school'], city: ['city'], vacation: ['vacation', 'travel'],
  museum: ['museum'], study: ['study', 'school'], houseguest: ['houseguest', 'gathering'],
  home: ['home'], family: ['home'], roommate: ['home'], dorm: ['home'],
  work: ['work'], school: ['school'], intro: ['intro'], exercise: ['exercise'], hobby: ['hobby']
};

/* ---------- 집중 연습 콤보 ---------- */
const COMBOS = [
  { id: 'home',    label: '집·동네',        cats: ['home', 'interior', 'staycation', 'family', 'roommate', 'rent', 'houseguest'], desc: '거주지 묘사 · 이사 · 부동산 · 과거와 현재 비교' },
  { id: 'work',    label: '회사·학교',      cats: ['work', 'school'],                    desc: '직장·업무 · 프로젝트 · 수업' },
  { id: 'leisure', label: '여가(관람·나들이)', cats: ['movie', 'performance', 'concert', 'museum', 'park', 'beach', 'cafe', 'camping', 'game', 'shopping', 'sportsview', 'drive', 'volunteer', 'tv', 'reality', 'news', 'bar'], desc: '영화·공연·공원·카페·캠핑' },
  { id: 'hobby',   label: '취미·관심사',    cats: ['hobby', 'music', 'instrument', 'singing', 'reading', 'cooking', 'photography', 'writing', 'drawing', 'pet', 'stock', 'dance', 'gardening'], desc: '음악·독서·요리·사진·반려동물' },
  { id: 'exercise',label: '운동',           cats: ['exercise', 'jogging', 'walking', 'gym', 'swimming', 'cycling', 'hiking', 'golf', 'yoga', 'soccer', 'badminton', 'tennis', 'baseball', 'noexercise'], desc: '조깅·헬스·수영·골프·요가' },
  { id: 'travel',  label: '여행·출장',      cats: ['travel', 'trip', 'biz'],              desc: '국내·해외 여행 · 집에서 보내는 휴가 · 출장' },
  { id: 'daily',   label: '생활 돌발',      cats: ['bank', 'post', 'health', 'pharmacy', 'weather', 'holiday', 'salon', 'library', 'restaurant', 'neighbor', 'housework', 'furniture', 'appliance', 'appointment', 'community', 'gathering', 'food', 'dentist', 'neighborcountry', 'anniversary', 'phone', 'hotel', 'language', 'city', 'vacation'], desc: '은행·우체국·병원·날씨·명절·모임' },
  { id: 'tech',    label: '기술·환경·교통', cats: ['tech', 'internet', 'recycling', 'environment', 'climate', 'airquality', 'mobile', 'subscription', 'ai', 'transit', 'traffic', 'industry', 'geography', 'fashion'], desc: '스마트기기 · AI·구독 · 기후·미세먼지 · 대중교통' },
  { id: 'roleplay',label: '롤플레이',       cats: ['roleplay'],                           desc: '질문하기 · 문제해결 · 대안제시' },
  { id: 'issue',   label: '돌발·사회이슈',  cats: ['issue', 'ai', 'climate', 'airquality', 'subscription', 'rent', 'geography', 'community', 'neighbor', 'industry', 'tech', 'environment', 'recycling', 'transit', 'weather', 'holiday', 'appointment', 'gathering'], desc: '과거 vs 현재 · 의견 제시 · 사회 문제' }
];

/* ---------- 과제 유형별 등급 표현 라이브러리 (IL 포함) ---------- */
const FUNCTION_LIB = {
  '묘사': {
    name: '묘사 (Description)',
    intent: '무엇인지, 어떻게 생겼는지, 어떤 특징인지 구체적으로 설명한다.',
    IL: ['It is near my house.', 'There is a big park and a small cafe.', 'It is quiet and clean.'],
    IM2: ['It is located near my office.', 'There are three rooms in my apartment.', 'It looks clean and modern.'],
    IM3: ['What I like most about it is the view from the window.', 'It is not very big, but it is well organized.'],
    IH: ['It has a cozy atmosphere that makes me feel at home right away.', 'The best part is that everything I need is within walking distance.'],
    AL: ['What sets it apart from other places is how quiet it stays even on weekends.', 'It gives off a relaxed vibe that I find hard to describe in one word.']
  },
  '과거경험': {
    name: '과거 경험 (Past Experience)',
    intent: '언제, 어디서, 누구와, 무엇을 했고 어떻게 느꼈는지 이야기한다.',
    IL: ['I went there last summer.', 'It was fun.', 'I want to go again.'],
    IM2: ['I went there last summer with my friend.', 'It was really fun and I want to go again.'],
    IM3: ['It happened about two years ago, when I had just started my job.', 'At first I was nervous, but in the end it turned out well.'],
    IH: ['Looking back, that experience changed the way I see my daily routine.', 'I still remember how relieved I felt when it was finally over.'],
    AL: ['It was one of those moments that you only understand after some time has passed.', 'What stayed with me was not the result but the process of getting there.']
  },
  '습관/루틴': {
    name: '습관·루틴 (Habit & Routine)',
    intent: '평소에 언제, 얼마나 자주, 어떤 순서로 하는지 말한다.',
    IL: ['I usually do it on weekends.', 'I do it with my friend.', 'It takes about one hour.'],
    IM2: ['I usually do it on weekends.', 'I do it two or three times a week.'],
    IM3: ['I have a pretty fixed routine, and it starts right after I wake up.', 'I try to keep it simple so that I do not skip it.'],
    IH: ['It has become such a habit that I feel strange when I skip it.', 'I did not plan it, but it slowly became part of my day.'],
    AL: ['The routine itself is nothing special, but the consistency is what keeps me going.', 'I adjust the details depending on my schedule, but the core never changes.']
  },
  '비교': {
    name: '비교 (Comparison)',
    intent: '두 대상의 차이와 공통점을 근거와 함께 말하고 선호를 밝힌다.',
    IL: ['A is cheap. B is expensive.', 'I like A more.', 'A is close to my house.'],
    IM2: ['A is cheaper than B.', 'I like A better because it is more convenient.'],
    IM3: ['The biggest difference is that one is quiet and the other is busy.', 'Both have good points, but I prefer the first one.'],
    IH: ['While A gives you more freedom, B saves you a lot of time.', 'Compared to the past, people care more about convenience than price.'],
    AL: ['The two are similar on the surface, but they serve completely different purposes.', 'It is less about which one is better and more about what you need at that point in your life.']
  },
  '롤플레이': {
    name: '롤플레이 (Role-play)',
    intent: '상황에 맞는 질문·요청·대안을 실제 대화처럼 말한다.',
    IL: ['How much is it?', 'What time is it open?', 'Can I book it?'],
    IM2: ['Can I ask you a few questions?', 'Could you help me with this?'],
    IM3: ['I am calling to ask about the schedule for this weekend.', 'Would it be possible to change the date?'],
    IH: ['Before I make a decision, I would like to check a couple of things.', 'If that is not available, could you suggest another option?'],
    AL: ['I understand it may be difficult on your side, but I would appreciate it if you could check once more.', 'Just to be clear, I am not asking for a refund — I would rather work out an alternative.']
  },
  '이슈': {
    name: '의견·이슈 (Opinion & Issue)',
    intent: '입장을 정하고 이유·반대 관점·결론을 차례로 말한다.',
    IL: ['I think it is good.', 'It is very convenient.', 'But it is a little expensive.'],
    IM2: ['I think it is a good idea because it is convenient.', 'In my opinion, it is a problem.'],
    IM3: ['I think this is a serious issue, especially for young people.', 'For example, many people around me have changed their habits because of it.'],
    IH: ['Although it has clear benefits, I do not think we should ignore the side effects.', 'The key is not to stop it, but to manage it properly.'],
    AL: ['There is no simple answer, but on balance I would side with the second view.', 'What worries me is not the technology itself but how quickly we are adopting it without rules.']
  },
  '선호': {
    name: '선호 (Preference)',
    intent: '무엇을 더 좋아하는지, 왜 그런지 이유와 함께 말한다.',
    IL: ['I like this one.', 'It is fun and easy.', 'I do it every weekend.'],
    IM2: ['I prefer A because it is more comfortable.', 'I like it because it is fun.'],
    IM3: ['I would choose the second one, mainly because of the price.', 'What I enjoy most about it is that I can do it alone.'],
    IH: ['It depends on the situation, but generally I lean toward the first option.', 'The reason I keep coming back to it is simple: it never gets boring.'],
    AL: ['My preference has shifted over time, and now I value comfort over novelty.', 'I would not call myself a huge fan, but it has grown on me.']
  }
};

/* ---------- 카테고리별 IL 한 줄 표현 (기존 문항용 보조) ---------- */
/* ---------- 주제+과제 유형별 IL 표현 (기존 문항 보강용) ---------- */
const IL_LIB = {
  'intro|묘사': 'I work at a company. I live in an apartment. I like movies.',
  'home|묘사': 'I live in an apartment. It has two rooms. It is quiet.',
  'home|습관/루틴': 'I clean my room on Sunday. I usually cook at home.',
  'home|과거경험': 'I moved here two years ago. The move was hard.',
  'home|비교': 'My old house was small. My new house is big.',
  'home|이슈': 'The rent is too high. It is a big problem.',
  'work|묘사': 'I work at a company. I have many meetings. I am busy.',
  'work|습관/루틴': 'I go to work at nine. I check my email first.',
  'work|과거경험': 'I started this job two years ago. I was nervous.',
  'work|비교': 'My old job was easy. My new job is difficult.',
  'work|이슈': 'My job is stressful. I want more free time.',
  'school|묘사': 'I am a student. I study business. My school is big.',
  'school|습관/루틴': 'I have class every morning. I study in the library.',
  'school|과거경험': 'I took a class last year. It was interesting.',
  'school|비교': 'My high school was strict. My university is free.',
  'school|이슈': 'School is expensive. Many students have a part-time job.',
  'hobby|묘사': 'I like this hobby. I do it on weekends. It is fun.',
  'hobby|습관/루틴': 'I do it every Sunday. It takes about two hours.',
  'hobby|과거경험': 'I started it last year. It was difficult at first.',
  'hobby|비교': 'This hobby is cheap. The other one is expensive.',
  'hobby|이슈': 'Many people enjoy this hobby. It is good for stress.',
  'exercise|묘사': 'I exercise every morning. I run for thirty minutes.',
  'exercise|습관/루틴': 'I go to the gym after work. I stay for one hour.',
  'exercise|과거경험': 'I started exercising last year. I feel better now.',
  'exercise|비교': 'Running outside is fun. The gym is more comfortable.',
  'exercise|선호': 'I like walking. It is easy and cheap.',
  'exercise|이슈': 'Many people do not exercise. They are too busy.',
  'food|묘사': 'I like this food. It is spicy. I eat it with rice.',
  'food|습관/루틴': 'I eat breakfast at home. I usually cook simple food.',
  'food|과거경험': 'I ate this food last week. It was delicious.',
  'food|비교': 'Home cooking is cheap. Restaurants are convenient.',
  'food|선호': 'I like Korean food. I eat it every day.',
  'food|이슈': 'Eating out is expensive. I cook at home more now.',
  'shopping|묘사': 'I shop at a big store. It is near my house.',
  'shopping|습관/루틴': 'I shop online once a week. It is fast and easy.',
  'shopping|과거경험': 'I bought a shirt last month. It was on sale.',
  'shopping|비교': 'Online shopping is cheaper. The store is faster.',
  'shopping|선호': 'I prefer online shopping. I can compare prices.',
  'shopping|이슈': 'Shopping online is easy. But returns are difficult.',
  'music|묘사': 'I listen to music every day. I like K-pop.',
  'music|습관/루틴': 'I listen to music on the subway. I use my phone.',
  'music|과거경험': 'I went to a concert last year. It was fun.',
  'music|비교': 'Old songs are calm. New songs are exciting.',
  'music|선호': 'I like pop music. It makes me happy.',
  'music|이슈': 'Music is free now. But artists need money.',
  'movie|묘사': 'I watch movies at home. I like action movies.',
  'movie|습관/루틴': 'I watch a movie on Friday night. I eat snacks.',
  'movie|과거경험': 'I saw a movie last week. It was very funny.',
  'movie|비교': 'The theater is big. My home is comfortable.',
  'movie|선호': 'I like comedies. They are easy and fun.',
  'movie|이슈': 'Tickets are expensive. Many people use Netflix.',
  'travel|묘사': 'I like the sea. It is beautiful and quiet.',
  'travel|습관/루틴': 'I travel in summer. I usually stay for three days.',
  'travel|과거경험': 'I went to the beach last year. It was fun.',
  'travel|비교': 'A train is slow. A plane is fast.',
  'travel|이슈': 'Travel is expensive now. Hotels cost too much.',
  'roleplay|롤플레이': 'Hello. Can I ask some questions? How much is it?'
};

const CAT_IL = {
  intro: 'I work at a company. I live in an apartment. I like movies.',
  home: 'I live in an apartment. It has two rooms. It is quiet.',
  work: 'I work at a company. I have meetings every day. It is busy.',
  school: 'I am a student. I study business. I have three classes.',
  hobby: 'I like this hobby. I do it on weekends. It is fun.',
  exercise: 'I usually exercise in the morning. It is hard but good.',
  travel: 'I went there last year. The food was good. I want to go again.',
  food: 'I like this food. It is spicy. I eat it with my family.',
  shopping: 'I usually shop online. It is cheap and fast.',
  music: 'I listen to music every day. I like K-pop.',
  movie: 'I watch movies on weekends. I like action movies.',
  issue: 'I think it is good. It is convenient. But it has problems.'
};

/* ============================================================
   질문 DB (기본 세트)
   id / cat / topic(선택) / fn / q / ko / open / body / close / voc / il·im·ih / mis
   ============================================================ */
/* 1번 고정 문항 — 실제 OPIc과 같은 자기소개.
   ACTFL OPIc Familiarization Guide: 이 문항은 워밍업이며 채점 대상이 아니다.
   warmup: true 인 문항은 모의고사 1번에만 배치되고 총점·등급 산정에서 빠진다. */
const INTRO_WARMUP = {
  id: 'in00', cat: 'intro', fn: '묘사', warmup: true,
  q: "Let's start the interview now. Tell me something about yourself.",
  ko: '지금부터 면접을 시작하겠습니다. 자기소개를 해 주세요.',
  open: "Hi, I'm an engineer at a manufacturing company, and I've been doing this kind of work for about ten years.",
  body: ['what you do, in one line — "I mainly take care of process and quality issues."', 'where and with whom you live — "I live in a mid-sized city near the capital area with my family."', 'one or two things you actually do for fun — "These days I study English after work, and I go hiking on weekends."'],
  close: "That's pretty much about me, so let's get started.",
  voc: ['an engineer at a manufacturing company', 'in this field for', 'these days', 'after work', "that's pretty much about me"],
  il: 'I am an engineer. I live in a city near Seoul. I like hiking.',
  im: 'I work at a manufacturing company, and on weekends I like hiking with my family.',
  ih: 'What keeps me busy these days is studying English after work, and honestly I enjoy it more than I expected.',
  mis: ['1분 넘게 이력서처럼 나열하기 → 인사·신분·취미·마무리 4문장(30~45초)이면 충분', '이름·나이·가족사 과다 노출 → 평가와 무관하니 일과 취미 위주로 가볍게'] };

const QDB = [
  /* 실제 시험 1번 고정 문항(자기소개)만 남긴다 — 나머지는 js/questions-13.js·14.js 의 검증 문항. */
  INTRO_WARMUP
];

/* ---------- 과제 유형 목록 (표시용) ---------- */
const FN_LIST = ['묘사', '과거경험', '습관/루틴', '비교', '롤플레이', '이슈', '선호'];

/* ---------- 대화 표지 · 연결어 사전 (유창성 채점) ---------- */
const CONNECTORS = ['actually', 'honestly', 'basically', 'besides', 'moreover', 'however', 'overall', 'in fact', 'by the way', 'that is why', 'that\'s why', 'on the other hand', 'in the end', 'at first', 'these days', 'to be honest', 'in my case', 'for example', 'for instance', 'such as'];
const REASON_MARKERS = ['because', 'since', 'so that', 'that is why', 'that\'s why', 'the reason'];
const EXAMPLE_MARKERS = ['for example', 'for instance', 'such as', 'like when', 'one time', 'once', 'last year', 'last summer'];
const PAST_MARKERS = ['was', 'were', 'went', 'had', 'did', 'got', 'took', 'made', 'saw', 'felt', 'thought', 'started', 'moved', 'visited', 'bought', 'could', 'used to',
  'happened', 'lost', 'showed', 'called', 'asked', 'arrived', 'canceled', 'cancelled', 'broke', 'forgot', 'missed', 'delayed', 'changed', 'decided', 'managed', 'fixed', 'solved', 'handled', 'resolved', 'ended', 'booked', 'came', 'told', 'found', 'stayed', 'stopped', 'finished', 'returned', 'waited', 'needed', 'tried', 'planned', 'opened', 'brought', 'became', 'began', 'understood'];
const COMPARE_MARKERS = ['than', 'more', 'less', 'better', 'worse', 'while', 'whereas', 'compared', 'both', 'unlike', 'difference'];
const OPINION_MARKERS = ['i think', 'i believe', 'in my opinion', 'i would say', 'to me', 'i feel', 'i agree', 'i disagree'];
const REQUEST_MARKERS = ['could you', 'would you', 'can i', 'may i', 'i would like', 'i am calling', 'i\'m calling', 'do you', 'is there', 'are there', 'how much', 'how long', 'what time', 'when does', 'when is'];
const ALTERNATIVE_MARKERS = ['instead', 'alternatively', 'how about', 'what if', 'we could', 'i could', 'or we could', 'another option', 'otherwise'];
// __END__
