/* ============================================================
   콤보 세트 정의 — 실제 OPIc 출제 구조 그대로
   ------------------------------------------------------------
   실제 시험은 문항을 낱개로 뽑지 않는다. 같은 주제 3문항이 한 세트로
   이어지고, 세트의 순서도 거의 고정이다.

     1번        자기소개 (워밍업·채점 제외)
     콤보 1 (2~4)   서베이 A : 묘사 → 습관/루틴 → 과거 경험
     콤보 2 (5~7)   서베이 B : 묘사 → 습관/루틴 → 과거 경험
     콤보 3 (8~10)  돌발     : 현황/묘사 → 변화·비교 → 과거 경험
     콤보 4 (11~13) 롤플레이 : 질문하기 → 문제·대안 → 비슷한 경험
     콤보 5 (14~15) 어드밴스 : 비교·분석 → 사회 이슈·의견

   여기서는 그 세트를 문항 id 배열로 명시한다. 출제 엔진(app.js)은
   유형(fn)으로 문항을 골라 맞추지 않고, 이 배열을 그대로 재생한다.
   따라서 한 세트 안의 3문항은 주제와 화법이 반드시 이어진다.
   ============================================================ */

/* 서베이 항목 id → 콤보 세트 id (data.js 의 SURVEY items 와 짝)
   nowork(일 경험 없음)는 전용 세트를 두지 않는다 — “일을 하고 있지 않다”를 전제로 한
   질문이 나오지 않도록, 직업 콤보 대신 거주형태·학생·여가 쪽에서 콤보가 구성된다. */
const SURVEY_SET = {
  office: 'sv_work', pro: 'sv_work', eng: 'sv_work',
  teacher: 'sv_teacher', self: 'sv_self', nowork: null,
  student: 'sv_school', notstudent: null,
  degree: 'sv_school_recent', lifelong: 'sv_school_recent', language: 'sv_school_recent',
  old: null,
  alone: 'sv_home', family: 'sv_family', roommate: 'sv_roommate', dorm: 'sv_dorm',

  movie: 'sv_movie', performance: 'sv_performance', concert: 'sv_concert',
  museum: 'sv_museum', park: 'sv_park', beach: 'sv_beach', cafe: 'sv_cafe',
  camping: 'sv_camping', game: 'sv_game', shopping: 'sv_shopping',
  sportsview: 'sv_sportsview', drive: 'sv_drive', volunteer: 'sv_volunteer',
  interior: 'sv_interior',

  music: 'sv_music', instrument: 'sv_instrument', singing: 'sv_singing',
  reading: 'sv_reading', cooking: 'sv_cooking', photography: 'sv_photography',
  writing: 'sv_writing', drawing: 'sv_drawing', pet: 'sv_pet', stock: 'sv_stock',
  dance: 'sv_dance', gardening: 'sv_gardening',

  jogging: 'sv_jogging', walking: 'sv_walking', gym: 'sv_gym',
  swimming: 'sv_swimming', cycling: 'sv_cycling', hiking: 'sv_hiking',
  golf: 'sv_golf', yoga: 'sv_yoga', soccer: 'sv_soccer',
  badminton: 'sv_badminton', tennis: 'sv_tennis', noexercise: null,

  trip_domestic: 'sv_trip_domestic', trip_overseas: 'sv_trip_overseas',
  staycation: 'sv_staycation', biz_domestic: 'sv_biz', biz_overseas: 'sv_biz_overseas'
};

/* 서베이 항목 id → 두 번째 콤보 세트 (같은 주제를 다른 각도로)
   한 항목에 세트가 하나뿐이면 모의고사를 반복해도 같은 질문이 나오므로,
   인기 항목에는 각도를 바꾼 세트를 하나 더 붙인다. */
const SURVEY_EXTRA = {
  movie: ['sv_movie2', 'x5s_movie'], music: ['sv_music2', 'sv_music3', 'sv_music4', 'x5s_music'],
  cafe: ['sv_cafe2', 'x5s_cafe'], shopping: ['sv_shopping2'],
  alone: ['sv_home2', 'x5s_home'], family: ['sv_home2', 'x5s_home'],
  roommate: ['sv_home2', 'x5s_home'], dorm: ['sv_home2', 'x5s_home'],
  cooking: ['sv_cooking2'], trip_domestic: ['sv_trip_domestic2', 'sv_trip_domestic3', 'sv_trip_domestic4', 'x5s_trip_domestic'],
  trip_overseas: ['sv_trip_overseas2', 'sv_trip_overseas3', 'sv_trip_overseas4', 'x5s_trip_overseas'],
  office: ['sv_work2'], pro: ['sv_work2'], eng: ['sv_work2'], self: ['sv_work2'],
  gym: ['sv_gym2'], jogging: ['sv_jogging2', 'sv_jogging3', 'sv_jogging4'],
  walking: ['sv_walking2', 'sv_walking3', 'sv_walking4'], reading: ['sv_reading2'],
  game: ['sv_game2'], concert: ['sv_concert2'], performance: ['sv_performance2'],
  pet: ['sv_pet2'], hiking: ['sv_hiking2'],
  staycation: ['sv_staycation2', 'sv_staycation3', 'sv_staycation4', 'x5s_staycation'],
  park: ['sv_park2', 'sv_park3', 'sv_park4', 'x5s_park'],
  interior: ['x5s_interior']
};

/* 난이도 5 기출 정리에서 옮긴 호텔 세트 — 국내·해외 여행 어느 쪽을 골라도 후보에 들어간다 */
SURVEY_EXTRA.trip_domestic.push('x5s_hotel');
SURVEY_EXTRA.trip_overseas.push('x5s_hotel');

/* 운동 관련 서베이 항목 — 이 중 하나라도 고르지 않았거나 “운동을 전혀 하지 않음”만
   골랐다면 출제 엔진은 운동 콤보·운동 롤플레이·운동 어드밴스를 후보에서 전부 뺀다.
   실제 시험에서도 운동을 고르지 않으면 운동 질문이 나오지 않는다. */
const EXERCISE_PICK_IDS = ['jogging', 'walking', 'gym', 'swimming', 'cycling', 'hiking',
  'golf', 'yoga', 'soccer', 'badminton', 'tennis', 'noexercise'];
const EXERCISE_TOPICS = ['exercise', 'jogging', 'walking', 'gym', 'swimming', 'cycling', 'hiking',
  'golf', 'yoga', 'soccer', 'badminton', 'tennis', 'noexercise'];

const COMBO_SETS = {

  /* ---------- 서베이 콤보 (묘사 → 습관 → 경험) ---------- */
  survey: [
    { id: 'sv_work',          label: '직장·업무',       pick: ['office', 'pro', 'eng'], items: ['wo01', 'wo02', 'wo05'] },
    { id: 'sv_teacher',       label: '교사·교육',       pick: ['teacher'],              items: ['wk02', 'wo07', 'wo04'] },
    { id: 'sv_self',          label: '자영업·사업',     pick: ['self'],                 items: ['wk03', 'wo08', 'wk04'] },
    { id: 'sv_school',        label: '학교·전공',       pick: ['student'],              items: ['sc01', 'sc04', 'sc03'] },
    { id: 'sv_school_recent', label: '최근 수강',       pick: ['recent'],               items: ['wk05', 'sc04', 'sc03'] },
    { id: 'sv_home',          label: '집·동네',         pick: ['alone'],                items: ['ho01', 'ho07', 'ho06'] },
    { id: 'sv_family',        label: '가족과 사는 집',  pick: ['family'],               items: ['hm01', 'fm03', 'fm02'] },
    { id: 'sv_roommate',      label: '룸메이트',        pick: ['roommate'],             items: ['hm02', 'rm03', 'rm02'] },
    { id: 'sv_dorm',          label: '기숙사',          pick: ['dorm'],                 items: ['dm01', 'dm02', 'hm03'] },

    { id: 'sv_movie',         label: '영화 보기',       pick: ['movie'],        items: ['mv02', 'mv04', 'mv03'] },
    { id: 'sv_performance',   label: '공연 보기',       pick: ['performance'],  items: ['pf01', 'pf02', 'pf03'] },
    { id: 'sv_concert',       label: '콘서트 보기',     pick: ['concert'],      items: ['cc03', 'cc04', 'cc01'] },
    { id: 'sv_museum',        label: '박물관·미술관',   pick: ['museum'],       items: ['ms01', 'ms03', 'ms02'] },
    { id: 'sv_park',          label: '공원 가기',       pick: ['park'],         items: ['pk01', 'pk02', 'pk03'] },
    { id: 'sv_beach',         label: '해변 가기',       pick: ['beach'],        items: ['bh01', 'bh04', 'bh02'] },
    { id: 'sv_cafe',          label: '카페 가기',       pick: ['cafe'],         items: ['cf01', 'cf02', 'cf04'] },
    { id: 'sv_camping',       label: '캠핑 가기',       pick: ['camping'],      items: ['cp01', 'cp04', 'cp02'] },
    { id: 'sv_game',          label: '게임하기',        pick: ['game'],         items: ['gm03', 'gm04', 'gm02'] },
    { id: 'sv_shopping',      label: '쇼핑하기',        pick: ['shopping'],     items: ['sh01', 'sh05', 'sh02'] },
    { id: 'sv_sportsview',    label: '스포츠 관람',     pick: ['sportsview'],   items: ['sv03', 'sv04', 'sv01'] },
    { id: 'sv_drive',         label: '드라이브',        pick: ['drive'],        items: ['dr02', 'dr01', 'dr03'] },
    { id: 'sv_volunteer',     label: '자원봉사',        pick: ['volunteer'],    items: ['vl02', 'vl03', 'vl01'] },
    { id: 'sv_interior',      label: '집 꾸미기',       pick: ['interior'],     items: ['itr01', 'itr02', 'itr03'] },

    { id: 'sv_music',         label: '음악 감상',       pick: ['music'],        items: ['mu01', 'mu03', 'mu02'] },
    { id: 'sv_instrument',    label: '악기 연주',       pick: ['instrument'],   items: ['inst02', 'inst03', 'inst01'] },
    { id: 'sv_singing',       label: '노래 부르기',     pick: ['singing'],      items: ['sg01', 'sg02', 'sg03'] },
    { id: 'sv_reading',       label: '독서',            pick: ['reading'],      items: ['rd03', 'rd02', 'rd04'] },
    { id: 'sv_cooking',       label: '요리하기',        pick: ['cooking'],      items: ['ck01', 'ck03', 'ck02'] },
    { id: 'sv_photography',   label: '사진 찍기',       pick: ['photography'],  items: ['pht02', 'pht03', 'ph02'] },
    { id: 'sv_writing',       label: '글쓰기',          pick: ['writing'],      items: ['wr01', 'wr02', 'wr03'] },
    { id: 'sv_drawing',       label: '그림 그리기',     pick: ['drawing'],      items: ['dw01', 'dw02', 'dw03'] },
    { id: 'sv_pet',           label: '반려동물',        pick: ['pet'],          items: ['pet01', 'pet02', 'pet03'] },
    { id: 'sv_stock',         label: '주식 투자',       pick: ['stock'],        items: ['st03', 'st04', 'st02'] },
    { id: 'sv_dance',         label: '춤추기',          pick: ['dance'],        items: ['dn01', 'dn02', 'dn03'] },
    { id: 'sv_gardening',     label: '식물·텃밭',       pick: ['gardening'],    items: ['gd02', 'gd01', 'gd03'] },

    { id: 'sv_jogging',       label: '조깅',            pick: ['jogging'],      items: ['jg01', 'jg02', 'jg03'] },
    { id: 'sv_walking',       label: '걷기',            pick: ['walking'],      items: ['wl01', 'wl02', 'wl03'] },
    { id: 'sv_gym',           label: '헬스',            pick: ['gym'],          items: ['gym03', 'gym01', 'gym02'] },
    { id: 'sv_swimming',      label: '수영',            pick: ['swimming'],     items: ['sw01', 'sw03', 'sw02'] },
    { id: 'sv_cycling',       label: '자전거',          pick: ['cycling'],      items: ['cy03', 'cy01', 'cy02'] },
    { id: 'sv_hiking',        label: '등산',            pick: ['hiking'],       items: ['hk01', 'hk02', 'hk03'] },
    { id: 'sv_golf',          label: '골프',            pick: ['golf'],         items: ['gl01', 'gl03', 'gl04'] },
    { id: 'sv_yoga',          label: '요가·필라테스',   pick: ['yoga'],         items: ['yg03', 'yg01', 'yg02'] },
    { id: 'sv_soccer',        label: '축구',            pick: ['soccer'],       items: ['so01', 'so02', 'so03'] },
    { id: 'sv_badminton',     label: '배드민턴',        pick: ['badminton'],    items: ['bd01', 'bd02', 'bd03'] },
    { id: 'sv_tennis',        label: '테니스',          pick: ['tennis'],       items: ['tn01', 'tn02', 'tn03'] },
    { id: 'sv_noexercise',    label: '운동 안 함',      pick: ['noexercise'],   items: ['nx01', 'nx03', 'nx02'] },

    { id: 'sv_trip_domestic', label: '국내 여행',       pick: ['trip_domestic'], items: ['td01', 'tv01', 'td02'] },
    { id: 'sv_trip_overseas', label: '해외 여행',       pick: ['trip_overseas'], items: ['tr01', 'tv03', 'to01'] },
    { id: 'sv_staycation',    label: '집에서 보내는 휴가', pick: ['staycation'], items: ['scv01', 'scv03', 'scv04'] },
    { id: 'sv_biz',           label: '국내 출장',       pick: ['biz_domestic'], items: ['bz03', 'bz04', 'bz01'] },
    { id: 'sv_biz_overseas',  label: '해외 출장',       pick: ['biz_overseas'], items: ['bz02', 'bz05', 'bz06'] },

    /* ---------- 같은 항목의 두 번째 각도 (2차 세트) ---------- */
    { id: 'sv_movie2',        label: '영화 · 장르와 기억',      pick: ['movie'],        items: ['sv201', 'sv202', 'sv203'] },
    { id: 'sv_music2',        label: '음악 · 플레이리스트',    pick: ['music'],        items: ['sv204', 'sv205', 'sv206'] },
    { id: 'sv_cafe2',         label: '카페 · 작업과 공부',      pick: ['cafe'],         items: ['sv207', 'sv208', 'sv209'] },
    { id: 'sv_shopping2',     label: '쇼핑 · 고르는 기준',      pick: ['shopping'],     items: ['sv210', 'sv211', 'sv212'] },
    { id: 'sv_park2',         label: '공원 · 산책로',          pick: ['park'],         items: ['sv213', 'sv214', 'sv215'] },
    { id: 'sv_home2',         label: '집·동네 · 동네 소개',     pick: ['alone', 'family', 'roommate', 'dorm'], items: ['sv216', 'sv217', 'sv218'] },
    { id: 'sv_cooking2',      label: '요리 · 레시피와 손님',    pick: ['cooking'],      items: ['sv219', 'sv220', 'sv221'] },
    { id: 'sv_trip_domestic2',label: '국내여행 · 당일치기',      pick: ['trip_domestic'], items: ['sv222', 'sv223', 'sv224'] },
    { id: 'sv_trip_overseas2',label: '해외여행 · 준비와 돌발',   pick: ['trip_overseas'], items: ['sv225', 'sv226', 'sv227'] },
    { id: 'sv_work2',         label: '직장 · 출근과 하루',      pick: ['office', 'pro', 'eng', 'self'], items: ['sv228', 'sv229', 'sv230'] },
    { id: 'sv_gym2',          label: '헬스 · 시설과 루틴',      pick: ['gym'],          items: ['sv231', 'sv232', 'sv233'] },
    { id: 'sv_jogging2',      label: '조깅 · 코스와 아침',      pick: ['jogging'],      items: ['sv234', 'sv235', 'sv236'] },
    { id: 'sv_walking2',      label: '걷기 · 길과 발견',        pick: ['walking'],      items: ['sv237', 'sv238', 'sv239'] },
    { id: 'sv_reading2',      label: '독서 · 장르와 루틴',      pick: ['reading'],      items: ['sv240', 'sv241', 'sv242'] },
    { id: 'sv_game2',         label: '게임 · 전략과 친구',      pick: ['game'],         items: ['sv243', 'sv244', 'sv245'] },
    { id: 'sv_concert2',      label: '콘서트 · 현장과 기억',    pick: ['concert'],      items: ['sv246', 'sv247', 'sv248'] },
    { id: 'sv_performance2',  label: '공연 · 뮤지컬과 연극',    pick: ['performance'],  items: ['sv249', 'sv250', 'sv251'] },
    { id: 'sv_pet2',          label: '반려동물 · 산책과 돌봄',  pick: ['pet'],          items: ['sv252', 'sv253', 'sv254'] },
    { id: 'sv_hiking2',       label: '등산 · 코스와 난이도',    pick: ['hiking'],       items: ['sv255', 'sv256', 'sv257'] },
    { id: 'sv_staycation2',   label: '집휴가 · 계획과 하루',    pick: ['staycation'],   items: ['sv258', 'sv259', 'sv260'] },

    /* ---------- 3차: 실전 빈출 7주제 추가 각도 (2026-12) ----------
       음악 감상 · 공원 · 조깅 · 걷기 · 국내 여행 · 해외 여행 · 집에서 보내는 휴가.
       실제 시험에서 같은 주제로 다시 응시했을 때 나오는 다른 콤보를 그대로 살렸다.
       구성은 기존과 같다: 묘사 → 습관·루틴/선호 → 과거 경험(계기·변화 포함). */
    { id: 'sv_music3',        label: '음악 · 가수와 취향 변화', pick: ['music'],         items: ['sv261', 'sv262', 'sv263'] },
    { id: 'sv_music4',        label: '음악 · 공연장과 라이브',  pick: ['music'],         items: ['sv264', 'sv265', 'sv266'] },
    { id: 'sv_park3',         label: '공원 · 자주 가는 곳',     pick: ['park'],          items: ['sv267', 'sv268', 'sv269'] },
    { id: 'sv_park4',         label: '공원 · 어린 시절과 지금', pick: ['park'],          items: ['sv270', 'sv271', 'sv272'] },
    { id: 'sv_jogging3',      label: '조깅 · 코스와 시작',      pick: ['jogging'],       items: ['sv273', 'sv274', 'sv275'] },
    { id: 'sv_jogging4',      label: '조깅 · 함께 뛰기와 기억', pick: ['jogging'],       items: ['sv276', 'sv277', 'sv278'] },
    { id: 'sv_walking3',      label: '걷기 · 장소와 계기',      pick: ['walking'],       items: ['sv279', 'sv280', 'sv281'] },
    { id: 'sv_walking4',      label: '걷기 · 선택과 동네 변화', pick: ['walking'],       items: ['sv282', 'sv283', 'sv284'] },
    { id: 'sv_trip_domestic3',label: '국내여행 · 기억과 이동',  pick: ['trip_domestic'], items: ['sv285', 'sv286', 'sv287'] },
    { id: 'sv_trip_domestic4',label: '국내여행 · 어릴 적과 요즘', pick: ['trip_domestic'], items: ['sv288', 'sv289', 'sv290'] },
    { id: 'sv_trip_overseas3',label: '해외여행 · 도시와 첫 여행', pick: ['trip_overseas'], items: ['sv291', 'sv292', 'sv293'] },
    { id: 'sv_trip_overseas4',label: '해외여행 · 현지 하루와 문제', pick: ['trip_overseas'], items: ['sv294', 'sv295', 'sv296'] },
    { id: 'sv_staycation3',   label: '집휴가 · 이유와 사람들',  pick: ['staycation'],    items: ['sv297', 'sv298', 'sv299'] },
    { id: 'sv_staycation4',   label: '집휴가 · 준비와 변화',    pick: ['staycation'],    items: ['sv300', 'sv301', 'sv302'] },

    /* ---------- 난이도 5 기출 정리 반영 세트 (2026-12) ----------
       사용자가 정리한 기출·예상 문항을 실제 시험처럼 묘사 → 습관/선호 → 과거 경험
       순서로 묶었다. 같은 서베이 항목을 골라도 이 세트가 후보에 들어가므로
       난이도 5 모의고사에서 실제로 출제된다. */
    { id: 'x5s_park',          label: '공원 · 좋아하는 공원',     pick: ['park'],           items: ['x5pk01', 'x5pk02', 'x5pk03'], topics: ['park'] },
    { id: 'x5s_cafe',          label: '카페 · 단골 카페',        pick: ['cafe'],           items: ['x5cf01', 'x5cf02', 'x5cf04'], topics: ['cafe', 'food'] },
    { id: 'x5s_movie',         label: '영화 · 장르와 극장',      pick: ['movie'],          items: ['x5mv01', 'x5mv07', 'x5mv03'], topics: ['movie'] },
    { id: 'x5s_music',         label: '음악 · 장르와 계기',      pick: ['music'],          items: ['x5mu01', 'x5mu05', 'x5mu02'], topics: ['music'] },
    { id: 'x5s_trip_domestic', label: '국내여행 · 좋아하는 곳',   pick: ['trip_domestic'],  items: ['x5tr01', 'x5tr06', 'x5tr02'], topics: ['trip_domestic', 'travel'] },
    { id: 'x5s_trip_overseas', label: '해외여행 · 인기 여행지',   pick: ['trip_overseas'],  items: ['x5tr09', 'x5tr05', 'x5tr10'], topics: ['trip_overseas', 'travel'] },
    { id: 'x5s_hotel',         label: '호텔 · 시설과 도착 루틴',  pick: ['trip_domestic', 'trip_overseas'], items: ['x5tr13', 'x5tr15', 'x5tr14'], topics: ['travel', 'trip_domestic', 'trip_overseas'] },
    { id: 'x5s_home',          label: '집 · 지금 사는 집',       pick: ['alone', 'family', 'roommate', 'dorm'], items: ['x5hm02', 'x5hm03', 'x5hm07'], topics: ['home', 'family', 'roommate', 'dorm'] },
    { id: 'x5s_staycation',    label: '집휴가 · 집에서 하는 일',  pick: ['staycation'],     items: ['x5hm02', 'x5hm12', 'x5hm01'], topics: ['staycation', 'home'] },
    { id: 'x5s_interior',      label: '집 꾸미기 · 가구',        pick: ['interior'],       items: ['x5fu01', 'x5fu02', 'x5fu04'], topics: ['interior', 'home', 'furniture'] },
    { id: 'x5s_staycation2',   label: '집휴가 · 집에서 쉬는 이유', pick: ['staycation'],     items: ['x5hm02', 'x5hm11', 'x5hm01'], topics: ['staycation', 'home'] }
  ],

  /* ---------- 돌발 콤보 (현황 → 변화 → 경험) ---------- */
  drop: [
    { id: 'dr_bank',        label: '은행',            items: ['bk01', 'bk02', 'bk03'] },
    { id: 'dr_post',        label: '우체국',          items: ['po01', 'po04', 'po02'] },
    { id: 'dr_recycling',   label: '재활용',          items: ['rc01', 'rc02', 'rc05'] },
    { id: 'dr_environment', label: '환경',            items: ['en01', 'en03', 'en02'] },
    { id: 'dr_tech',        label: '기술·스마트기기', items: ['tc01', 'tc02', 'tc03'] },
    { id: 'dr_internet',    label: '인터넷',          items: ['nt03', 'nt01', 'nt04'] },
    { id: 'dr_transit',     label: '대중교통',        items: ['trn01', 'trn02', 'trn04'] },
    { id: 'dr_traffic',     label: '교통체증',        items: ['trn06', 'trn11', 'trn07'] },
    { id: 'dr_health',      label: '건강·병원',       items: ['hl01', 'hl03', 'hl02'] },
    { id: 'dr_pharmacy',    label: '약국',            items: ['ph03', 'ph04', 'ph01'] },
    { id: 'dr_weather',     label: '날씨·계절',       items: ['wt01', 'wt03', 'wt02'] },
    { id: 'dr_holiday',     label: '명절·기념일',     items: ['hd01', 'hd04', 'hd02'] },
    { id: 'dr_housework',   label: '집안일',          items: ['hw04', 'hw01', 'hw05'] },
    { id: 'dr_furniture',   label: '가구',            items: ['fu01', 'fu02', 'fu04'] },
    { id: 'dr_appliance',   label: '가전제품',        items: ['ap04', 'ap03', 'ap01'] },
    { id: 'dr_salon',       label: '헤어살롱',        items: ['sl01', 'sl03', 'sl02'] },
    { id: 'dr_library',     label: '도서관',          items: ['lb01', 'lb02', 'lb03'] },
    { id: 'dr_restaurant',  label: '식당',            items: ['rs03', 'rs04', 'rs01'] },
    { id: 'dr_industry',    label: '산업',            items: ['nd04', 'nd02', 'nd05'] },
    { id: 'dr_neighbor',    label: '이웃',            items: ['nb02', 'nb04', 'nb01'] },
    { id: 'dr_fashion',     label: '패션',            items: ['fs02', 'fs04', 'fs05'] },
    { id: 'dr_appointment', label: '약속·예약',       items: ['mt03', 'mt02', 'mt01'] },
    { id: 'dr_community',   label: '지역 행사',       items: ['cm04', 'cm02', 'cm01'] },
    { id: 'dr_geography',   label: '지형·자연',       items: ['ge01', 'ge04', 'ge03'] },
    { id: 'dr_gathering',   label: '모임·파티',       items: ['gt01', 'gt02', 'gt04'] },
    { id: 'dr_rent',        label: '부동산·주거',     items: ['rn04', 'rn02', 'rn03'] },
    { id: 'dr_climate',     label: '기후·이상기후',   items: ['cl03', 'cl02', 'cl04'] },
    { id: 'dr_airquality',  label: '미세먼지·대기질', items: ['aq03', 'aq02', 'aq04'] },
    { id: 'dr_mobile',      label: '휴대폰·모바일',   items: ['mb04', 'mb01', 'mb03'] },
    { id: 'dr_subscription',label: '구독 서비스',     items: ['sb03', 'sb02', 'sb04'] },
    { id: 'dr_ai',          label: 'AI·자동화',       items: ['ai03', 'ai04', 'ai02'] },

    /* ---------- 최근 빈출 돌발 2차 ---------- */
    { id: 'dr_delivery',    label: '음식 배달',        items: ['dr201', 'dr202', 'dr203'], topics: ['delivery', 'food'] },
    { id: 'dr_onlineshop',  label: '온라인 쇼핑·택배',  items: ['dr204', 'dr205', 'dr206'], topics: ['onlineshop', 'shopping'] },
    { id: 'dr_kiosk',       label: '키오스크·무인점포', items: ['dr207', 'dr208', 'dr209'], topics: ['kiosk', 'tech'] },
    { id: 'dr_sns',         label: 'SNS·숏폼',         items: ['dr210', 'dr211', 'dr212'], topics: ['sns', 'mobile'] },
    { id: 'dr_dessert',     label: '디저트 카페',      items: ['dr213', 'dr214', 'dr215'], topics: ['dessert', 'cafe'] },
    { id: 'dr_petcare',     label: '반려동물 돌봄',    items: ['dr216', 'dr217', 'dr218'], topics: ['petcare', 'pet'] },
    { id: 'dr_hotel',       label: '호텔·숙박 트러블', items: ['dr219', 'dr220', 'dr221'], topics: ['hotel', 'travel'] },
    { id: 'dr_season',      label: '장마·폭염',        items: ['dr222', 'dr223', 'dr224'], topics: ['season', 'weather'] },
    { id: 'dr_subway',      label: '지하철',            items: ['dr225', 'dr226', 'dr227'], topics: ['subway', 'transit'] },
    { id: 'dr_checkup',     label: '건강검진',          items: ['dr228', 'dr229', 'dr230'], topics: ['checkup', 'health'] },
    { id: 'dr_familyevent', label: '가족 행사',        items: ['dr231', 'dr232', 'dr233'], topics: ['familyevent', 'holiday'] },
    { id: 'dr_laundry',     label: '세탁·빨래',        items: ['dr234', 'dr235', 'dr236'], topics: ['laundry', 'housework'] },
    { id: 'dr_zerowaste',   label: '일회용품 줄이기',  items: ['dr237', 'dr238', 'dr239'], topics: ['zerowaste', 'recycling', 'environment'] },
    { id: 'dr_moving',      label: '이사',              items: ['dr240', 'dr241', 'dr242'], topics: ['moving', 'home'] },
    { id: 'dr_interview',   label: '면접·취업 준비',   items: ['dr243', 'dr244', 'dr245'], topics: ['interview', 'work'] },
    { id: 'dr_office',      label: '관공서·주민센터',  items: ['dr246', 'dr247', 'dr248'], topics: ['office', 'community'] },

    /* ---------- 3차: 손님 초대 · 전자기기 대여 · 미용실 두 번째 각도 ---------- */
    { id: 'dr_guests',      label: '손님 초대·집들이', items: ['gu01', 'gu02', 'gu03'], topics: ['guests', 'gathering'] },
    { id: 'dr_device',      label: '기기 대여·고장',  items: ['de01', 'de02', 'de03'], topics: ['device', 'tech', 'mobile', 'appliance'] },
    { id: 'dr_salon2',      label: '미용실·스타일과 가격', items: ['sa201', 'sa202', 'sa203'], topics: ['salon', 'fashion'] },

    /* ---------- 난이도 5 기출 정리 반영 돌발 세트 (2026-12) ----------
       돌발 콤보 형식(현황·묘사 → 변화·습관·이슈 → 과거 경험)에 맞춰 묶었다. */
    { id: 'x5d_bank',        label: '은행 · 계좌와 업무',      items: ['x5bk01', 'x5bk03', 'x5bk04'], topics: ['bank'] },
    { id: 'x5d_salon',       label: '헤어살롱 · 단골과 사건',   items: ['x5sa01', 'x5sa02', 'x5sa04'], topics: ['salon'] },
    { id: 'x5d_housework',   label: '집안일 · 분담과 루틴',     items: ['x5hw01', 'x5hw02', 'x5hw03'], topics: ['housework'] },
    { id: 'x5d_housework2',  label: '집안일 · 실수와 어릴 적',  items: ['x5hw01', 'x5hw02', 'x5hw04'], topics: ['housework'] },
    { id: 'x5d_health',      label: '건강 · 사람과 습관',      items: ['x5hl01', 'x5hl02', 'x5hl06'], topics: ['health'] },
    { id: 'x5d_health2',     label: '건강 · 건강식과 마지막 한 끼', items: ['x5hl05', 'x5hl02', 'x5hl07'], topics: ['health'] },
    { id: 'x5d_transit',     label: '대중교통 · 변화와 경험',   items: ['x5tn01', 'x5tn02', 'x5tn03'], topics: ['transit'] },
    { id: 'x5d_geo',         label: '지형 · 자연과 기억',      items: ['x5ge01', 'x5wt02', 'x5ge02'], topics: ['geography', 'weather'] },
    { id: 'x5d_weather',     label: '날씨 · 계절과 극한 날씨',  items: ['x5wt01', 'x5wt02', 'x5wt03'], topics: ['weather', 'season'] },
    { id: 'x5d_weather2',    label: '날씨 · 오늘과 지난 일',    items: ['x5wt04', 'x5wt02', 'x5wt03'], topics: ['weather', 'season'] },
    { id: 'x5d_food',        label: '음식 · 대표 음식과 에피소드', items: ['x5fd01', 'x5fd04', 'x5fd03'], topics: ['food'] },
    { id: 'x5d_restaurant',  label: '식당 · 단골과 그날의 일',  items: ['x5fd06', 'x5fd02', 'x5fd07'], topics: ['restaurant', 'food'] },
    { id: 'x5d_recycling',   label: '재활용 · 제도와 내 습관',  items: ['x5rc01', 'x5rc02', 'x5rc03'], topics: ['recycling', 'environment'] },
    { id: 'x5d_tech',        label: '휴대폰 · 기능과 변화',    items: ['x5tc01', 'x5tc02', 'x5tc10'], topics: ['tech', 'mobile'] },
    { id: 'x5d_appliance',   label: '생활 가전 · 편리함과 고장', items: ['x5tc03', 'x5tc11', 'x5tc13'], topics: ['appliance', 'tech'] },
    { id: 'x5d_cafe',        label: '동네 카페 · 처음 간 카페', items: ['x5cf03', 'x5cf08', 'x5cf06'], topics: ['cafe'] },
    { id: 'x5d_cafe2',       label: '카페 · 테이크아웃과 사건', items: ['x5cf07', 'x5cf08', 'x5cf06'], topics: ['cafe'] },
    { id: 'x5d_music',       label: '음악 · 장르와 공연 기기',  items: ['x5mu07', 'x5mu06', 'x5mu09'], topics: ['music', 'concert'] },
    { id: 'x5d_bank2',       label: '은행 · 방문 업무와 사건',  items: ['x5bk01', 'x5bk02', 'x5bk04'], topics: ['bank'] },
    { id: 'x5d_health3',     label: '건강 · 효과 있었던 방법',  items: ['x5hl03', 'x5hl02', 'x5hl06'], topics: ['health'] }
  ],

  /* ---------- 롤플레이 (질문 → 문제·대안 → 경험) ---------- */
  roleplay: [
    { id: 'rp_gym',       label: '헬스장 가입',      items: ['rp01', 'rp02', 'rp03'], topics: ['gym', 'exercise', 'jogging', 'swimming', 'yoga', 'soccer', 'badminton', 'tennis', 'golf'] },
    { id: 'rp_tour',      label: '여행사 패키지',    items: ['rp04', 'rp05', 'rp06'], topics: ['trip_domestic', 'trip_overseas', 'travel', 'staycation'] },
    { id: 'rp_ticket',    label: '공연·영화 예매',   items: ['rp46', 'rp47', 'rp48'], topics: ['concert', 'performance', 'movie', 'music'] },
    { id: 'rp_dinner',    label: '팀 회식 예약',     items: ['rp07', 'rp08', 'rp09'], topics: ['work', 'restaurant', 'food', 'gathering'] },
    { id: 'rp_class',     label: '어학원 수강',      items: ['rp10', 'rp11', 'rp12'], topics: ['school', 'nowork', 'reading', 'writing'] },
    { id: 'rp_hotel',     label: '호텔 예약',        items: ['rp13', 'rp14', 'rp15'], topics: ['trip_overseas', 'travel', 'trip_domestic'] },
    { id: 'rp_appliance', label: '가전 주문',        items: ['rp16', 'rp17', 'rp18'], topics: ['shopping', 'appliance', 'home'] },
    { id: 'rp_car',       label: '차량·약속',        items: ['rp19', 'rp20', 'rp21'], topics: ['drive', 'appointment'] },
    { id: 'rp_wallet',    label: '여행 중 지갑 분실', items: ['rp22', 'rp23', 'rp24'], topics: ['trip_overseas', 'trip_domestic', 'travel'] },
    { id: 'rp_meeting',   label: '회의실 예약',      items: ['rp25', 'rp26', 'rp27'], topics: ['work', 'school'] },
    { id: 'rp_washer',    label: '세탁기 설치',      items: ['rp28', 'rp29', 'rp30'], topics: ['home', 'appliance', 'shopping', 'interior'] },
    { id: 'rp_sofa',      label: '가구 구매',        items: ['rp31', 'rp32', 'rp33'], topics: ['home', 'interior', 'furniture', 'shopping'] },
    { id: 'rp_flight',    label: '항공편 결항',      items: ['rp34', 'rp35', 'rp36'], topics: ['biz_domestic', 'biz_overseas', 'trip_overseas', 'travel'] },
    { id: 'rp_bank',      label: '은행 업무',        items: ['rp37', 'rp38', 'rp39'], topics: ['stock', 'work'] },
    { id: 'rp_rent',      label: '부동산·집',        items: ['rp40', 'rp41', 'rp42'], topics: ['rent', 'home', 'family', 'roommate', 'dorm'] },
    { id: 'rp_salon',     label: '미용실 예약',      items: ['rp43', 'rp44', 'rp45'], topics: ['salon', 'fashion'] },

    /* ---------- 11~13번 2차 ---------- */
    { id: 'rp_trainchange', label: '기차표 변경',      items: ['rp201', 'rp202', 'rp203'], topics: ['trip_domestic', 'travel', 'biz'] },
    { id: 'rp_flightchange',label: '항공권 변경',      items: ['rp204', 'rp205', 'rp206'], topics: ['trip_overseas', 'biz_overseas', 'travel'] },
    { id: 'rp_restreserve', label: '식당 예약 착오',   items: ['rp207', 'rp208', 'rp209'], topics: ['restaurant', 'food', 'gathering', 'work'] },
    { id: 'rp_friendplan',  label: '친구와 약속 변경', items: ['rp210', 'rp211', 'rp212'], topics: ['appointment', 'gathering', 'movie'] },
    { id: 'rp_refund',      label: '물건 환불·교환',   items: ['rp213', 'rp214', 'rp215'], topics: ['shopping', 'fashion'] },
    { id: 'rp_yogaclass',   label: '요가 수업 등록',   items: ['rp216', 'rp217', 'rp218'], topics: ['yoga', 'exercise', 'gym'] },
    { id: 'rp_appliancefix',label: '가전 AS 문의',    items: ['rp219', 'rp220', 'rp221'], topics: ['appliance', 'home', 'housework'] },
    { id: 'rp_taxi',        label: '택시·분실물',      items: ['rp222', 'rp223', 'rp224'], topics: ['transit', 'traffic', 'appointment', 'drive'] },
    { id: 'rp_phoneplan',   label: '요금제·청구서',    items: ['rp225', 'rp226', 'rp227'], topics: ['mobile', 'subscription', 'tech'] },
    { id: 'rp_clinic',      label: '병원 예약·대기',   items: ['rp228', 'rp229', 'rp230'], topics: ['health', 'pharmacy'] },

    /* ---------- 3차: 손님 초대(주인·손님) · 기기 대여 · 약속 취소 ---------- */
    { id: 'rp_guests',      label: '집들이 준비·손님 맞이', items: ['rp231', 'rp232', 'rp233'], topics: ['guests', 'gathering', 'home', 'cooking'] },
    { id: 'rp_houseguest',  label: '집들이 초대받기',      items: ['rp234', 'rp235', 'rp236'], topics: ['guests', 'gathering', 'home', 'neighbor'] },
    { id: 'rp_devicerental',label: '기기 대여·반납 문제',  items: ['rp237', 'rp238', 'rp239'], topics: ['device', 'tech', 'mobile', 'appliance', 'work'] },
    { id: 'rp_familyplan',  label: '가족 사정으로 약속 취소', items: ['rp240', 'rp241', 'rp242'], topics: ['familyplan', 'appointment', 'family', 'health', 'gathering', 'food'] },

    /* ---------- 난이도 5 기출 정리 롤플레이 (2026-12) ----------
       11번 질문하기 → 12번 문제·대안 → 13번은 이어지는 기존 '비슷한 경험' 문항.
       질문·대안은 새 문항(x5rp…), 13번은 주제가 맞는 기존 exp 문항을 붙였다. */
    { id: 'x5r_travel',     label: '여행사 패키지 문의·취소', items: ['x5rp01', 'x5rp02', 'rp06'], topics: ['trip_overseas', 'trip_domestic', 'travel'] },
    { id: 'x5r_train',      label: '기차표 예매·기차 놓침',   items: ['x5rp03', 'x5rp04', 'rp203'], topics: ['trip_domestic', 'travel', 'transit'] },
    { id: 'x5r_ticket',     label: '영화표 문의·당일 취소',   items: ['x5rp05', 'x5rp06', 'rp212'], topics: ['movie', 'concert', 'performance'] },
    { id: 'x5r_appliance',  label: '가전 구매·초기 불량',     items: ['x5rp07', 'x5rp08', 'rp221'], topics: ['appliance', 'home', 'shopping'] },
    { id: 'x5r_park',       label: '공원 약속 질문·픽업 지연', items: ['x5rp09', 'x5rp10', 'rp21'], topics: ['park', 'appointment', 'gathering'] },
    { id: 'x5r_bank',       label: '계좌 개설·카드 분실',     items: ['x5rp11', 'x5rp12', 'rp39'], topics: ['bank', 'work'] },
    { id: 'x5r_newjob',     label: '새 직장 첫날 질문',      items: ['x5rp13', 'rp26', 'rp27'], topics: ['work', 'school'] }
  ],

  /* ---------- 난이도 3~4의 14~15번 (일반 주제 2문항 콤보) ----------
     실제 시험은 난이도 3·4에서 14번에 비교·변화(중급), 15번에 같은 주제로
     상대에게 3~4가지 질문하기를 낸다. 어드밴스(정책·시사 분석)는 나오지 않는다. */
  mid: [
    { id: 'md_movie',    label: '영화 · 극장과 집',    items: ['md01', 'md02'], topics: ['movie', 'performance'] },
    { id: 'md_cafe',     label: '카페 · 체인과 동네',  items: ['md03', 'md04'], topics: ['cafe', 'food'] },
    { id: 'md_exercise', label: '운동 · 혼자와 함께',  items: ['md05', 'md06'], topics: ['exercise', 'jogging', 'walking', 'gym', 'swimming', 'cycling', 'hiking', 'golf', 'yoga', 'soccer', 'badminton', 'tennis'] },
    { id: 'md_travel',   label: '여행 · 계획과 즉흥',  items: ['md07', 'md08'], topics: ['travel', 'trip_domestic', 'trip_overseas', 'staycation', 'biz', 'biz_overseas'] },
    { id: 'md_home',     label: '집 · 지금과 어릴 적', items: ['md09', 'md10'], topics: ['home', 'rent', 'family', 'roommate', 'dorm', 'interior', 'furniture'] },
    { id: 'md_work',     label: '일 · 5년 전과 지금',  items: ['md11', 'md12'], topics: ['work', 'school', 'biz'] },
    { id: 'md_music',    label: '음악 · 혼자와 공연',  items: ['md13', 'md14'], topics: ['music', 'concert', 'performance', 'instrument', 'singing'] },
    { id: 'md_shopping', label: '쇼핑 · 매장과 온라인', items: ['md15', 'md16'], topics: ['shopping', 'fashion', 'appliance', 'furniture', 'subscription'] },
    { id: 'md_food',     label: '음식 · 집밥과 외식',  items: ['md17', 'md18'], topics: ['food', 'cooking', 'restaurant', 'cafe'] },
    { id: 'md_park',     label: '공원 · 지금과 어릴 적', items: ['md19', 'md20'], topics: ['park', 'walking', 'jogging', 'hiking', 'travel'] },

    /* ---------- 난이도 5 기출 정리 — 난이도 3~4의 14~15번 2문항 세트 ----------
       14번: 새 비교 문항 · 15번: 같은 주제로 상대에게 질문하기(기존엔 새 ask 문항). */
    { id: 'x5m_movie',    label: '영화 · 관람 방식과 예매',  items: ['x5mv05', 'md02'], topics: ['movie', 'concert', 'performance'] },
    { id: 'x5m_travel',   label: '여행 · 과거와 지금',       items: ['x5tr07', 'md08'], topics: ['travel', 'trip_domestic', 'trip_overseas'] },
    { id: 'x5m_home',     label: '집 · 구조 변화와 이사',    items: ['x5hm04', 'md10'], topics: ['home', 'rent', 'family'] },
    { id: 'x5m_park',     label: '공원 · 아이와 어른',       items: ['x5pk07', 'md20'], topics: ['park'] },
    { id: 'x5m_cafe',     label: '카페 · 과거와 지금',       items: ['x5cf05', 'md04'], topics: ['cafe', 'food'] }
  ],

  /* ---------- 어드밴스 (비교·분석 → 사회 이슈, 난이도 5~6 전용) ----------
     level 5 = 일상·기술·환경·소비·여가처럼 내 생활과 이어지는 비교/의견
     level 6 = 정책·사회구조·노동시장처럼 사회 전체를 다루는 이슈
     난이도 5는 level 5 세트만, 난이도 6은 전부 사용한다(실제 5-5와 6-6의 차이). */
  advanced: [
    { id: 'ad_tech',      label: '기술·정보',   level: 5, items: ['tc06', 'tc07'], topics: ['tech', 'mobile', 'internet', 'ai'] },
    { id: 'ad_work',      label: '일하는 방식', level: 5, items: ['wo13', 'wo14'], topics: ['work'] },
    { id: 'ad_home',      label: '주거·부동산', level: 6, items: ['ho13', 'ho14'], topics: ['home', 'rent', 'family', 'roommate', 'dorm', 'interior', 'furniture'] },
    { id: 'ad_transit',   label: '교통·도시',   level: 6, items: ['trn08', 'trn09'], topics: ['transit', 'traffic', 'drive', 'geography', 'appointment'] },
    { id: 'ad_env',       label: '환경·기후',   level: 5, items: ['cl05', 'cl06'], topics: ['climate', 'airquality', 'environment', 'recycling', 'weather'] },
    { id: 'ad_shopping',  label: '소비·유통',   level: 5, items: ['sh11', 'sh12'], topics: ['shopping', 'fashion', 'appliance', 'subscription', 'furniture'] },
    { id: 'ad_travel',    label: '여행·관광',   level: 6, items: ['tr13', 'tr14'], topics: ['travel', 'trip_domestic', 'trip_overseas', 'biz', 'biz_overseas', 'staycation'] },
    { id: 'ad_health',    label: '건강·의료',   level: 6, items: ['hl07', 'hl08'], topics: ['health', 'exercise', 'noexercise', 'gym', 'swimming', 'jogging', 'hiking', 'cycling', 'golf', 'yoga', 'soccer', 'badminton', 'tennis', 'walking'] },
    { id: 'ad_education', label: '교육·진로',   level: 6, items: ['is04', 'is11'], topics: ['school'] },
    { id: 'ad_media',     label: '미디어·콘텐츠', level: 5, items: ['mv05', 'mv06'], topics: ['movie', 'music', 'concert', 'performance', 'game', 'reading'] },

    /* ---------- 14~15번 2차 ---------- */
    { id: 'ad_jobs_ai',   label: 'AI와 일자리',   level: 6, items: ['ad201', 'ad202'], topics: ['ai', 'work', 'tech'] },
    { id: 'ad_single',    label: '1인 가구',      level: 5, items: ['ad203', 'ad204'], topics: ['single', 'home', 'rent', 'family'] },
    { id: 'ad_green',     label: '친환경 소비',   level: 5, items: ['ad205', 'ad206'], topics: ['green', 'environment', 'shopping', 'recycling'] },
    { id: 'ad_remote',    label: '원격근무',      level: 5, items: ['ad207', 'ad208'], topics: ['remote', 'work', 'tech'] },
    { id: 'ad_content',   label: '콘텐츠 소비',   level: 5, items: ['ad209', 'ad210'], topics: ['content', 'movie', 'mobile', 'internet'] },
    { id: 'ad_family',    label: '가족 형태',     level: 6, items: ['ad211', 'ad212'], topics: ['family', 'holiday', 'home'] },
    { id: 'ad_edu_ai',    label: 'AI 시대 교육',  level: 5, items: ['ad213', 'ad214'], topics: ['eduai', 'school', 'ai'] },

    /* ---------- 난이도 5 기출 정리 — 14~15번 어드밴스(level 5) ----------
       난이도 5에서 실제로 출제되는 세트. 비교·분석 → 사회 이슈·의견 구조. */
    { id: 'x5a_phone',    label: '스마트폰 · 변화와 이슈', level: 5, items: ['x5tc07', 'x5tc12'], topics: ['tech', 'mobile'] },
    { id: 'x5a_industry', label: '산업 · 이슈와 성장', level: 5, items: ['x5tc06', 'x5tc08'], topics: ['industry', 'tech'] },
    { id: 'x5a_movie',    label: '영화 · 관람 변화와 산업', level: 5, items: ['x5mv05', 'x5mv06'], topics: ['movie'] },
    { id: 'x5a_travel',   label: '여행 · 변화와 비용 문제', level: 5, items: ['x5tr07', 'x5tr08'], topics: ['travel'] },
    { id: 'x5a_recycle',  label: '재활용 · 변화와 뉴스 이슈', level: 5, items: ['x5rc04', 'x5rc05'], topics: ['recycling', 'environment'] },
    { id: 'x5a_home',     label: '주거 · 구조 변화와 임대료', level: 5, items: ['x5hm08', 'x5hm09'], topics: ['home', 'rent'] },
    { id: 'x5a_park',     label: '공원 · 이용자와 문제', level: 5, items: ['x5pk04', 'x5pk05'], topics: ['park'] }
  ]
};

/* 세트를 id 로 찾는다 */
function comboSetById(id) {
  if (!id) return null;
  const all = [].concat(COMBO_SETS.survey, COMBO_SETS.drop, COMBO_SETS.roleplay, COMBO_SETS.mid, COMBO_SETS.advanced);
  for (let i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
  return null;
}
