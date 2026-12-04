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

/* 서베이 항목 id → 콤보 세트 id (data.js 의 SURVEY items 와 짝) */
const SURVEY_SET = {
  office: 'sv_work', pro: 'sv_work', eng: 'sv_work',
  teacher: 'sv_teacher', self: 'sv_self', nowork: 'sv_nowork',
  student: 'sv_school', recent: 'sv_school_recent',
  old: null, never: null,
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
  badminton: 'sv_badminton', tennis: 'sv_tennis', noexercise: 'sv_noexercise',

  trip_domestic: 'sv_trip_domestic', trip_overseas: 'sv_trip_overseas',
  staycation: 'sv_staycation', biz_domestic: 'sv_biz', biz_overseas: 'sv_biz_overseas'
};

const COMBO_SETS = {

  /* ---------- 서베이 콤보 (묘사 → 습관 → 경험) ---------- */
  survey: [
    { id: 'sv_work',          label: '직장·업무',       pick: ['office', 'pro', 'eng'], items: ['wo01', 'wo02', 'wo05'] },
    { id: 'sv_teacher',       label: '교사·교육',       pick: ['teacher'],              items: ['wk02', 'wo07', 'wo04'] },
    { id: 'sv_self',          label: '자영업·사업',     pick: ['self'],                 items: ['wk03', 'wo08', 'wk04'] },
    { id: 'sv_nowork',        label: '일상·준비 중',    pick: ['nowork'],               items: ['wk01', 'wk06', 'wk07'] },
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
    { id: 'sv_biz_overseas',  label: '해외 출장',       pick: ['biz_overseas'], items: ['bz02', 'bz05', 'bz06'] }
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
    { id: 'dr_ai',          label: 'AI·자동화',       items: ['ai03', 'ai04', 'ai02'] }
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
    { id: 'rp_salon',     label: '미용실 예약',      items: ['rp43', 'rp44', 'rp45'], topics: ['salon', 'fashion'] }
  ],

  /* ---------- 어드밴스 (비교·분석 → 사회 이슈) ---------- */
  advanced: [
    { id: 'ad_tech',      label: '기술·정보',   items: ['tc06', 'tc07'], topics: ['tech', 'mobile', 'internet', 'ai'] },
    { id: 'ad_work',      label: '일하는 방식', items: ['wo13', 'wo14'], topics: ['work'] },
    { id: 'ad_home',      label: '주거·부동산', items: ['ho13', 'ho14'], topics: ['home', 'rent', 'family', 'roommate', 'dorm', 'interior', 'furniture'] },
    { id: 'ad_transit',   label: '교통·도시',   items: ['trn08', 'trn09'], topics: ['transit', 'traffic', 'drive', 'geography', 'appointment'] },
    { id: 'ad_env',       label: '환경·기후',   items: ['cl05', 'cl06'], topics: ['climate', 'airquality', 'environment', 'recycling', 'weather'] },
    { id: 'ad_shopping',  label: '소비·유통',   items: ['sh11', 'sh12'], topics: ['shopping', 'fashion', 'appliance', 'subscription', 'furniture'] },
    { id: 'ad_travel',    label: '여행·관광',   items: ['tr13', 'tr14'], topics: ['travel', 'trip_domestic', 'trip_overseas', 'biz', 'biz_overseas', 'staycation'] },
    { id: 'ad_health',    label: '건강·의료',   items: ['hl07', 'hl08'], topics: ['health', 'exercise', 'noexercise', 'gym', 'swimming', 'jogging', 'hiking', 'cycling', 'golf', 'yoga', 'soccer', 'badminton', 'tennis', 'walking'] },
    { id: 'ad_education', label: '교육·진로',   items: ['is04', 'is11'], topics: ['school'] },
    { id: 'ad_media',     label: '미디어·콘텐츠', items: ['mv05', 'mv06'], topics: ['movie', 'music', 'concert', 'performance', 'game', 'reading'] }
  ]
};

/* 세트를 id 로 찾는다 */
function comboSetById(id) {
  if (!id) return null;
  const all = [].concat(COMBO_SETS.survey, COMBO_SETS.drop, COMBO_SETS.roleplay, COMBO_SETS.advanced);
  for (let i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
  return null;
}
