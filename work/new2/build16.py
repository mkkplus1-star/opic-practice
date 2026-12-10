#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""questions-16.js 생성기 (2026-12-10 오후 보강)

  work/new2/part1.py ~ part4.py 의 QUESTIONS 목록을 읽어
  js/questions-16.js 와 work/audit/b_sources.json 을 만든다.

  실행: cd opic-practice && python3 work/new2/build16.py
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import part1, part2, part3, part4  # noqa: E402

QUESTIONS = part1.QUESTIONS + part2.QUESTIONS + part3.QUESTIONS + part4.QUESTIONS
SOURCES = {}
for mod in (part1, part2, part3, part4):
    SOURCES.update(getattr(mod, 'SOURCES', {}))

FIELDS = ['id', 'cat', 'topic', 'fn', 'sub', 'asks', 'q', 'ko', 'open', 'body', 'close',
          'voc', 'il', 'im', 'ih', 'mis']
REQUIRED = ['id', 'cat', 'topic', 'fn', 'q', 'ko', 'open', 'body', 'close', 'voc', 'il', 'im', 'ih', 'mis']


def check():
    errs = []
    ids = set()
    for q in QUESTIONS:
        qid = q.get('id', '?')
        for k in REQUIRED:
            if k not in q or (k not in ('asks',) and q[k] in (None, '', [], 0) and k != 'asks'):
                errs.append('%s: 필드 없음 %s' % (qid, k))
        if qid in ids:
            errs.append('%s: id 중복' % qid)
        ids.add(qid)
        if len(q.get('body', [])) != 3:
            errs.append('%s: body 3개 아님 (%d)' % (qid, len(q.get('body', []))))
        if len(q.get('voc', [])) < 5:
            errs.append('%s: voc 5개 미만 (%d)' % (qid, len(q.get('voc', []))))
        if len(q.get('mis', [])) != 2:
            errs.append('%s: mis 2개 아님 (%d)' % (qid, len(q.get('mis', []))))
        if qid not in SOURCES:
            errs.append('%s: 출처 기록 없음' % qid)
        if q.get('sub') and q['sub'] not in ('ask', 'solve', 'alt', 'exp'):
            errs.append('%s: sub 값 이상 %s' % (qid, q['sub']))
    for k in SOURCES:
        if k not in ids:
            errs.append('출처에만 있는 id %s' % k)
    return errs


def js_value(v):
    return json.dumps(v, ensure_ascii=False)


def emit_js():
    out = []
    out.append('''/* ============================================================
   2026-12-10 오후 보강 — 검증 기출 추가 (56문항)
   ------------------------------------------------------------
   출처: 2025~2026 응시 후기(네이버 블로그·티스토리·벨로그·오픽 갤러리)와
   기출 정리글, 유튜브 오픽 강의(여우오픽) 정리본에서 확인한 질문만 넣었다.
   문항별 출처는 work/audit/b_sources.json 에 1:1로 남겼고,
   source_type 이 "review"    → 영어 문장을 그대로 확인
   source_type 이 "review_ko" → 후기에 한국어로 적힌 질문을 실제 표현으로 옮김
   이다. 답변은 전부 새로 쓴 표준 모범 답안이며 '기출' 배지(exam)는 넣지 않는다.
   ============================================================ */
QDB.push(
''')
    rows = []
    for q in QUESTIONS:
        lines = []
        head = "  { id: '%s', cat: %s, topic: %s, fn: %s," % (
            q['id'], js_value(q['cat']), js_value(q['topic']), js_value(q['fn']))
        if q.get('sub'):
            head += " sub: %s," % js_value(q['sub'])
        if q.get('asks'):
            head += " asks: %d," % q['asks']
        lines.append(head)
        lines.append("    q: %s," % js_value(q['q']))
        lines.append("    ko: %s," % js_value(q['ko']))
        lines.append("    open: %s," % js_value(q['open']))
        lines.append("    body: [%s]," % ', '.join(js_value(b) for b in q['body']))
        lines.append("    close: %s," % js_value(q['close']))
        lines.append("    voc: [%s]," % ', '.join(js_value(v) for v in q['voc']))
        lines.append("    il: %s," % js_value(q['il']))
        lines.append("    im: %s," % js_value(q['im']))
        lines.append("    ih: %s," % js_value(q['ih']))
        lines.append("    mis: [%s] }," % ', '.join(js_value(m) for m in q['mis']))
        rows.append('\n'.join(lines))
    out.append('\n\n'.join(rows).rstrip(',') )
    out.append('\n);\n')
    path = os.path.join(ROOT, 'js', 'questions-16.js')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(''.join(out))
    jpath = os.path.join(ROOT, 'work', 'audit', 'b_sources.json')
    json.dump(SOURCES, open(jpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=1, sort_keys=True)
    print('questions-16.js: %d문항 · %.1f KB' % (len(QUESTIONS), os.path.getsize(path) / 1024))
    print('b_sources.json: %d건' % len(SOURCES))


def main():
    errs = check()
    if errs:
        print('문제 %d건' % len(errs))
        for e in errs:
            print(' -', e)
        return 1
    emit_js()
    return 0


if __name__ == '__main__':
    sys.exit(main())
