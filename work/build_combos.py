#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""js/combos.js 생성기 — 검증 문항으로만 콤보 세트를 짠다.

  세트에 들어가는 문항 id 는 전부
    · 사용자 제공 엑셀 135문항 (x5…, js/questions-13.js·roleplay-4.js)
    · 2026-12-09·12-10 조사에서 출처가 확인된 기출 (tv01…, rp3xx, v001…)
  중 하나여야 한다. 창작 문항은 넣지 않는다.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SURVEY_SET = {
    # 직업·학생: 2026-12-10 보강으로 sv_work·sv_school 세트를 연결했다.
    # '일 경험 없음'·'학생 아님'은 주제 태그가 없어 세트를 두지 않는다(다른 주제로 대체 출제).
    'office': 'sv_work', 'pro': 'sv_work', 'eng': 'sv_work', 'self': 'sv_work',
    'teacher': 'sv_work', 'nowork': None,
    'student': 'sv_school', 'notstudent': None, 'degree': 'sv_school', 'lifelong': 'sv_school',
    'language': 'sv_lang120',
    'alone': 'x5s_home', 'family': 'x5s_home', 'roommate': 'x5s_home', 'dorm': 'x5s_home',
    'movie': 'x5s_movie', 'performance': 'sv_perf120', 'concert': 'sv_perf120',
    'museum': 'sv_museum', 'park': 'x5s_park', 'beach': 'sv_beach120', 'cafe': 'x5s_cafe',
    'camping': 'sv_camp120', 'game': 'sv_game', 'shopping': 'sv_shop120', 'sportsview': 'sv_sports120',
    'drive': 'sv_drive', 'volunteer': 'sv_volunteer', 'interior': 'x5s_interior',
    'tv': 'sv_tv', 'reality': 'sv_reality', 'news': 'sv_news', 'bar': 'sv_bar',
    'music': 'x5s_music', 'instrument': 'sv_instrument', 'singing': 'sv_singing', 'reading': 'sv_reading',
    'cooking': 'sv_cook120', 'photography': 'sv_photo', 'writing': 'sv_writing', 'drawing': 'sv_drawing',
    'pet': 'sv_pet', 'stock': 'sv_stock', 'dance': 'sv_dance', 'gardening': 'sv_garden',
    'jogging': 'sv_jog120', 'walking': 'sv_walk120', 'gym': 'sv_gym120',
    'swimming': 'sv_swim120', 'cycling': 'sv_cycling', 'hiking': 'sv_hike120', 'golf': 'sv_golf',
    'yoga': 'sv_yoga120', 'soccer': 'sv_soccer', 'badminton': 'sv_badminton', 'tennis': 'sv_tennis',
    'noexercise': None,
    'baseball': 'sv_baseball',
    'trip_domestic': 'x5s_trip_domestic', 'trip_overseas': 'x5s_trip_overseas',
    'staycation': 'x5s_staycation', 'biz_domestic': 'x5s_hotel', 'biz_overseas': 'x5s_hotel',
}

SURVEY_EXTRA = {
    'movie': ['sv_movie120'], 'music': ['sv_music120'],
    'park': ['x5s_park'], 'alone': ['sv_home120'], 'family': ['sv_home120'],
    'roommate': ['sv_home120'], 'dorm': ['sv_home120'],
    'trip_domestic': ['x5s_hotel', 'x5s_staycation'],
    'trip_overseas': ['x5s_hotel'],
    'staycation': ['x5s_staycation2'],
    'walking': ['sv_walk120'], 'jogging': ['sv_jog120'], 'hiking': ['sv_hike120'],
    'cooking': ['sv_cook2'], 'performance': ['sv_perf2'], 'concert': ['sv_perf2'],
}

S = []   # (id, label, pick, items, topics)


def sset(id_, label, pick, items, topics):
    S.append({'kind': 'survey', 'id': id_, 'label': label, 'pick': pick, 'items': items, 'topics': topics})


# ---------- 서베이 콤보 (엑셀 135문항) ----------
sset('x5s_park', '공원 · 좋아하는 공원', ['park'], ['x5pk01', 'x5pk02', 'x5pk03'], ['park'])
sset('x5s_cafe', '카페 · 단골 카페', ['cafe'], ['x5cf01', 'x5cf02', 'x5cf04'], ['cafe', 'food'])
sset('x5s_movie', '영화 · 장르와 극장', ['movie'], ['x5mv01', 'x5mv07', 'x5mv03'], ['movie'])
sset('x5s_music', '음악 · 장르와 계기', ['music'], ['x5mu01', 'x5mu05', 'x5mu02'], ['music'])
sset('x5s_trip_domestic', '국내여행 · 좋아하는 곳', ['trip_domestic'], ['x5tr01', 'x5tr06', 'x5tr02'], ['trip_domestic', 'travel'])
sset('x5s_trip_overseas', '해외여행 · 인기 여행지', ['trip_overseas'], ['x5tr09', 'x5tr05', 'x5tr10'], ['trip_overseas', 'travel'])
sset('x5s_hotel', '호텔 · 시설과 도착 루틴', ['trip_domestic', 'trip_overseas', 'biz_domestic', 'biz_overseas'],
     ['x5tr13', 'x5tr15', 'x5tr14'], ['travel', 'hotel', 'biz'])
sset('x5s_home', '집 · 지금 사는 집', ['alone', 'family', 'roommate', 'dorm'], ['x5hm02', 'x5hm03', 'x5hm07'], ['home', 'family'])
sset('x5s_staycation', '집휴가 · 집에서 하는 일', ['staycation'], ['x5hm02', 'x5hm12', 'x5hm01'], ['staycation', 'home'])
sset('x5s_staycation2', '집휴가 · 집에서 쉬는 이유', ['staycation'], ['x5hm02', 'x5hm11', 'x5hm01'], ['staycation', 'home'])
sset('x5s_interior', '집 꾸미기 · 가구', ['interior'], ['x5fu01', 'x5fu02', 'x5fu04'], ['interior', 'furniture', 'home'])

# ---------- 서베이 콤보 (2026-12-09 조사: TV·리얼리티쇼·술집·야구·뉴스) ----------
sset('sv_tv', 'TV · 저녁과 채널', ['tv'], ['tv01', 'tv02', 'tv03'], ['tv'])
sset('sv_reality', '리얼리티쇼 · 보는 이유', ['reality'], ['rl01', 'rl02', 'rl03'], ['reality'])
sset('sv_bar', '술집 · 동네 단골', ['bar'], ['br01', 'br02', 'br03'], ['bar'])
sset('sv_baseball', '야구 · 배우고 즐기기', ['baseball'], ['bb01', 'bb02', 'bb03'], ['baseball', 'exercise'])
sset('sv_news', '뉴스 · 어디서 듣나', ['news'], ['nw01', 'nw02', 'nw03'], ['news'])

# ---------- 서베이 콤보 (2026-12-10 조사: 운동·여가 중심) ----------
sset('sv_walk120', '걷기 · 동네 산책로', ['walking'], ['v001', 'v002', 'v003'], ['walking', 'park'])
sset('sv_jog120', '조깅 · 시작과 고려할 점', ['jogging'], ['v006', 'v007', 'v008'], ['jogging', 'exercise'])
sset('sv_gym120', '헬스 · 시설과 루틴', ['gym'], ['v010', 'v011', 'v012'], ['gym', 'exercise'])
sset('sv_swim120', '수영 · 풀과 루틴', ['swimming'], ['v016', 'v017', 'v018'], ['swimming', 'exercise'])
sset('sv_yoga120', '요가 · 옷과 시작', ['yoga'], ['v019', 'v020', 'v021'], ['yoga', 'exercise'])
sset('sv_hike120', '하이킹 · 준비와 기억', ['hiking'], ['v024', 'v025', 'v026'], ['hiking', 'exercise'])
sset('sv_camp120', '캠핑 · 장소와 준비물', ['camping'], ['v039', 'v040', 'v041'], ['camping'])
sset('sv_beach120', '해변 · 좋아하는 바닷가', ['beach'], ['v035', 'v036', 'v037'], ['beach'])
sset('sv_shop120', '쇼핑 · 습관과 문제', ['shopping'], ['v042', 'v043', 'v044'], ['shopping'])
sset('sv_cook120', '요리 · 잘하는 음식', ['cooking'], ['v048', 'v049', 'v050'], ['cooking', 'food'])
sset('sv_movie120', '영화 · 함께 보는 사람', ['movie'], ['v052', 'v053', 'v054'], ['movie'])
sset('sv_music120', '음악 · 취향과 듣는 방식', ['music'], ['v060', 'v061', 'v062'], ['music'])
sset('sv_home120', '집 · 이사와 문제', ['alone', 'family', 'roommate', 'dorm'], ['v063', 'v064', 'v065'], ['home', 'rent'])
sset('sv_lang120', '외국어 · 수업과 첫인상', ['language'], ['v112', 'v113', 'v114'], ['language', 'school'])
sset('sv_perf120', '공연 · 무대와 관객', ['concert', 'performance'], ['v057', 'v058', 'v059'], ['concert', 'performance', 'music'])
sset('sv_sports120', '스포츠 관람 · 야구', ['sportsview'], ['v032', 'v033', 'v034'], ['sportsview', 'exercise'])

# ---------- 서베이 콤보 (2026-12-10 보강: 빈 주제 채우기) ----------
sset('sv_work', '직업 · 일과 프로젝트', ['office', 'pro', 'eng', 'self', 'teacher'],
     ['wk01', 'wk02', 'wk03'], ['work'])
sset('sv_school', '학생 · 전공과 수업', ['student', 'degree', 'lifelong'],
     ['sc01', 'sc02', 'sc03'], ['school'])
sset('sv_reading', '독서 · 장르와 계기', ['reading'], ['rd01', 'rd02', 'rd03'], ['reading'])
sset('sv_game', '게임 · 종류와 규칙', ['game'], ['gm01', 'gm02', 'gm03'], ['game'])
sset('sv_museum', '박물관 · 작품과 방문', ['museum'], ['ms01', 'ms02', 'ms03'], ['museum'])
sset('sv_drive', '드라이브 · 차 안 풍경', ['drive'], ['dv01', 'dv02', 'dv03'], ['drive'])
sset('sv_photo', '사진 · 카메라와 대상', ['photography'], ['ph01', 'ph02', 'ph03'], ['photography'])
sset('sv_writing', '글쓰기 · 쓰는 글과 계기', ['writing'], ['wr01', 'wr02', 'wr03'], ['writing'])
sset('sv_drawing', '그림 · 재료와 습관', ['drawing'], ['dr01', 'dr02', 'dr03'], ['drawing'])
sset('sv_instrument', '악기 · 배우고 연주하기', ['instrument'], ['in01', 'in02', 'in03'], ['instrument'])
sset('sv_singing', '노래 · 혼자와 함께', ['singing'], ['sg01', 'sg02', 'sg03'], ['singing'])
sset('sv_pet', '반려동물 · 하루와 입양', ['pet'], ['pt01', 'pt02', 'pt03'], ['pet'])
sset('sv_volunteer', '자원봉사 · 하는 일과 참여', ['volunteer'], ['vo01', 'vo02', 'vo03'], ['volunteer'])
sset('sv_stock', '주식 · 종목과 원칙', ['stock'], ['st01', 'st02', 'st03'], ['stock'])
sset('sv_dance', '춤 · 지금과 과거', ['dance'], ['dc01', 'dc02', 'dc03'], ['dance'])
sset('sv_garden', '식물 · 기르는 법', ['gardening'], ['gd01', 'gd02', 'gd03'], ['gardening'])
sset('sv_cycling', '자전거 · 장비와 라이딩', ['cycling'], ['cy01', 'cy02', 'cy03'], ['cycling'])
sset('sv_golf', '골프 · 코스와 라운드', ['golf'], ['gf01', 'gf02', 'gf03'], ['golf'])
sset('sv_soccer', '축구 · 팀과 경기', ['soccer'], ['so01', 'so02', 'so03'], ['soccer'])
sset('sv_badminton', '배드민턴 · 장소와 경기', ['badminton'], ['bd01', 'bd02', 'bd03'], ['badminton'])
sset('sv_tennis', '테니스 · 코트와 선수', ['tennis'], ['tn01', 'tn02', 'tn03'], ['tennis'])
sset('sv_cook2', '요리 · 잘하는 음식과 과정', ['cooking'], ['ck01', 'ck02', 'ck03'], ['cooking', 'food'])
sset('sv_perf2', '공연 · 관람과 기억', ['concert', 'performance'], ['pf01', 'pf02', 'pf03'], ['concert', 'performance', 'music'])

# ---------- 돌발 콤보 (엑셀 135문항) ----------
D = []


def dset(id_, label, items, topics):
    D.append({'kind': 'drop', 'id': id_, 'label': label, 'items': items, 'topics': topics})


dset('x5d_bank', '은행 · 계좌와 업무', ['x5bk01', 'x5bk03', 'x5bk04'], ['bank'])
dset('x5d_bank2', '은행 · 방문 업무와 사건', ['x5bk01', 'x5bk02', 'x5bk04'], ['bank'])
dset('x5d_salon', '헤어살롱 · 단골과 사건', ['x5sa01', 'x5sa02', 'x5sa04'], ['salon'])
dset('x5d_housework', '집안일 · 분담과 루틴', ['x5hw01', 'x5hw02', 'x5hw03'], ['housework'])
dset('x5d_housework2', '집안일 · 실수와 어릴 적', ['x5hw01', 'x5hw02', 'x5hw04'], ['housework'])
dset('x5d_health', '건강 · 사람과 습관', ['x5hl01', 'x5hl02', 'x5hl06'], ['health'])
dset('x5d_health2', '건강 · 건강식과 마지막 한 끼', ['x5hl05', 'x5hl02', 'x5hl07'], ['health'])
dset('x5d_health3', '건강 · 효과 있었던 방법', ['x5hl03', 'x5hl02', 'x5hl06'], ['health'])
dset('x5d_transit', '대중교통 · 변화와 경험', ['x5tn01', 'x5tn02', 'x5tn03'], ['transit'])
dset('x5d_geo', '지형 · 자연과 기억', ['x5ge01', 'x5wt02', 'x5ge02'], ['geography', 'weather'])
dset('x5d_weather', '날씨 · 계절과 극한 날씨', ['x5wt01', 'x5wt02', 'x5wt03'], ['weather', 'season'])
dset('x5d_weather2', '날씨 · 오늘과 지난 일', ['x5wt04', 'x5wt02', 'x5wt03'], ['weather', 'season'])
dset('x5d_food', '음식 · 대표 음식과 에피소드', ['x5fd01', 'x5fd04', 'x5fd03'], ['food'])
dset('x5d_restaurant', '식당 · 단골과 그날의 일', ['x5fd06', 'x5fd02', 'x5fd07'], ['restaurant', 'food'])
dset('x5d_recycling', '재활용 · 제도와 내 습관', ['x5rc01', 'x5rc02', 'x5rc03'], ['recycling', 'environment'])
dset('x5d_tech', '휴대폰 · 기능과 변화', ['x5tc01', 'x5tc02', 'x5tc10'], ['tech', 'mobile'])
dset('x5d_appliance', '생활 가전 · 편리함과 고장', ['x5tc03', 'x5tc11', 'x5tc13'], ['appliance', 'tech'])
dset('x5d_cafe', '동네 카페 · 처음 간 카페', ['x5cf03', 'x5cf08', 'x5cf06'], ['cafe'])
dset('x5d_cafe2', '카페 · 테이크아웃과 사건', ['x5cf07', 'x5cf08', 'x5cf06'], ['cafe'])
dset('x5d_music', '음악 · 장르와 공연 기기', ['x5mu07', 'x5mu06', 'x5mu09'], ['music', 'concert'])
dset('dr_neighborcountry', '이웃나라 · 가까운 나라', ['nc01', 'nc02', 'nc03'], ['neighborcountry'])
dset('dr_dentist', '치과 · 정기 검진', ['dn01', 'dn02', 'dn03'], ['dentist', 'health'])
dset('dr_internet120', '인터넷 · 쓰는 일과 처음', ['v068', 'v069', 'v070'], ['internet'])
dset('dr_tech120', '기술 · 기기와 고장', ['v072', 'v073', 'v074'], ['tech', 'appliance'])
dset('dr_holiday120', '명절 · 설명과 경험', ['v081', 'v082', 'v083'], ['holiday'])
dset('dr_anniv120', '기념일 · 지키는 방식', ['v085', 'v086', 'v087'], ['anniversary', 'holiday'])
dset('dr_appt120', '약속·예약 · 잡고 지키기', ['v090', 'v091', 'v092'], ['appointment'])
dset('dr_community120', '지역 행사 · 장소와 변화', ['v109', 'v110', 'v111'], ['community'])
dset('dr_party', '파티·모임 · 축하와 준비', ['pp01', 'pp02', 'pp03'], ['gathering'])

# ---------- 어드밴스 (비교 → 이슈) ----------
A = []


def aset(id_, label, level, items, topics):
    A.append({'kind': 'advanced', 'id': id_, 'label': label, 'level': level, 'items': items, 'topics': topics})


aset('x5a_phone', '스마트폰 · 변화와 이슈', 5, ['x5tc07', 'x5tc12'], ['tech', 'mobile'])
aset('x5a_industry', '산업 · 이슈와 성장', 5, ['x5tc06', 'x5tc08'], ['industry', 'tech'])
aset('x5a_movie', '영화 · 관람 변화와 산업', 5, ['x5mv05', 'x5mv06'], ['movie'])
aset('x5a_travel', '여행 · 변화와 비용 문제', 5, ['x5tr07', 'x5tr08'], ['travel'])
aset('x5a_recycle', '재활용 · 변화와 뉴스 이슈', 5, ['x5rc04', 'x5rc05'], ['recycling', 'environment'])
aset('x5a_home', '주거 · 구조 변화와 임대료', 5, ['x5hm08', 'x5hm09'], ['home', 'rent'])
aset('x5a_park', '공원 · 이용자와 문제', 5, ['x5pk04', 'x5pk05'], ['park'])
aset('ad_leisuretech', '여가 · 기술이 바꾼 시간', 5, ['lt01', 'lt02'], ['leisuretech', 'hobby'])
aset('ad_hiking', '하이킹 · 안전과 동행', 6, ['hk21', 'hk22'], ['hiking', 'exercise'])
aset('ad_shop120', '쇼핑 · 과거와 매장 전략', 5, ['v046', 'v047'], ['shopping'])
aset('ad_vacation120', '휴가 · 트렌드와 효용', 5, ['v103', 'v104'], ['vacation', 'travel'])
aset('ad_city120', '도시 · 시골과 일자리', 6, ['v115', 'v116'], ['city'])
aset('ad_env120', '환경 · 가장 큰 문제와 실천', 5, ['v107', 'v108'], ['environment'])
aset('ad_art120', '그림 · 화가 비교와 AI 논쟁', 5, ['ad_art01', 'ad_art02'], ['drawing', 'art'])
aset('ad_work120', '직업 · 제품 변화와 인기', 5, ['ad_wk01', 'ad_wk02'], ['work', 'industry'])

# ---------- 난이도 3~4의 14·15번 (비교 → 질문하기) ----------
M = []


def mset(id_, label, items, topics):
    M.append({'kind': 'mid', 'id': id_, 'label': label, 'items': items, 'topics': topics})


mset('x5m_movie', '영화 · 취향 변화와 예매', ['x5mv04', 'x5rp05'], ['movie', 'concert', 'performance'])
mset('x5m_travel', '여행 · 과거와 지금', ['x5tr07', 'x5rp01'], ['travel', 'trip_domestic', 'trip_overseas'])
mset('x5m_park', '공원 · 아이와 어른', ['x5pk04', 'x5rp09'], ['park'])
mset('x5m_tech', '가전 · 첫 기기와 구매 문의', ['x5tc02', 'x5rp07'], ['tech', 'mobile', 'appliance'])
mset('x5m_bank', '은행 · 업무 변화와 계좌', ['x5bk03', 'x5rp11'], ['bank'])
mset('x5m_transit', '교통 · 변화와 기차표', ['x5tn02', 'x5rp03'], ['transit', 'travel'])
mset('x5m_work', '직업 · 변화와 채용 문의', ['m_wk01', 'm_wk02'], ['work'])
mset('x5m_reading', '독서 · 종이책과 독서 모임', ['m_rd01', 'm_rd02'], ['reading'])
mset('x5m_instrument', '악기 · 비교와 구매 문의', ['m_in01', 'm_in02'], ['instrument'])
mset('x5m_cycling', '자전거 · 비교와 구매 문의', ['m_cy01', 'm_cy02'], ['cycling'])

# ---------- 롤플레이 (11 → 12 → 13) ----------
R = []


def rset(id_, label, items, topics):
    R.append({'kind': 'roleplay', 'id': id_, 'label': label, 'items': items, 'topics': topics})


rset('rp_mp3', '음악 기기 구매·고장', ['rp301', 'rp302', 'rp303'], ['music', 'tech', 'device'])
rset('rp_parkclose', '공원 약속·휴장', ['rp304', 'rp305', 'rp306'], ['park'])
rset('rp_directions', '길 안내·공사', ['rp307', 'rp308', 'rp309'], ['drive', 'transit', 'park'])
rset('rp_lockeddoor', '늦은 도착·문 잠김', ['rp310', 'rp311', 'rp312'], ['travel', 'trip_domestic', 'trip_overseas'])
rset('rp_bikegears', '자전거 구매·기어', ['rp313', 'rp314', 'rp315'], ['cycling', 'shopping', 'exercise'])
rset('rp_hiketrail', '등산 코스·분실', ['rp316', 'rp317', 'rp318'], ['hiking', 'park', 'exercise'])
rset('rp_abroadgeo', '해외 친구·여행 취소', ['rp319', 'rp320', 'rp321'], ['travel', 'trip_overseas', 'geography'])
rset('rp_bizhotel', '출장 호텔·취소', ['rp322', 'rp323', 'rp324'], ['travel', 'biz', 'hotel'])
rset('rp_delivery', '배달 주문·오배송', ['rp325', 'rp326', 'rp327'], ['food', 'restaurant'])
rset('rp_dentistpain', '치과 예약·급성 통증', ['rp328', 'rp329', 'rp330'], ['dentist', 'health'])
rset('rp_hike120', '하이킹 날씨·취소', ['v028', 'v029', 'v030'], ['hiking', 'exercise'])
rset('rp_museum120', '박물관 약속', ['v093', 'v094', 'v095'], ['museum', 'appointment'])
rset('rp_study120', '공부 장소·함께 공부', ['v096', 'v097', 'v098'], ['study', 'appointment'])
rset('rp_houseguest120', '집에 손님·저녁', ['v099', 'v100', 'v101'], ['houseguest', 'gathering', 'home'])


def js(s):
    return s.replace('\\', '\\\\').replace("'", "\\'")


def arr(v):
    return '[' + ', '.join("'%s'" % js(x) for x in v) + ']'


def emit_set(x):
    out = "    { id: '%s', label: '%s'," % (x['id'], js(x['label']))
    if x.get('pick'):
        out += ' pick: %s,' % arr(x['pick'])
    if x.get('level'):
        out += ' level: %s,' % x['level']
    out += ' items: %s, topics: %s }' % (arr(x['items']), arr(x['topics']))
    return out


def emit_list(rows):
    return '[\n' + ',\n'.join(emit_set(r) for r in rows) + '\n  ]'


def main():
    head = '''/* ============================================================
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
'''

    def map_block(d):
        lines = []
        for k, v in d.items():
            lines.append("  %s: %s" % (k if k.isidentifier() else "'%s'" % k, ('null' if v is None else "'%s'" % v)))
        return ',\n'.join(lines)

    maps = map_block(SURVEY_SET)
    extra = '{\n' + ',\n'.join(
        "  %s: %s" % (k, arr(v)) for k, v in SURVEY_EXTRA.items()) + '\n}'

    body = head + maps + '''
};

/* 서베이 항목 id → 두 번째 콤보 세트 (같은 주제를 다른 각도로) */
const SURVEY_EXTRA = %s;

/* 운동 관련 서베이 항목 — 이 중 하나라도 고르지 않았거나 "운동을 전혀 하지 않음"만
   골랐다면 출제 엔진은 운동 콤보·운동 롤플레이·운동 어드밴스를 후보에서 전부 뺀다. */
const EXERCISE_PICK_IDS = ['jogging', 'walking', 'gym', 'swimming', 'cycling', 'hiking',
  'golf', 'yoga', 'soccer', 'badminton', 'tennis', 'baseball', 'noexercise'];
const EXERCISE_TOPICS = ['exercise', 'jogging', 'walking', 'gym', 'swimming', 'cycling', 'hiking',
  'golf', 'yoga', 'soccer', 'badminton', 'tennis', 'baseball', 'noexercise'];

const COMBO_SETS = {
  /* 서베이 : 내가 고른 항목 (2~4·5~7번) */
  survey: %s,

  /* 돌발 : 서베이와 무관하게 나오는 생활 주제 (8~10번) */
  drop: %s,

  /* 롤플레이 (11~13번) */
  roleplay: %s,

  /* 난이도 3~4의 14~15번 (비교 → 같은 주제로 질문하기) */
  mid: %s,

  /* 어드밴스 (난이도 5~6의 14~15번, 비교·분석 → 사회 이슈) */
  advanced: %s
};

/* 세트를 id 로 찾는다 */
function comboSetById(id) {
  if (!id) return null;
  const all = [].concat(COMBO_SETS.survey, COMBO_SETS.drop, COMBO_SETS.roleplay, COMBO_SETS.mid, COMBO_SETS.advanced);
  for (let i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
  return null;
}
''' % (extra, emit_list(S), emit_list(D), emit_list(R), emit_list(M), emit_list(A))

    open(os.path.join(ROOT, 'js', 'combos.js'), 'w', encoding='utf-8').write(body)
    total = len(S) + len(D) + len(R) + len(M) + len(A)
    print('세트 %d개 (서베이 %d · 돌발 %d · 롤플레이 %d · 중급 %d · 어드밴스 %d)'
          % (total, len(S), len(D), len(R), len(M), len(A)))

    audit = {}
    for kind, rows in (('survey', S), ('drop', D), ('roleplay', R), ('mid', M), ('advanced', A)):
        for r in rows:
            audit[r['id']] = {'kind': kind, 'label': r['label'], 'items': r['items'], 'topics': r['topics']}
    os.makedirs(os.path.join(ROOT, 'work', 'audit'), exist_ok=True)
    json.dump(audit, open(os.path.join(ROOT, 'work', 'audit', 'sets.json'), 'w'), ensure_ascii=False, indent=1, sort_keys=True)
    json.dump({'SURVEY_SET': SURVEY_SET, 'SURVEY_EXTRA': SURVEY_EXTRA},
              open(os.path.join(ROOT, 'work', 'audit', 'survey_map.json'), 'w'), ensure_ascii=False, indent=1, sort_keys=True)


if __name__ == '__main__':
    main()
