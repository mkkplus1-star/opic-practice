/* ============================================================
   콤보 세트 정의 — 실제 OPIc 출제 구조 그대로
   ------------------------------------------------------------
   실제 시험은 같은 주제 3문항이 한 세트로 이어진다.

     1번        자기소개 (워밍업·채점 제외)
     콤보 1 (2~4)   서베이 A : 묘사 → 습관/루틴 → 과거 경험
     콤보 2 (5~7)   서베이 B : 다른 주제로 한 세트 더
     콤보 3 (8~10)  돌발     : 현황/묘사 → 변화·비교 → 과거 경험
     콤보 4 (11~13) 롤플레이 : 질문하기 → 문제·대안 → 비슷한 경험
     콤보 5 (14~15) 어드밴스 : 비교·분석 → 사회 이슈·의견

   **2026-12-10 사용자 지시**: 창작 문항을 모두 빼고, 출처가 확인된
   문항(엑셀 135문항 + 응시 후기·기출 정리글에서 확인한 문항)으로만
   세트를 짰다. 세트에 들어가는 문항 id 는 전부 js/questions-13.js·
   questions-14.js·roleplay-4.js·roleplay-5.js·questions-15.js 에 있다.
   2026-12-10 오후 보강분(questions-15.js)은 응시 후기에서 확인한 질문과,
   후기가 없어 OPIc 패턴으로 채운 보충 문항(gap_fill)을 함께 담고 있다.
   문항별 구분은 work/audit/gap_sources.json 에 있다.
   세트 별 출처는 work/audit/sets.json 에 문항별 출처와 함께 남긴다.
   ============================================================ */

/* 서베이 항목 id → 콤보 세트 id (data.js 의 SURVEY items 와 짝)
   직업·학생·독서·게임 등 2026-12-10 보강 전에는 콤보가 없던 항목도 이제
   자기 주제 세트를 갖는다. '일 경험 없음'·'학생 아님'처럼 주제 태그가
   없는 항목만 null 이다. */
const SURVEY_SET = {
  office: 'sv_work',
  pro: 'sv_work',
  eng: 'sv_work',
  self: 'sv_work',
  teacher: 'sv_work',
  nowork: null,
  student: 'sv_school',
  notstudent: null,
  degree: 'sv_school',
  lifelong: 'sv_school',
  language: 'sv_lang120',
  alone: 'x5s_home',
  family: 'x5s_home',
  roommate: 'x5s_home',
  dorm: 'x5s_home',
  movie: 'x5s_movie',
  performance: 'sv_perf120',
  concert: 'sv_perf120',
  museum: 'sv_museum',
  park: 'x5s_park',
  beach: 'sv_beach120',
  cafe: 'x5s_cafe',
  camping: 'sv_camp120',
  game: 'sv_game',
  shopping: 'sv_shop120',
  sportsview: 'sv_sports120',
  drive: 'sv_drive',
  volunteer: 'sv_volunteer',
  interior: 'x5s_interior',
  tv: 'sv_tv',
  reality: 'sv_reality',
  news: 'sv_news',
  bar: 'sv_bar',
  music: 'x5s_music',
  instrument: 'sv_instrument',
  singing: 'sv_singing',
  reading: 'sv_reading',
  cooking: 'sv_cook120',
  photography: 'sv_photo',
  writing: 'sv_writing',
  drawing: 'sv_drawing',
  pet: 'sv_pet',
  stock: 'sv_stock',
  dance: 'sv_dance',
  gardening: 'sv_garden',
  jogging: 'sv_jog120',
  walking: 'sv_walk120',
  gym: 'sv_gym120',
  swimming: 'sv_swim120',
  cycling: 'sv_cycling',
  hiking: 'sv_hike120',
  golf: 'sv_golf',
  yoga: 'sv_yoga120',
  soccer: 'sv_soccer',
  badminton: 'sv_badminton',
  tennis: 'sv_tennis',
  noexercise: null,
  baseball: 'sv_baseball',
  trip_domestic: 'x5s_trip_domestic',
  trip_overseas: 'x5s_trip_overseas',
  staycation: 'x5s_staycation',
  biz_domestic: 'x5s_hotel',
  biz_overseas: 'x5s_hotel'
};

/* 서베이 항목 id → 두 번째 콤보 세트 (같은 주제를 다른 각도로) */
const SURVEY_EXTRA = {
  cafe: ['x6s_cafe2'],
  movie: ['sv_movie120'],
  music: ['sv_music120'],
  park: ['x5s_park', 'x6s_park2'],
  alone: ['sv_home120', 'sv_home_role', 'sv_home2'],
  family: ['sv_home120', 'sv_home_role', 'sv_home2'],
  roommate: ['sv_home120', 'sv_home_role', 'sv_home2'],
  dorm: ['sv_home120', 'sv_home_role', 'sv_home2'],
  trip_domestic: ['x5s_hotel', 'x5s_staycation', 'x6s_trip_domestic2'],
  trip_overseas: ['x5s_hotel'],
  staycation: ['x5s_staycation2'],
  shopping: ['sv_fashion'],
  pet: ['sv_pet2'],
  walking: ['sv_walk120'],
  jogging: ['sv_jog120'],
  hiking: ['sv_hike120'],
  cooking: ['sv_cook2'],
  performance: ['sv_perf2'],
  concert: ['sv_perf2'],
  /* 2026-12-18 — 2025~2026 응시 후기로 확인한 두 번째 각도 */
  student: ['sv_school2'],
  degree: ['sv_school2'],
  lifelong: ['sv_school2'],
  game: ['sv_game2'],
  badminton: ['sv_badminton2'],
  tv: ['sv_tv2']
};

/* 운동 관련 서베이 항목 — 이 중 하나라도 고르지 않았거나 "운동을 전혀 하지 않음"만
   골랐다면 출제 엔진은 운동 콤보·운동 롤플레이·운동 어드밴스를 후보에서 전부 뺀다. */
const EXERCISE_PICK_IDS = ['jogging', 'walking', 'gym', 'swimming', 'cycling', 'hiking',
  'golf', 'yoga', 'soccer', 'badminton', 'tennis', 'baseball', 'noexercise'];
const EXERCISE_TOPICS = ['exercise', 'jogging', 'walking', 'gym', 'swimming', 'cycling', 'hiking',
  'golf', 'yoga', 'soccer', 'badminton', 'tennis', 'baseball', 'noexercise'];

const COMBO_SETS = {
  /* 서베이 : 내가 고른 항목 (2~4·5~7번) */
  survey: [
    { id: 'x5s_park', label: '공원 · 좋아하는 공원', pick: ['park'], items: ['x5pk01', 'x5pk02', 'x5pk03'], topics: ['park'] },
    /* 2026-12-12 — 공원 두 번째 각도: 좋아하는 공원 묘사 → 공원에서 하는 일 → 최근에 간 공원.
       세 번째 발문(pk08)은 오픽만수르 2023-04-12 공원 스크립트의 기출 발문 그대로. */
    { id: 'x6s_park2', label: '공원 · 최근 방문', pick: ['park'], items: ['x5pk01', 'x5pk02', 'pk08'], topics: ['park'] },
    { id: 'x5s_cafe', label: '카페 · 단골 카페', pick: ['cafe'], items: ['x5cf01', 'x5cf02', 'x5cf04'], topics: ['cafe', 'food'] },
    /* 2026-12-12 — 카페 두 번째 각도(실제 4-4 시험 5·6·7번): 동네 카페 묘사 → 사람들이 카페에서 하는 일 → 카페에서 기억나는 일. */
    { id: 'x6s_cafe2', label: '카페 · 사람들이 카페에서 하는 일', pick: ['cafe'], items: ['x5cf03', 'cf11', 'x5cf06'], topics: ['cafe'] },
    { id: 'x5s_movie', label: '영화 · 장르와 극장', pick: ['movie'], items: ['x5mv01', 'x5mv07', 'x5mv03'], topics: ['movie'] },
    { id: 'x5s_music', label: '음악 · 장르와 계기', pick: ['music'], items: ['x5mu01', 'x5mu05', 'x5mu02'], topics: ['music'] },
    { id: 'x5s_trip_domestic', label: '국내여행 · 좋아하는 곳', pick: ['trip_domestic'], items: ['x5tr01', 'x5tr06', 'x5tr02'], topics: ['trip_domestic', 'travel'] },
    /* 2026-12-12 — 국내여행 콤보를 실제 시험 구성(자주 가는 곳 → 어렸을 때 간 여행 → 여행 중 에피소드)으로 재구성.
       세 문항 모두 이미 있던 기출이고 새 발문은 없다. */
    { id: 'x6s_trip_domestic2', label: '국내여행 · 자주 가는 곳과 에피소드', pick: ['trip_domestic'], items: ['x5tr01', 'x5tr02', 'x5tr03'], topics: ['trip_domestic', 'travel'] },
    { id: 'x5s_trip_overseas', label: '해외여행 · 인기 여행지', pick: ['trip_overseas'], items: ['x5tr09', 'x5tr05', 'x5tr10'], topics: ['trip_overseas', 'travel'] },
    { id: 'x5s_hotel', label: '호텔 · 시설과 도착 루틴', pick: ['trip_domestic', 'trip_overseas', 'biz_domestic', 'biz_overseas'], items: ['x5tr13', 'x5tr15', 'x5tr14'], topics: ['travel', 'hotel', 'biz'] },
    { id: 'x5s_home', label: '집 · 지금 사는 집', pick: ['alone', 'family', 'roommate', 'dorm'], items: ['x5hm02', 'x5hm03', 'x5hm07'], topics: ['home', 'family'] },
    /* 2026-12-12 — 집 두 번째 각도(이니오픽 housing 기출): 어린 시절 집과 동네 묘사 → 그 집과 지금 집 비교
       → 동네 변화 비교. */
    { id: 'sv_home2', label: '집 · 어린 시절 집과 동네', pick: ['alone', 'family', 'roommate', 'dorm'], items: ['hh01', 'x5hm04', 'x5hm05'], topics: ['home', 'family'] },
    { id: 'x5s_staycation', label: '집휴가 · 집에서 하는 일', pick: ['staycation'], items: ['x5hm02', 'x5hm12', 'x5hm01'], topics: ['staycation', 'home'] },
    { id: 'x5s_staycation2', label: '집휴가 · 집에서 쉬는 이유', pick: ['staycation'], items: ['x5hm02', 'x5hm11', 'x5hm01'], topics: ['staycation', 'home'] },
    { id: 'x5s_interior', label: '집 꾸미기 · 가구', pick: ['interior'], items: ['x5fu01', 'x5fu02', 'x5fu04'], topics: ['interior', 'furniture', 'home'] },
    { id: 'sv_tv', label: 'TV · 저녁과 채널', pick: ['tv'], items: ['tv01', 'tv02', 'tv03'], topics: ['tv'] },
    { id: 'sv_reality', label: '리얼리티쇼 · 보는 이유', pick: ['reality'], items: ['rl01', 'rl02', 'rl03'], topics: ['reality'] },
    { id: 'sv_bar', label: '술집 · 동네 단골', pick: ['bar'], items: ['br01', 'br02', 'br03'], topics: ['bar'] },
    { id: 'sv_baseball', label: '야구 · 배우고 즐기기', pick: ['baseball'], items: ['bb01', 'bb02', 'bb03'], topics: ['baseball', 'exercise'] },
    { id: 'sv_news', label: '뉴스 · 어디서 듣나', pick: ['news'], items: ['nw01', 'nw02', 'nw03'], topics: ['news'] },
    { id: 'sv_walk120', label: '걷기 · 동네 산책로', pick: ['walking'], items: ['v001', 'v002', 'v003'], topics: ['walking', 'park'] },
    { id: 'sv_jog120', label: '조깅 · 시작과 고려할 점', pick: ['jogging'], items: ['v006', 'v007', 'v008'], topics: ['jogging', 'exercise'] },
    { id: 'sv_gym120', label: '헬스 · 시설과 루틴', pick: ['gym'], items: ['v010', 'v011', 'v012'], topics: ['gym', 'exercise'] },
    { id: 'sv_swim120', label: '수영 · 풀과 루틴', pick: ['swimming'], items: ['v016', 'v017', 'v018'], topics: ['swimming', 'exercise'] },
    { id: 'sv_yoga120', label: '요가 · 옷과 시작', pick: ['yoga'], items: ['v019', 'v020', 'v021'], topics: ['yoga', 'exercise'] },
    { id: 'sv_hike120', label: '하이킹 · 준비와 기억', pick: ['hiking'], items: ['v024', 'v025', 'v026'], topics: ['hiking', 'exercise'] },
    { id: 'sv_camp120', label: '캠핑 · 장소와 준비물', pick: ['camping'], items: ['v039', 'v040', 'v041'], topics: ['camping'] },
    { id: 'sv_beach120', label: '해변 · 좋아하는 바닷가', pick: ['beach'], items: ['v035', 'v036', 'v037'], topics: ['beach'] },
    { id: 'sv_shop120', label: '쇼핑 · 습관과 문제', pick: ['shopping'], items: ['v042', 'v043', 'v044'], topics: ['shopping'] },
    { id: 'sv_cook120', label: '요리 · 잘하는 음식', pick: ['cooking'], items: ['v048', 'v049', 'v050'], topics: ['cooking', 'food'] },
    { id: 'sv_movie120', label: '영화 · 함께 보는 사람', pick: ['movie'], items: ['v052', 'v053', 'v054'], topics: ['movie'] },
    { id: 'sv_music120', label: '음악 · 취향과 듣는 방식', pick: ['music'], items: ['v060', 'v061', 'v062'], topics: ['music'] },
    { id: 'sv_home120', label: '집 · 이사와 문제', pick: ['alone', 'family', 'roommate', 'dorm'], items: ['v063', 'v064', 'v065'], topics: ['home', 'rent'] },
    { id: 'sv_lang120', label: '외국어 · 수업과 첫인상', pick: ['language'], items: ['v112', 'v113', 'v114'], topics: ['language', 'school'] },
    { id: 'sv_perf120', label: '공연 · 무대와 관객', pick: ['concert', 'performance'], items: ['v057', 'v058', 'v059'], topics: ['concert', 'performance', 'music'] },
    { id: 'sv_sports120', label: '스포츠 관람 · 야구', pick: ['sportsview'], items: ['v032', 'v033', 'v034'], topics: ['sportsview', 'exercise'] },
    { id: 'sv_work', label: '직업 · 일과 프로젝트', pick: ['office', 'pro', 'eng', 'self', 'teacher'], items: ['wk01', 'wk02', 'wk03'], topics: ['work'] },
    { id: 'sv_school', label: '학생 · 전공과 수업', pick: ['student', 'degree', 'lifelong'], items: ['sc01', 'sc02', 'sc03'], topics: ['school'] },
    { id: 'sv_reading', label: '독서 · 장르와 계기', pick: ['reading'], items: ['dq01', 'dq02', 'dq03'], topics: ['reading'] },
    { id: 'sv_game', label: '게임 · 종류와 규칙', pick: ['game'], items: ['gm01', 'gm02', 'gm03'], topics: ['game'] },
    { id: 'sv_museum', label: '박물관 · 작품과 방문', pick: ['museum'], items: ['ms01', 'ms02', 'ms03'], topics: ['museum'] },
    { id: 'sv_drive', label: '드라이브 · 차 안 풍경', pick: ['drive'], items: ['dv01', 'dv02', 'dv03'], topics: ['drive'] },
    { id: 'sv_photo', label: '사진 · 카메라와 대상', pick: ['photography'], items: ['ph01', 'ph02', 'ph03'], topics: ['photography'] },
    { id: 'sv_writing', label: '글쓰기 · 쓰는 글과 계기', pick: ['writing'], items: ['wr01', 'wr02', 'wr03'], topics: ['writing'] },
    { id: 'sv_drawing', label: '그림 · 재료와 습관', pick: ['drawing'], items: ['dr01', 'dr02', 'dr03'], topics: ['drawing'] },
    { id: 'sv_instrument', label: '악기 · 배우고 연주하기', pick: ['instrument'], items: ['in01', 'in02', 'in03'], topics: ['instrument'] },
    { id: 'sv_singing', label: '노래 · 혼자와 함께', pick: ['singing'], items: ['sg01', 'sg02', 'sg03'], topics: ['singing'] },
    { id: 'sv_pet', label: '반려동물 · 하루와 입양', pick: ['pet'], items: ['pt01', 'pt02', 'pt03'], topics: ['pet'] },
    { id: 'sv_volunteer', label: '자원봉사 · 하는 일과 참여', pick: ['volunteer'], items: ['vo01', 'vo02', 'vo03'], topics: ['volunteer'] },
    { id: 'sv_stock', label: '주식 · 종목과 원칙', pick: ['stock'], items: ['st01', 'st02', 'st03'], topics: ['stock'] },
    { id: 'sv_dance', label: '춤 · 지금과 과거', pick: ['dance'], items: ['dc01', 'dc02', 'dc03'], topics: ['dance'] },
    { id: 'sv_garden', label: '식물 · 기르는 법', pick: ['gardening'], items: ['gd01', 'gd02', 'gd03'], topics: ['gardening'] },
    { id: 'sv_cycling', label: '자전거 · 장비와 라이딩', pick: ['cycling'], items: ['cy01', 'cy02', 'cy03'], topics: ['cycling'] },
    { id: 'sv_golf', label: '골프 · 코스와 라운드', pick: ['golf'], items: ['gf01', 'gf02', 'gf03'], topics: ['golf'] },
    { id: 'sv_soccer', label: '축구 · 팀과 경기', pick: ['soccer'], items: ['so01', 'so02', 'so03'], topics: ['soccer'] },
    { id: 'sv_badminton', label: '배드민턴 · 장소와 경기', pick: ['badminton'], items: ['bd01', 'bd02', 'bd03'], topics: ['badminton'] },
    { id: 'sv_tennis', label: '테니스 · 코트와 선수', pick: ['tennis'], items: ['tn01', 'tn02', 'tn03'], topics: ['tennis'] },
    { id: 'sv_cook2', label: '요리 · 잘하는 음식과 과정', pick: ['cooking'], items: ['ck01', 'ck02', 'ck03'], topics: ['cooking', 'food'] },
    { id: 'sv_perf2', label: '공연 · 관람과 기억', pick: ['concert', 'performance'], items: ['pf01', 'pf02', 'pf03'], topics: ['concert', 'performance', 'music'] },
    { id: 'sv_fashion', label: '패션 · 옷차림과 유행', pick: ['shopping'], items: ['x5fs01', 'x5fs02', 'x5fs03'], topics: ['fashion', 'shopping'] },
    { id: 'sv_home_role', label: '집안일 · 어릴 적 역할과 기억', pick: ['alone', 'family', 'roommate', 'dorm'], items: ['x5hw03', 'hm03', 'x5hw05'], topics: ['home', 'housework'] },
    { id: 'sv_pet2', label: '반려동물 · 첫 주와 하루', pick: ['pet'], items: ['pt11', 'pt12', 'pt13'], topics: ['pet'] },
    /* 2026-12-18 — 2026-11-15 대학연합 실제 시험(school 돌발) 복기: 선생님 묘사 → 프로젝트 → 재미있는 일 */
    { id: 'sv_school2', label: '학교 · 선생님과 프로젝트', pick: ['student', 'degree', 'lifelong'], items: ['sc11', 'sc12', 'sc13'], topics: ['school'] },
    /* 2026-12-18 — 같은 시험 게임 콤보: 종류와 규칙(기존 gm01) → 게임할 때 마음가짐 → 옛날 게임과 지금 게임 비교 */
    { id: 'sv_game2', label: '게임 · 마음가짐과 변화', pick: ['game'], items: ['gm01', 'gm12', 'gm13'], topics: ['game'] },
    /* 2026-12-18 — 2026-02-09 IH 후기 배드민턴 콤보: 장소 묘사 → 준비물과 루틴 → 경험 */
    { id: 'sv_badminton2', label: '배드민턴 · 준비와 경험', pick: ['badminton'], items: ['bd01', 'bd11', 'bd02'], topics: ['badminton', 'exercise'] },
    /* 2026-12-18 — 2026-09-06 복기 TV쇼 콤보: 좋아하는 쇼 → 최근에 본 쇼 → 어릴 때와 지금 비교 */
    { id: 'sv_tv2', label: 'TV · 좋아하는 쇼와 변화', pick: ['tv'], items: ['tv11', 'tv03', 'tv12'], topics: ['tv'] }
  ],

  /* 돌발 : 서베이와 무관하게 나오는 생활 주제 (8~10번) */
  drop: [
    { id: 'x5d_bank', label: '은행 · 계좌와 업무', items: ['x5bk01', 'x5bk03', 'x5bk04'], topics: ['bank'] },
    { id: 'x5d_bank2', label: '은행 · 방문 업무와 사건', items: ['x5bk01', 'x5bk02', 'x5bk04'], topics: ['bank'] },
    { id: 'x5d_salon', label: '헤어살롱 · 단골과 사건', items: ['x5sa01', 'x5sa02', 'x5sa04'], topics: ['salon'] },
    { id: 'x5d_housework', label: '집안일 · 분담과 루틴', items: ['x5hw01', 'x5hw02', 'x5hw03'], topics: ['housework'] },
    { id: 'x5d_housework2', label: '집안일 · 실수와 어릴 적', items: ['x5hw01', 'x5hw02', 'x5hw04'], topics: ['housework'] },
    { id: 'x5d_health', label: '건강 · 사람과 습관', items: ['x5hl01', 'x5hl02', 'x5hl06'], topics: ['health'] },
    { id: 'x5d_health2', label: '건강 · 건강식과 마지막 한 끼', items: ['x5hl05', 'x5hl02', 'x5hl07'], topics: ['health'] },
    { id: 'x5d_health3', label: '건강 · 효과 있었던 방법', items: ['x5hl03', 'x5hl02', 'x5hl06'], topics: ['health'] },
    { id: 'x5d_transit', label: '대중교통 · 변화와 경험', items: ['x5tn01', 'x5tn02', 'x5tn03'], topics: ['transit'] },
    { id: 'x5d_geo', label: '지형 · 자연과 기억', items: ['x5ge01', 'x5wt02', 'x5ge02'], topics: ['geography', 'weather'] },
    { id: 'x5d_weather', label: '날씨 · 계절과 극한 날씨', items: ['x5wt01', 'x5wt02', 'x5wt03'], topics: ['weather', 'season'] },
    { id: 'x5d_weather2', label: '날씨 · 오늘과 지난 일', items: ['x5wt04', 'x5wt02', 'x5wt03'], topics: ['weather', 'season'] },
    { id: 'x5d_food', label: '음식 · 대표 음식과 에피소드', items: ['x5fd01', 'x5fd04', 'x5fd03'], topics: ['food'] },
    { id: 'x5d_restaurant', label: '식당 · 단골과 그날의 일', items: ['x5fd06', 'x5fd02', 'x5fd07'], topics: ['restaurant', 'food'] },
    { id: 'x5d_recycling', label: '재활용 · 제도와 내 습관', items: ['x5rc01', 'x5rc02', 'x5rc03'], topics: ['recycling', 'environment'] },
    { id: 'x5d_tech', label: '휴대폰 · 기능과 변화', items: ['x5tc01', 'x5tc02', 'x5tc10'], topics: ['tech', 'mobile'] },
    { id: 'x5d_appliance', label: '생활 가전 · 편리함과 고장', items: ['x5tc03', 'x5tc11', 'x5tc13'], topics: ['appliance', 'tech'] },
    { id: 'x5d_cafe', label: '동네 카페 · 처음 간 카페', items: ['x5cf03', 'x5cf08', 'x5cf06'], topics: ['cafe'] },
    { id: 'x5d_cafe2', label: '카페 · 테이크아웃과 사건', items: ['x5cf07', 'x5cf08', 'x5cf06'], topics: ['cafe'] },
    { id: 'x5d_music', label: '음악 · 장르와 공연 기기', items: ['x5mu07', 'x5mu06', 'x5mu09'], topics: ['music', 'concert'] },
    { id: 'dr_neighborcountry', label: '이웃나라 · 가까운 나라', items: ['nc01', 'nc02', 'nc03'], topics: ['neighborcountry'] },
    { id: 'dr_dentist', label: '치과 · 정기 검진', items: ['dn01', 'dn02', 'dn03'], topics: ['dentist', 'health'] },
    { id: 'dr_internet120', label: '인터넷 · 쓰는 일과 처음', items: ['v068', 'v069', 'v070'], topics: ['internet'] },
    { id: 'dr_tech120', label: '기술 · 기기와 고장', items: ['v072', 'v073', 'v074'], topics: ['tech', 'appliance'] },
    { id: 'dr_holiday120', label: '명절 · 설명과 경험', items: ['v081', 'v082', 'v083'], topics: ['holiday'] },
    { id: 'dr_anniv120', label: '기념일 · 지키는 방식', items: ['v085', 'v086', 'v087'], topics: ['anniversary', 'holiday'] },
    { id: 'dr_appt120', label: '약속·예약 · 잡고 지키기', items: ['v090', 'v091', 'v092'], topics: ['appointment'] },
    { id: 'dr_community120', label: '지역 행사 · 장소와 변화', items: ['v109', 'v110', 'v111'], topics: ['community'] },
    { id: 'dr_party', label: '파티·모임 · 축하와 준비', items: ['pp01', 'pp02', 'pp03'], topics: ['gathering'] },
    { id: 'dr_tech2', label: '기술 · 5년 사이 변화와 의존', items: ['tc21', 'tc22', 'tc23'], topics: ['tech', 'mobile'] },
    { id: 'dr_hospital', label: '병원 · 방문과 변화', items: ['hp01', 'hp02', 'hp03'], topics: ['health'] },
    /* 2026-12-12 — 병원 두 번째 각도: 병원·의사·간호사 묘사 → 병원 가는 루틴 → 최근 진료 경험(치료 전후). */
    { id: 'dr_hospital2', label: '병원 · 묘사와 최근 진료', items: ['hp04', 'hp01', 'hp05'], topics: ['health'] },
    { id: 'dr_commute', label: '교통 · 출퇴근과 지연', items: ['cm01', 'cm02', 'cm03'], topics: ['transit', 'drive'] },
    { id: 'dr_season', label: '날씨 · 계절과 옷차림', items: ['sn01', 'sn02', 'sn03'], topics: ['weather', 'season'] },
    { id: 'dr_holiday2', label: '명절 · 음식과 변화', items: ['hd01', 'hd02', 'hd03'], topics: ['holiday'] },
    { id: 'dr_appointment2', label: '약속 · 연락과 늦은 경험', items: ['ap01', 'ap02', 'ap03'], topics: ['appointment'] },
    { id: 'dr_online', label: '인터넷 · 사이트와 영상', items: ['on01', 'on02', 'on03'], topics: ['internet'] },
    { id: 'dr_salon2', label: '미용실 · 스타일 관리', items: ['x5sa03', 'sa11', 'sa12'], topics: ['salon'] },
    { id: 'dr_restaurant2', label: '식당 · 동네 맛집과 최근 방문', items: ['x5fd08', 'rs01', 'x5fd07'], topics: ['restaurant', 'food'] },
    { id: 'dr_phone', label: '휴대폰 · 통화 습관과 변화', items: ['v075', 'v076', 'v077'], topics: ['phone'] },
    { id: 'dr_bar', label: '술집 · 바텐더와 첫 방문', items: ['br11', 'br12', 'br02'], topics: ['bar'] },
    { id: 'dr_concert2', label: '공연 · 라이브와 예매 취소', items: ['x5mu04', 'x5mu08', 'x5mu09'], topics: ['concert', 'performance'] },
    /* 2026-12-12 — 기술 돌발 기출 콤보 (사람들이 쓰는 기술 → 기술 하나의 10년 변화 → 기기 고장 경험).
       세 문항 모두 https://m.blog.naver.com/sampi52/222876281289 의 영어 발문 그대로. */
    { id: 'x6d_tech', label: '기술 · 쓰는 기술과 10년 변화', items: ['tc31', 'tc32', 'tc33'], topics: ['tech', 'internet'] },
    /* 2026-12-18 — 2026-09-06 복기의 Workplace 세트: 지역 직장 묘사 → 직장 환경 변화 → 첫 직장 */
    { id: 'x6d_work', label: '직장 · 환경 묘사와 첫 직장', items: ['wk11', 'wk12', 'wk13'], topics: ['work', 'biz'] },
    /* 2026-12-18 — 2026-05-10 AL 후기: 쓰는 휴대폰을 고른 과정 → 5년 사이 변화 → 기술 고장 경험 */
    { id: 'x6d_phone', label: '휴대폰 · 고른 과정과 변화', items: ['mp11', 'tc21', 'x5tc10'], topics: ['mobile', 'tech'] }
  ],

  /* 롤플레이 (11~13번) */
  roleplay: [
    { id: 'rp_mp3', label: '음악 기기 구매·고장', items: ['rp301', 'rp302', 'rp303'], topics: ['music', 'tech', 'device'] },
    /* 2026-12-12 — 실제 시험 MP3 롤플레이 3문항(친구에게 질문 → 빌린 MP3 고장 대안 → 기기 고장 경험).
       11·12번은 매장이 아니라 친구에게 거는 전화라 rp301·rp302 와 다른 문항으로 넣었다. */
    { id: 'rp_mp3friend', label: 'MP3 플레이어 · 친구에게 묻고 고장 대안', items: ['rp332', 'rp333', 'rp334'], topics: ['music', 'tech', 'appliance'] },
    { id: 'rp_parkclose', label: '공원 약속·휴장', items: ['rp304', 'rp305', 'rp306'], topics: ['park'] },
    { id: 'rp_directions', label: '길 안내·공사', items: ['rp307', 'rp308', 'rp309'], topics: ['drive', 'transit', 'park'] },
    { id: 'rp_lockeddoor', label: '늦은 도착·문 잠김', items: ['rp310', 'rp311', 'rp312'], topics: ['travel', 'trip_domestic', 'trip_overseas'] },
    { id: 'rp_bikegears', label: '자전거 구매·기어', items: ['rp313', 'rp314', 'rp315'], topics: ['cycling', 'shopping', 'exercise'] },
    { id: 'rp_hiketrail', label: '등산 코스·분실', items: ['rp316', 'rp317', 'rp318'], topics: ['hiking', 'park', 'exercise'] },
    { id: 'rp_abroadgeo', label: '해외 친구·여행 취소', items: ['rp319', 'rp320', 'rp321'], topics: ['travel', 'trip_overseas', 'geography'] },
    { id: 'rp_bizhotel', label: '출장 호텔·취소', items: ['rp322', 'rp323', 'rp324'], topics: ['travel', 'biz', 'hotel'] },
    { id: 'rp_delivery', label: '배달 주문·오배송', items: ['rp325', 'rp326', 'rp327'], topics: ['food', 'restaurant'] },
    { id: 'rp_dentistpain', label: '치과 예약·급성 통증', items: ['rp328', 'rp329', 'rp330'], topics: ['dentist', 'health'] },
    { id: 'rp_hike120', label: '하이킹 날씨·취소', items: ['v028', 'v029', 'v030'], topics: ['hiking', 'exercise'] },
    { id: 'rp_museum120', label: '박물관 약속', items: ['v093', 'v094', 'v095'], topics: ['museum', 'appointment'] },
    { id: 'rp_study120', label: '공부 장소·함께 공부', items: ['v096', 'v097', 'v098'], topics: ['study', 'appointment'] },
    { id: 'rp_houseguest120', label: '집에 손님·저녁', items: ['v099', 'v100', 'v101'], topics: ['houseguest', 'gathering', 'home'] },
    { id: 'rp_doctor', label: '병원 예약·일정 변경', items: ['dq01', 'dq02', 'dq03'], topics: ['appointment', 'health'] },
    { id: 'rp_homerepair', label: '집 수리·부동산 문의', items: ['rq01', 'rq02', 'x5hm06'], topics: ['home', 'rent'] },
    { id: 'rp_carrental', label: '렌터카·면허 문제', items: ['rc01', 'rc02', 'x5tr04'], topics: ['travel', 'transit'] },
    { id: 'rp_furniture', label: '가구 구매·오배송', items: ['rf01', 'rf02', 'x5tc13'], topics: ['furniture', 'shopping'] },
    { id: 'rp_pub', label: '처음 가는 펍·지갑 없음', items: ['pb01', 'pb02', 'x5fd03'], topics: ['restaurant', 'bar'] },
    /* 2026-12-12 — 사용자가 실제 시험에서 본 해외여행 롤플레이 3문항 세트
       11번 여행사 문의(x5rp01) → 12번 항공편 취소(rp331, 네이버 블로그 기출)
       → 13번 항공권 취소 경험(v102). 12번만 새 문항이고 나머지는 이미
       출처가 기록된 문항을 그대로 쓰다. */
    { id: 'rp_travelcancel', label: '해외여행 · 여행사 문의와 항공편 취소', items: ['x5rp01', 'rp331', 'v102'], topics: ['trip_overseas', 'travel'] },
    /* 2026-12-18 — 2026-08-28 실제 시험(6-6) 11~13번 그대로: 사원증 발급 질문 → 이름 오타 대안 → 사원증 문제 경험 */
    { id: 'rp_workid', label: '입사 후 사원증 · 발급과 오타', items: ['rp340', 'rp341', 'rp342'], topics: ['work', 'biz'] }
  ],

  /* 난이도 3~4의 14~15번 (비교 → 같은 주제로 질문하기) */
  mid: [
    { id: 'x5m_movie', label: '영화 · 취향 변화와 예매', items: ['x5mv04', 'x5rp05'], topics: ['movie', 'concert', 'performance'] },
    { id: 'x5m_travel', label: '여행 · 과거와 지금', items: ['x5tr07', 'x5rp01'], topics: ['travel', 'trip_domestic', 'trip_overseas'] },
    { id: 'x5m_park', label: '공원 · 아이와 어른', items: ['x5pk04', 'x5rp09'], topics: ['park'] },
    { id: 'x5m_tech', label: '가전 · 첫 기기와 구매 문의', items: ['x5tc02', 'x5rp07'], topics: ['tech', 'mobile', 'appliance'] },
    { id: 'x5m_bank', label: '은행 · 업무 변화와 계좌', items: ['x5bk03', 'x5rp11'], topics: ['bank'] },
    { id: 'x5m_transit', label: '교통 · 변화와 기차표', items: ['x5tn02', 'x5rp03'], topics: ['transit', 'travel'] },
    { id: 'x5m_work', label: '직업 · 변화와 채용 문의', items: ['m_wk01', 'm_wk02'], topics: ['work'] },
    { id: 'x5m_reading', label: '독서 · 종이책과 독서 모임', items: ['m_rd01', 'm_rd02'], topics: ['reading'] },
    { id: 'x5m_instrument', label: '악기 · 비교와 구매 문의', items: ['m_in01', 'm_in02'], topics: ['instrument'] },
    { id: 'x5m_cycling', label: '자전거 · 비교와 구매 문의', items: ['m_cy01', 'm_cy02'], topics: ['cycling'] },
    { id: 'm_home_role', label: '집 · 역할 비교와 질문', items: ['mh01', 'mh02'], topics: ['home', 'family'] },
    { id: 'm_season', label: '날씨 · 특징과 질문', items: ['wf01', 'mw01'], topics: ['weather'] },
    { id: 'm_tech', label: '휴대폰 · 5년 변화와 기능 문의', items: ['tc21', 'mp01'], topics: ['mobile', 'tech'] },
    { id: 'n26m_internet', label: '인터넷 · 경험과 변화', items: ['n26in01', 'n26in02'], topics: ['internet', 'tech'] }
  ],

  /* 어드밴스 (난이도 5~6의 14~15번, 비교·분석 → 사회 이슈) */
  advanced: [
    { id: 'x5a_phone', label: '스마트폰 · 변화와 이슈', level: 5, items: ['x5tc07', 'x5tc12'], topics: ['tech', 'mobile'] },
    { id: 'x5a_industry', label: '산업 · 이슈와 성장', level: 5, items: ['x5tc06', 'x5tc08'], topics: ['industry', 'tech'] },
    { id: 'x5a_movie', label: '영화 · 관람 변화와 산업', level: 5, items: ['x5mv05', 'x5mv06'], topics: ['movie'] },
    { id: 'x5a_travel', label: '여행 · 변화와 비용 문제', level: 5, items: ['x5tr07', 'x5tr08'], topics: ['travel'] },
    { id: 'x5a_recycle', label: '재활용 · 변화와 뉴스 이슈', level: 5, items: ['x5rc04', 'x5rc05'], topics: ['recycling', 'environment'] },
    { id: 'x5a_home', label: '주거 · 구조 변화와 임대료', level: 5, items: ['x5hm08', 'x5hm09'], topics: ['home', 'rent'] },
    { id: 'ad_home2', label: '주택 · 뉴스와 이슈', level: 5, items: ['hh02', 'v064'], topics: ['home', 'rent'] },
    { id: 'x5a_park', label: '공원 · 이용자와 문제', level: 5, items: ['x5pk04', 'x5pk05'], topics: ['park'] },
    { id: 'ad_leisuretech', label: '여가 · 기술이 바꾼 시간', level: 5, items: ['lt01', 'lt02'], topics: ['leisuretech', 'hobby'] },
    { id: 'ad_hiking', label: '하이킹 · 안전과 동행', level: 6, items: ['hk21', 'hk22'], topics: ['hiking', 'exercise'] },
    { id: 'ad_shop120', label: '쇼핑 · 과거와 매장 전략', level: 5, items: ['v046', 'v047'], topics: ['shopping'] },
    { id: 'ad_vacation120', label: '휴가 · 트렌드와 효용', level: 5, items: ['v103', 'v104'], topics: ['vacation', 'travel'] },
    { id: 'ad_city120', label: '도시 · 시골과 일자리', level: 6, items: ['v115', 'v116'], topics: ['city'] },
    { id: 'ad_env120', label: '환경 · 가장 큰 문제와 실천', level: 5, items: ['v107', 'v108'], topics: ['environment'] },
    { id: 'ad_art120', label: '그림 · 화가 비교와 AI 논쟁', level: 5, items: ['ad_art01', 'ad_art02'], topics: ['drawing', 'art'] },
    { id: 'ad_work120', label: '직업 · 제품 변화와 인기', level: 5, items: ['ad_wk01', 'ad_wk02'], topics: ['work', 'industry'] },
    { id: 'a_gathering', label: '모임 · 도시와 시골, 불만', level: 6, items: ['ag01', 'ag02'], topics: ['gathering'] },
    { id: 'a_news', label: '사회 이슈 · 생활비와 SNS', level: 6, items: ['an01', 'an02'], topics: ['issue', 'community'] },
    { id: 'n26a_envtech', label: '환경·기술 · 변화와 의견', level: 5, items: ['n26en01', 'n26tc01'], topics: ['environment', 'tech'] },
    /* 2026-12-18 — 2026-09-06 복기 기술 세트: 요즘 뜨는 새 기술 → AI·GPS가 사회에 미치는 영향 */
    { id: 'ad_technew', label: '기술 · 새 기술과 사회 영향', level: 6, items: ['tc41', 'tc42'], topics: ['tech'] },
    /* 2026-12-18 — 2025-07 실제 응시 15번: 날씨 변화 → 날씨 관련 뉴스 */
    { id: 'ad_weather', label: '날씨 · 변화와 뉴스', level: 5, items: ['x5wt02', 'wt11'], topics: ['weather'] },
    /* 2026-12-18 — 2026-11-18 AL 후기 14·15번: 한 사람 소개 → 두 사람 비교 */
    { id: 'ad_person', label: '가족·친구 · 한 사람 소개와 비교', level: 5, items: ['et11', 'x5et01'], topics: ['family'] }
  ]
};

/* 세트를 id 로 찾는다 */
function comboSetById(id) {
  if (!id) return null;
  const all = [].concat(COMBO_SETS.survey, COMBO_SETS.drop, COMBO_SETS.roleplay, COMBO_SETS.mid, COMBO_SETS.advanced);
  for (let i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
  return null;
}
