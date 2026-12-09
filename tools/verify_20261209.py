#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-09 보강 검증 — 서베이 공식화 · 운동 미선택 규칙 · 7주제 3차 세트

  LD_LIBRARY_PATH=/workspace/.libs python3 tools/verify_20261209.py

확인 항목
  1) 데이터: QDB 692문항 · 콤보 193세트 · 신규 14세트 구성(묘사/습관·선호/과거경험)
  2) 서베이: '수강 경험 없음' 삭제, 실제 3문항 구조(학생 여부 → 최근 수강 4지선다)
     · 학생 '예'일 때 최근 수강 문항이 숨겨지는지
  3) 운동 미선택(운동을 전혀 하지 않음 / 미선택) 300회 출제에서 운동 문항 0건
     · 운동(걷기) 선택 시 걷기 세트가 실제로 나오는지
  4) 7개 주제(음악·공원·조깅·걷기·국내여행·해외여행·집휴가) 신규 14세트가
     400회 출제에서 모두 등장하는지
  5) 신규 42문항 음원(audio/<id>.mp3) 존재·용량·재생 시간
  6) 실제 화면: 설문 렌더 · 모의고사 시작 · 15문항 음원 경로 · 결과 화면
  7) GA4 · 푸터 링크 · 자가 점검 제거 유지
"""
import json
import os
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(os.path.join(ROOT, '..', 'downloads', 'opic-verify-20261209'))
os.makedirs(OUT, exist_ok=True)
PORT = 8143
BASE = 'http://127.0.0.1:%d/' % PORT

NEW_SETS = {
    'sv_music3': (['sv261', 'sv262', 'sv263'], 'music'),
    'sv_music4': (['sv264', 'sv265', 'sv266'], 'music'),
    'sv_park3': (['sv267', 'sv268', 'sv269'], 'park'),
    'sv_park4': (['sv270', 'sv271', 'sv272'], 'park'),
    'sv_jogging3': (['sv273', 'sv274', 'sv275'], 'jogging'),
    'sv_jogging4': (['sv276', 'sv277', 'sv278'], 'jogging'),
    'sv_walking3': (['sv279', 'sv280', 'sv281'], 'walking'),
    'sv_walking4': (['sv282', 'sv283', 'sv284'], 'walking'),
    'sv_trip_domestic3': (['sv285', 'sv286', 'sv287'], 'trip_domestic'),
    'sv_trip_domestic4': (['sv288', 'sv289', 'sv290'], 'trip_domestic'),
    'sv_trip_overseas3': (['sv291', 'sv292', 'sv293'], 'trip_overseas'),
    'sv_trip_overseas4': (['sv294', 'sv295', 'sv296'], 'trip_overseas'),
    'sv_staycation3': (['sv297', 'sv298', 'sv299'], 'staycation'),
    'sv_staycation4': (['sv300', 'sv301', 'sv302'], 'staycation'),
}
NEW_IDS = [i for v in NEW_SETS.values() for i in v[0]]

results = []


def check(label, ok, detail=''):
    results.append(bool(ok))
    print(('PASS ' if ok else 'FAIL ') + label + ('' if not detail else ' :: ' + str(detail)))


TOPIC_STATE = {
    'music': {'hobby': ['music']},
    'park': {'leisure': ['park']},
    'jogging': {'exercise': ['jogging']},
    'walking': {'exercise': ['walking']},
    'trip_domestic': {'vacation': ['trip_domestic']},
    'trip_overseas': {'vacation': ['trip_overseas']},
    'staycation': {'vacation': ['staycation']},
}


def main():
    handler = partial(SimpleHTTPRequestHandler, directory=ROOT)
    httpd = ThreadingHTTPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    console, failures = [], []

    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
        pg = ctx.new_page()
        pg.on('console', lambda m: console.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: console.append('[pageerror] %s' % e))
        pg.on('requestfailed', lambda r: failures.append('%s :: %s' % (r.url, r.failure)))
        pg.goto(BASE, wait_until='networkidle')
        pg.add_style_tag(content='.topbar{position:static !important}')

        # ---------------- 1) 데이터 ----------------
        meta = pg.evaluate("""() => ({
            count: QDB.length,
            sets: ['survey','drop','roleplay','mid','advanced'].reduce((o,k)=>(o[k]=COMBO_SETS[k].length,o),{}),
            survey: COMBO_SETS.survey.filter(s=>s.id.startsWith('sv_music3')||s.id.startsWith('sv_music4')
                ||s.id.startsWith('sv_park3')||s.id.startsWith('sv_park4')
                ||s.id.startsWith('sv_jogging3')||s.id.startsWith('sv_jogging4')
                ||s.id.startsWith('sv_walking3')||s.id.startsWith('sv_walking4')
                ||s.id.startsWith('sv_trip_domestic3')||s.id.startsWith('sv_trip_domestic4')
                ||s.id.startsWith('sv_trip_overseas3')||s.id.startsWith('sv_trip_overseas4')
                ||s.id.startsWith('sv_staycation3')||s.id.startsWith('sv_staycation4'))
                .map(s=>({id:s.id,label:s.label,items:s.items,fns:s.items.map(i=>(QDB.find(q=>q.id===i)||{}).fn)})),
            surveyTotal: SURVEY.length,
            part1b: SURVEY.filter(p=>p.id==='p1b').map(p=>p.items.map(i=>i.label)),
            part1c: SURVEY.filter(p=>p.id==='p1c').map(p=>p.items.map(i=>i.label)),
            noExerciseSet: (COMBO_SETS.survey.filter(s=>s.id==='sv_noexercise')[0]||{}).items,
            surveyMap: SURVEY_SET
        })""")
        check('QDB 692문항', meta['count'] == 692, meta['count'])
        check('콤보 193세트 (서베이 86)', sum(meta['sets'].values()) == 193 and meta['sets']['survey'] == 86,
              meta['sets'])
        check('신규 14세트 수', len(meta['survey']) == 14, len(meta['survey']))
        seq_ok = all(s['fns'] == ['묘사', '습관/루틴', '과거경험'] or s['fns'] == ['묘사', '선호', '과거경험']
                     for s in meta['survey'])
        check('신규 세트 유형 순서 (묘사 → 습관·선호 → 과거경험)', seq_ok,
              [(s['id'], s['fns']) for s in meta['survey'] if not (s['fns'] == ['묘사', '습관/루틴', '과거경험'] or s['fns'] == ['묘사', '선호', '과거경험'])])
        check('서베이 Part 1이 3문항 구조 (학생 여부 → 최근 수강)',
              meta['part1b'] == [['예, 학생입니다', '아니요']] and len(meta['part1c'][0]) == 4,
              meta['part1b'] + meta['part1c'])
        flat_labels = [x for row in meta['part1b'] + meta['part1c'] for x in row]
        check("'수강 경험 없음' 항목 삭제", '수강 경험 없음' not in flat_labels, flat_labels)
        check('최근 수강 선택지가 실제 서베이 4개',
              meta['part1c'][0] == ['학위 과정 수업', '전문 기술 향상을 위한 평생 학습', '어학 수업', '수강 후 5년 이상 지남'],
              meta['part1c'])
        check("'운동 안 함' 항목이 운동 세트를 열지 않음", meta['surveyMap'].get('noexercise') is None,
              meta['surveyMap'].get('noexercise'))

        # ---------------- 2) 서베이 화면 ----------------
        chips_text = pg.inner_text('#surveyChips')
        check("서베이 화면에 '수강 경험 없음' 없음", '수강 경험 없음' not in chips_text)
        check('서베이 화면에 학생 여부 문항', '현재 학교에 다니고 계십니까?' in chips_text)
        check('서베이 화면에 최근 수강 4지선다', '최근 어떤 강의를 수강했습니까?' in chips_text
              and '학위 과정 수업' in chips_text and '전문 기술 향상을 위한 평생 학습' in chips_text
              and '어학 수업' in chips_text and '수강 후 5년 이상 지남' in chips_text)
        check('학생 여부 항목 2개', pg.locator('[data-part="p1b"] [data-item]').count() == 2)
        check('초기(학생 아님) 최근 수강 문항 표시', pg.locator('[data-part="p1c"]').count() > 0)
        pg.click('[data-part="p1b"][data-item="student"]')
        hidden_when_student = pg.locator('[data-part="p1c"]').count() == 0
        pg.click('[data-part="p1b"][data-item="notstudent"]')
        shown_again = pg.locator('[data-part="p1c"]').count() > 0
        check('학생 선택 시 최근 수강 문항 숨김', hidden_when_student)
        check('학생 아님으로 바꾸면 최근 수강 문항 표시', shown_again)

        # ---------------- 3) 운동 미선택 규칙 ----------------
        ex = pg.evaluate("""() => {
            const S = window.__OPIC.state;
            const exTopics = ['exercise','jogging','walking','gym','swimming','cycling','hiking','golf','yoga','soccer','badminton','tennis','noexercise'];
            const isEx = q => q.cat !== 'intro' && (exTopics.includes(q.cat) || (q.topics||[q.topic||q.cat]).some(t=>exTopics.includes(t)));
            function run(exercise, n) {
                S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                            leisure:['movie','park','cafe'], hobby:['music'], exercise: exercise,
                            vacation:['trip_domestic']};
                S.difficulty = 3;
                const bad = [];
                for (let i = 0; i < n; i++) window.__OPIC.buildExam().forEach(q => { if (isEx(q)) bad.push(q.id); });
                return {bad: bad.slice(0,5), n: bad.length};
            }
            const none = run(['noexercise'], 300);
            const empty = run([], 300);
            const on = run(['walking'], 300);
            S.survey = {field:'nowork', student:'notstudent', course:'old', housing:'alone',
                        leisure:['movie','park','cafe'], hobby:['music'], exercise:['walking'],
                        vacation:['trip_domestic']};
            const walkSets = new Set();
            for (let i = 0; i < 300; i++) {
                const qs = window.__OPIC.buildExam();
                qs.forEach(q => { const t = q.topics||[q.topic||q.cat]; if (q.cat==='walking'||t.includes('walking')) walkSets.add(q.id); });
            }
            return {none, empty, onCount: on.n, walkSeen: walkSets.size};
        }""")
        check('운동을 전혀 하지 않음 → 300회 출제 운동 문항 0건', ex['none']['n'] == 0, ex['none'])
        check('운동 미선택(빈 값) → 300회 출제 운동 문항 0건', ex['empty']['n'] == 0, ex['empty'])
        check('걷기 선택 시 운동 문항 정상 출제', ex['walkSeen'] > 0, ex['walkSeen'])

        # ---------------- 4) 7주제 신규 세트 출제 ----------------
        coverage = pg.evaluate("""(topicState) => {
            const S = window.__OPIC.state;
            const qSet = {};
            ['survey','drop','roleplay','mid','advanced'].forEach(k=>COMBO_SETS[k].forEach(s=>s.items.forEach(i=>{qSet[i]=s.id;})));
            const out = {};
            Object.keys(topicState).forEach(topic => {
                const st = Object.assign({field:'nowork', student:'notstudent', course:'old', housing:'alone',
                                          leisure:[], hobby:[], exercise:[], vacation:[]}, topicState[topic]);
                S.survey = st; S.difficulty = 3;
                const seen = new Set();
                for (let i = 0; i < 400; i++) window.__OPIC.buildExam().forEach(q => seen.add(qSet[q.id]));
                out[topic] = Array.from(seen);
            });
            return out;
        }""", TOPIC_STATE)
        for sid, (items, topic) in NEW_SETS.items():
            seen = coverage.get(topic, [])
            check('출제 확인 %s (%s)' % (sid, topic), sid in seen, 'MISSING' if sid not in seen else '')

        # ---------------- 5) 음원 ----------------
        audio = pg.evaluate("""async (ids) => {
            const out = {};
            for (const id of ids) {
                const r = await fetch('audio/' + id + '.mp3');
                const buf = await r.arrayBuffer();
                out[id] = {status: r.status, bytes: buf.byteLength};
            }
            return out;
        }""", NEW_IDS)
        bad_audio = {k: v for k, v in audio.items() if v['status'] != 200 or v['bytes'] < 5000}
        check('신규 42문항 음원 200 + 5KB 이상', not bad_audio, bad_audio)
        dur = pg.evaluate("""async (id) => {
            const a = new Audio('audio/' + id + '.mp3');
            await new Promise((res, rej) => { a.onloadedmetadata = res; a.onerror = rej; setTimeout(res, 4000); });
            return a.duration;
        }""", 'sv261')
        check('음원 재생 시간 확인 (sv261)', dur and dur > 3, dur)

        # ---------------- 6) 실제 화면 흐름 ----------------
        pg.evaluate("""() => {
            const S = window.__OPIC.state;
            S.survey = {field:'nowork', student:'notstudent', oldcourse:'x', course:'old', housing:'alone',
                        leisure:['movie','park','cafe','beach','shopping','camping'], hobby:['music','reading'],
                        exercise:['walking'], vacation:['trip_domestic','trip_overseas','staycation']};
            S.difficulty = 3;
        }""")
        # 화면을 실제로 다시 그리면서 '운동을 전혀 하지 않음'만 남긴다
        # 2026-12-09 3차: '운동 안 함'도 다른 운동과 함께 선택된다 → 운동을 모두 해제하고
        # '전혀 하지 않음'만 남긴 뒤 안내 문구를 확인한다.
        pg.click('[data-part="p5"][data-item="noexercise"]')
        pg.click('[data-part="p5"][data-item="walking"]')
        hint = pg.inner_text('#surveyHint')
        check('운동 미선택 안내 문구 표시', '운동 주제 콤보는 나오지 않습니다' in hint, hint)
        pg.screenshot(path=os.path.join(OUT, '01-survey.png'), full_page=True)
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, '01-survey-top.png'))

        pg.click('#startBtn')
        pg.wait_for_selector('#qText:not(:empty)', timeout=10000)
        pg.wait_for_timeout(1200)
        exam = pg.evaluate("""() => {
            const S = window.__OPIC.state;
            return {n: S.questions.length, ids: S.questions.map(q=>q.id),
                    labels: S.comboMeta.map(c=>c.label), idx: S.idx,
                    q: S.questions[S.idx].q, audio: S.audEl ? S.audEl.src : ''};
        }""")
        check('모의고사 15문항 시작', exam['n'] == 15, exam['n'])
        check('첫 문항 음원 경로가 문항 id와 일치', exam['ids'][exam['idx']] + '.mp3' in exam['audio'],
              (exam['ids'][exam['idx']], exam['audio']))
        pg.screenshot(path=os.path.join(OUT, '02-exam-question.png'))
        # 2번 문항(첫 서베이 콤보)까지 넘겨 새 주제 화면을 확인한다
        pg.fill('#answerBox', 'Let me tell you a little about myself.')
        pg.click('#nextBtn')
        pg.wait_for_timeout(1400)
        q2 = pg.evaluate("""() => { const S = window.__OPIC.state; const q = S.questions[S.idx];
            return {id:q.id, cat:q.cat, topic:q.topic||'', combo:(S.comboMeta.filter(c=>c.no===(S.comboMeta.filter(x=>0)) )||[]).length,
                    labels:S.comboMeta.map(c=>c.label), audio:S.audEl?S.audEl.src:'', text:document.querySelector('#qText').textContent};
        }""")
        check('2번 문항 음원 경로가 문항 id와 일치', q2['id'] + '.mp3' in q2['audio'], (q2['id'], q2['audio']))
        check('2번 문항이 실제 화면에 표시', len(q2['text']) > 20, q2['text'][:80])
        pg.screenshot(path=os.path.join(OUT, '02b-exam-combo.png'))
        # 15문항 음원 파일이 모두 있는지
        all_audio = pg.evaluate("""async (ids) => {
            const miss = [];
            for (const id of ids) { const r = await fetch('audio/' + id + '.mp3'); if (r.status !== 200) miss.push(id); }
            return miss;
        }""", exam['ids'])
        check('출제 15문항 음원 전부 존재', not all_audio, all_audio)
        combo_text = pg.inner_text('#qCombo')
        check('콤보 라벨 표시', len(combo_text) > 0, combo_text)

        # 끝까지 진행해 결과 화면 확인 (2번은 이미 넘김)
        for _ in range(14):
            pg.fill('#answerBox', 'I usually go there on weekends with my friends. It is quiet and I like the trees.')
            pg.click('#nextBtn')
            pg.wait_for_timeout(120)
        pg.wait_for_timeout(600)
        result = pg.evaluate("""() => ({view: window.__OPIC.state.view,
            hasSelf: !!document.querySelector('#selfCheck, .self-check'),
            body: document.querySelector('#view-result') ? document.querySelector('#view-result').innerText.slice(0,1500) : ''})""")
        check('결과 화면 진입', result['view'] == 'result', result['view'])
        check('자가 점검 없음(자동 채점 유지)', not result['hasSelf'])
        check('결과 화면에 점수·등급 표시', ('점' in result['body']) or ('등급' in result['body']), result['body'][:300])
        pg.screenshot(path=os.path.join(OUT, '03-result.png'), full_page=True)

        # ---------------- 7) 기본 페이지 ----------------
        html = pg.content()
        check('GA4 G-NTSP6HP2P4 유지', 'G-NTSP6HP2P4' in html)
        check('푸터 privacy/about 링크 유지', 'privacy.html' in html and 'about.html' in html)
        check('콘솔 오류 없음', not console, console[:5])
        check('실패한 요청 없음', not failures, failures[:5])

        b.close()

    print('\n결과: %d/%d PASS' % (sum(results), len(results)))
    print('스크린샷:', OUT)
    return 0 if all(results) else 2


if __name__ == '__main__':
    sys.exit(main())
