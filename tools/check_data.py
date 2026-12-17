#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""데이터·코드 정적 검증 (브라우저 없이)

  · quickjs 로 data.js + questions-*.js + combos.js 를 실제 실행해 QDB/세트를 검사
  · esprima 로 app.js 문법 검사
"""
import json
import os
import sys

import esprima
import quickjs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = ['js/data.js', 'js/questions-13.js', 'js/questions-14.js', 'js/questions-15.js', 'js/questions-16.js', 'js/questions-17.js', 'js/questions-18.js', 'js/questions-19.js', 'js/questions-20.js',
       'js/questions-21.js', 'js/roleplay-4.js', 'js/roleplay-5.js', 'js/roleplay-6.js',
       'js/roleplay-7.js', 'js/combos.js']

JS = r'''
var out = {count: QDB.length, objs: [], sets: {}, surveyMap: SURVEY_SET, extraMap: (typeof SURVEY_EXTRA !== 'undefined' ? SURVEY_EXTRA : {}),
  surveyItems: []};
SURVEY.forEach(function (p) { p.items.forEach(function (it) {
  out.surveyItems.push({id: it.id, topics: it.topics || [], block: p.block});
}); });
QDB.forEach(function (q) {
  out.objs.push({id: q.id, cat: q.cat, topic: q.topic || '', fn: q.fn || '', sub: q.sub || '', asks: q.asks || 0,
                 q: q.q || '', ko: q.ko || '', hasBody: !!q.body, hasMis: !!q.mis, voc: (q.voc || []).length,
                 open: !!q.open, close: !!q.close, il: !!q.il, im: !!q.im, ih: !!q.ih});
});
['survey', 'drop', 'roleplay', 'mid', 'advanced'].forEach(function (k) {
  out.sets[k] = COMBO_SETS[k].map(function (s) { return {id: s.id, label: s.label, items: s.items, pick: s.pick || [], topics: s.topics || []}; });
});
JSON.stringify(out);
'''

# 세트 길이. 문항 유형 순서는 검사하지 않는다 — 질문은 실제 기출 문장이라
# 순서를 바꾸면 다른 질문이 되기 때문이다. 대신 같은 주제인지, 중복이 없는지만 본다.
FN_SEQ = {'survey': 3, 'drop': 3, 'mid': 2, 'advanced': 2}


def main():
    ctx = quickjs.Context()
    for rel in SRC:
        code = open(os.path.join(ROOT, rel), encoding='utf-8').read()
        try:
            ctx.eval(code)
        except Exception as e:  # noqa: BLE001
            print('실행 실패 %s: %s' % (rel, e))
            return 1
    # 문법 오류가 조용히 넘어가는 경우를 막는다 — combos.js 가 실제로 정의됐는지 확인
    try:
        ok = ctx.eval('typeof COMBO_SETS') == 'object' and ctx.eval('typeof QDB') == 'object'
    except Exception as e:  # noqa: BLE001
        print('로드 확인 실패: %s' % e)
        return 1
    if not ok:
        print('로드 실패: QDB/COMBO_SETS 가 정의되지 않았습니다 (문법 오류 의심)')
        return 1
    data = json.loads(ctx.eval(JS))

    # app.js 문법
    app = open(os.path.join(ROOT, 'js/app.js'), encoding='utf-8').read()
    try:
        esprima.parseScript(app)
        print('app.js 문법: OK')
    except Exception as e:  # noqa: BLE001
        print('app.js 문법 오류:', e)
        return 1

    by_id = {}
    dup = []
    for o in data['objs']:
        if o['id'] in by_id:
            dup.append(o['id'])
        by_id[o['id']] = o

    print('QDB 문항 %d개 (중복 id %s)' % (len(by_id), dup or '없음'))

    problems = []
    for kind, sets in data['sets'].items():
        print('\n[%s] %d세트' % (kind, len(sets)))
        for s in sets:
            fns = []
            for i in s['items']:
                q = by_id.get(i)
                if not q:
                    problems.append('%s: 없는 문항 id %s' % (s['id'], i))
                    fns.append('MISSING')
                else:
                    fns.append(q['fn'])
            print('  %-18s %-20s %s' % (s['id'], s['label'], ' / '.join(fns)))
            if kind in FN_SEQ:
                if len(s['items']) != FN_SEQ[kind]:
                    problems.append('%s 문항 수 %d (기대 %d)' % (s['id'], len(s['items']), FN_SEQ[kind]))
                topics = [by_id[i]['topic'] for i in s['items'] if i in by_id]
                if len(set(topics)) > 2:
                    problems.append('%s 주제가 흩어짐: %s' % (s['id'], ','.join(topics)))
            else:
                subs = [by_id[i]['sub'] if i in by_id else '?' for i in s['items']]
                if kind == 'roleplay':
                    if len(subs) != 3 or subs[0] != 'ask' or subs[2] != 'exp' or subs[1] not in ('solve', 'alt'):
                        problems.append('%s 롤플레이 구성 %s' % (s['id'], subs))
                elif kind == 'mid':
                    # 14번 비교/묘사 + 15번 같은 주제로 질문하기(ask, 3~4개)
                    if len(subs) != 2 or subs[1] != 'ask':
                        problems.append('%s 중급 콤보 구성 %s' % (s['id'], subs))
                    elif not (3 <= (by_id[s['items'][1]].get('asks') or 0) <= 4):
                        problems.append('%s 15번 asks 값 %s' % (s['id'], by_id[s['items'][1]].get('asks')))
            if len(set(s['items'])) != len(s['items']):
                problems.append('%s 안에 중복 문항' % s['id'])

    # 세트에 들어간 문항은 코칭 필드가 모두 있어야 한다
    used = set()
    for sets in data['sets'].values():
        for s in sets:
            used.update(s['items'])
    for i in sorted(used):
        q = by_id.get(i)
        if not q:
            continue
        miss = [k for k in ('open', 'hasBody', 'close', 'hasMis', 'im', 'ih') if not q[k]]
        if q['voc'] < 4:
            miss.append('voc%d' % q['voc'])
        if not q['ko']:
            miss.append('ko')
        if miss:
            problems.append('%s 필드 부족: %s' % (i, ','.join(miss)))

    # 서베이 항목 → 세트 매핑
    unmapped = [k for k in data['surveyMap'] if data['surveyMap'][k] is None]
    print('\n서베이 매핑 %d개 (세트 없음: %s)' % (len(data['surveyMap']), ', '.join(unmapped) or '없음'))
    for k, v in data['surveyMap'].items():
        if v and v not in {s['id'] for s in data['sets']['survey']}:
            problems.append('SURVEY_SET %s → 없는 세트 %s' % (k, v))

    # 주제 태그가 있는 서베이 항목은 반드시 자기 콤보 세트를 가져야 한다.
    # (운동을 전혀 하지 않음은 운동 콤보를 빼는 규칙에 쓰이므로 예외)
    set_topics = {s['id']: s['topics'] for s in data['sets']['survey']}
    for it in data.get('surveyItems', []):
        sid = data['surveyMap'].get(it['id'])
        if it['topics'] and it['id'] != 'noexercise' and not sid:
            problems.append('서베이 항목 %s 에 콤보 세트가 없음 (topics %s)' % (it['id'], ','.join(it['topics'])))
        elif sid and it['topics'] and not set(it['topics']) & set(set_topics.get(sid, [])):
            problems.append('서베이 항목 %s → %s 주제 불일치 (%s / %s)'
                            % (it['id'], sid, ','.join(it['topics']), ','.join(set_topics.get(sid, []))))

    # 두 번째 각도 세트(SURVEY_EXTRA) 정합성
    survey_ids = {s['id'] for s in data['sets']['survey']}
    survey_item_ids = set(data['surveyMap'].keys())
    for k, v in (data.get('extraMap') or {}).items():
        if k not in survey_item_ids:
            problems.append('SURVEY_EXTRA 키 %s → 서베이 항목 없음' % k)
        for sid in v:
            if sid not in survey_ids:
                problems.append('SURVEY_EXTRA %s → 없는 세트 %s' % (k, sid))

    # 콤보 1·2가 같은 주제로 겹치지 않는지 (세트 자체 중복이 아닌 주제 중복)
    print('\n문제 %d건' % len(problems))
    for p in problems:
        print(' -', p)
    print('세트 총 %d개 · 세트 문항 합계 %d (전체 문항 %d)' % (sum(len(v) for v in data['sets'].values()), len(used), len(by_id)))
    return 0 if not problems else 2


if __name__ == '__main__':
    sys.exit(main())
