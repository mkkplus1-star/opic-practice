#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""문항 출처 감사 — QDB 의 모든 문항이 출처 기록을 갖는지 검사한다.

  work/audit/x5_sources.json    사용자 제공 엑셀 135문항
  work/audit/new_sources.json   조사 자료에서 확인한 기출 175문항(+출처 URL)
  work/audit/gap_sources.json   2026-12-10 보강 78문항
                                 (source_type: review / gap_fill / supplement)
  INTRO_WARMUP                  실제 시험 1번 고정 문항(자기소개)

  출처 기록이 없는 문항이 하나라도 있으면 실패(exit 2)한다.
  후기에서 문장을 확인하지 못해 OPIc 패턴으로 채운 문항(gap_fill)은 통과시키되
  검증 기출과 섞이지 않게 따로 집계한다.
  실행: python3 tools/audit_sources.py [--write]
"""
import json
import os
import sys

import quickjs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIT = os.path.join(ROOT, 'work', 'audit')
SRC = ['js/data.js', 'js/questions-13.js', 'js/questions-14.js', 'js/questions-15.js', 'js/questions-16.js', 'js/questions-17.js', 'js/questions-18.js', 'js/questions-19.js', 'js/questions-20.js',
       'js/questions-21.js', 'js/roleplay-4.js', 'js/roleplay-5.js', 'js/roleplay-6.js',
       'js/roleplay-7.js']


def main():
    ctx = quickjs.Context()
    for rel in SRC:
        ctx.eval(open(os.path.join(ROOT, rel), encoding='utf-8').read())
    qdb = json.loads(ctx.eval("JSON.stringify(QDB.map(q => ({id: q.id, cat: q.cat, fn: q.fn, warm: !!q.warmup})))"))

    sources = {}
    sources.update(json.load(open(os.path.join(AUDIT, 'x5_sources.json'), encoding='utf-8')))
    sources.update(json.load(open(os.path.join(AUDIT, 'new_sources.json'), encoding='utf-8')))
    gap = json.load(open(os.path.join(AUDIT, 'gap_sources.json'), encoding='utf-8'))
    sources.update(gap)
    b = json.load(open(os.path.join(AUDIT, 'b_sources.json'), encoding='utf-8'))
    sources.update(b)
    for q in qdb:
        if q['warm']:
            sources[q['id']] = {'source': 'fixed-intro', 'note': '실제 OPIc 1번 고정 문항(자기소개)'}

    missing = [q['id'] for q in qdb if q['id'] not in sources]
    extra = [k for k in sources if k not in {q['id'] for q in qdb}]

    by_source = {}
    for q in qdb:
        s = sources.get(q['id'], {}).get('source', 'MISSING')
        by_source[s] = by_source.get(s, 0) + 1

    print('QDB %d문항 · 출처 기록 %d건' % (len(qdb), len(sources) - len(extra)))
    for k in sorted(by_source):
        print('  %-20s %d' % (k, by_source[k]))
    types = {}
    for q in qdb:
        st = sources.get(q['id'], {}).get('source_type', 'review')
        types[st] = types.get(st, 0) + 1
    print('출처 구분: ' + ' · '.join('%s %d' % (k, types[k]) for k in sorted(types)))
    for st in ('gap_fill', 'supplement'):
        ids = [q['id'] for q in qdb if sources.get(q['id'], {}).get('source_type') == st]
        if ids:
            print('  %s: %s' % (st, ', '.join(ids)))
    if extra:
        print('QDB 에 없는 출처 기록 %d: %s' % (len(extra), ', '.join(extra[:10])))
    if missing:
        print('출처 없는 문항 %d건: %s' % (len(missing), ', '.join(missing[:20])))
        return 2

    if '--write' in sys.argv:
        out = {k: sources[k] for k in sorted(sources) if k in {q['id'] for q in qdb}}
        json.dump(out, open(os.path.join(AUDIT, 'sources.json'), 'w', encoding='utf-8'),
                  ensure_ascii=False, indent=1, sort_keys=True)
        print('work/audit/sources.json 기록 완료')
    gap_n = sum(1 for q in qdb if sources.get(q['id'], {}).get('source_type') == 'gap_fill')
    print('모든 문항에 출처 기록이 있다 (후기 미확인 보충 %d건은 gap_fill 로 구분)' % gap_n)
    return 0


if __name__ == '__main__':
    sys.exit(main())
