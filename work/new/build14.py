#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""검증 기출 문항 생성 — js/questions-14.js · js/roleplay-5.js

  입력
    work/new/answers.txt      내가 쓴 검증 문항(2026-12-09 조사) + 120문항 답변 블록
    opic-research-20261210/verified-questions.json   (질문 원문·출처 URL)
    work/new/sources_map.json (T코드 → 이름·URL, 내가 쓴 문항용)
  출력
    js/questions-14.js, js/roleplay-5.js, work/audit/new_sources.json
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NEW = os.path.join(ROOT, 'work', 'new')
AUDIT = os.path.join(ROOT, 'work', 'audit')
RESEARCH = os.path.join(os.path.dirname(ROOT), 'opic-research-20261210', 'verified-questions.json')

KEYMAP = {'O': 'open', 'C': 'close'}


def parse_blocks(path):
    blocks, order, cur = {}, [], None
    for raw in open(path, encoding='utf-8'):
        line = raw.rstrip('\n')
        if line.startswith('### '):
            cur = line[4:].strip()
            blocks[cur] = {'id': cur}
            order.append(cur)
            continue
        if not line.strip() or line.lstrip().startswith('#'):
            continue
        if cur is None:
            continue
        m = re.match(r'^([A-Z]{1,5}\d?):\s?(.*)$', line)
        if not m:
            raise SystemExit('해석 실패 [%s]: %s' % (cur, line[:80]))
        key, val = m.group(1), m.group(2).strip()
        if key in ('B1', 'B2', 'B3'):
            blocks[cur].setdefault('body', []).append(val)
        elif key == 'V':
            blocks[cur]['voc'] = [x.strip() for x in val.split('|') if x.strip()]
        elif key == 'M':
            blocks[cur]['mis'] = [x.strip() for x in val.split('|') if x.strip()]
        else:
            blocks[cur][KEYMAP.get(key, key.lower())] = val
    return blocks, order


def js(s):
    return s.replace('\\', '\\\\').replace("'", "\\'")


def check(a, qid):
    for f in ('open', 'body', 'close', 'voc', 'il', 'im', 'ih', 'mis'):
        if not a.get(f):
            raise SystemExit('%s: %s 없음' % (qid, f))
    if len(a['body']) != 3:
        raise SystemExit('%s: body %d개' % (qid, len(a['body'])))
    if len(a['voc']) != 5:
        raise SystemExit('%s: voc %d개' % (qid, len(a['voc'])))
    if len(a['mis']) != 2:
        raise SystemExit('%s: mis %d개' % (qid, len(a['mis'])))


def emit(q, a):
    lines = ["  { id: '%s', cat: '%s', topic: '%s', fn: '%s'," % (q['id'], q['cat'], q['topic'], q['fn'])]
    if q.get('sub'):
        lines[0] += " sub: '%s', asks: %s," % (q['sub'], q.get('asks', 0))
    lines.append("    q: '%s'," % js(q['q']))
    lines.append("    ko: '%s'," % js(q['ko']))
    lines.append("    open: '%s'," % js(a['open']))
    lines.append("    body: [%s]," % ', '.join("'%s'" % js(b) for b in a['body']))
    lines.append("    close: '%s'," % js(a['close']))
    lines.append("    voc: [%s]," % ', '.join("'%s'" % js(v) for v in a['voc']))
    lines.append("    il: '%s'," % js(a['il']))
    lines.append("    im: '%s'," % js(a['im']))
    lines.append("    ih: '%s'," % js(a['ih']))
    lines.append("    mis: [%s] }," % ', '.join("'%s'" % js(m) for m in a['mis']))
    return '\n'.join(lines)


HEAD = """/* ============================================================
   검증 기출 문항 %d개 (%s)
   ------------------------------------------------------------
   실제 응시 후기·공개 기출 정리글에서 질문 문장이 확인된 문항만 담았다.
   창작·추정 문항은 없다. 문항별 출처(URL·후기 날짜·등급)는
   work/audit/new_sources.json 과 README 의 출처 표에 있다.
   답변은 표준 OPIc 모범 답안으로 새로 작성했다(사용자 개인 답변 미사용).
   ============================================================ */
QDB.push(

"""

RP_HEAD = """/* ============================================================
   롤플레이 — 검증 기출 11·12·13번 (%d문항)
   ------------------------------------------------------------
   11번 질문하기 · 12번 문제·대안 · 13번 비슷한 경험 구조 그대로.
   출처는 work/audit/new_sources.json 참조.
   ============================================================ */
QDB.push(

"""


def main():
    ans, order = parse_blocks(os.path.join(NEW, 'answers.txt'))
    research = {r['id']: r for r in json.load(open(RESEARCH, encoding='utf-8'))['items']}
    smap = json.load(open(os.path.join(NEW, 'sources_map.json'), encoding='utf-8'))

    items = []
    # 1) 내가 쓴 검증 문항 (Q·K 등이 answers.txt 안에 있음)
    mine = []
    for qid in order:
        a = ans[qid]
        if not qid.startswith('v'):
            if not a.get('q'):
                raise SystemExit('%s: Q 없음' % qid)
            mine.append({
                'id': qid, 'cat': a['cat'], 'topic': a['top'], 'fn': a['fn'],
                'q': a['q'], 'ko': a['k'], 'sub': a.get('sub'), 'asks': int(a.get('asks') or 0),
                'src': a.get('src', ''), 'tier': 'B',
            })
    # 2) 120문항 (질문은 조사 파일에서)
    imported = []
    for vid in [k for k in order if k.startswith('v')]:
        r = research.get(vid[1:])
        if not r:
            raise SystemExit('조사 파일에 없는 id: %s' % vid)
        fn = r['fn']
        sub = None
        asks = 0
        if fn in ('rp11', 'rp12', 'rp13'):
            sub = {'rp11': 'ask', 'rp12': 'solve', 'rp13': 'exp'}[fn]
            fn = '롤플레이'
            asks = {'ask': 4, 'solve': 3, 'exp': 0}[sub]
        imported.append({
            'id': vid, 'cat': r['cat'], 'topic': r['topic'], 'fn': fn,
            'q': r['q'], 'ko': r['ko'], 'sub': sub, 'asks': asks,
            'src': r['source_code'], 'tier': r.get('tier', ''), 'url': r['source_url'],
            'name': r['source_name'], 'date': r['source_date'], 'group': r.get('combo_group', ''),
        })

    for it in mine + imported:
        a = ans[it['id']]
        check(a, it['id'])
        items.append((it, a))

    plain = [(i, a) for i, a in items if not i.get('sub')]
    rp = [(i, a) for i, a in items if i.get('sub')]

    out = HEAD % (len(plain), '검증 기출') + '\n\n'.join(emit(i, a) for i, a in plain) + '\n);\n'
    open(os.path.join(ROOT, 'js', 'questions-14.js'), 'w', encoding='utf-8').write(out)
    out_r = RP_HEAD % len(rp) + '\n\n'.join(emit(i, a) for i, a in rp) + '\n);\n'
    open(os.path.join(ROOT, 'js', 'roleplay-5.js'), 'w', encoding='utf-8').write(out_r)

    os.makedirs(AUDIT, exist_ok=True)
    src = {}
    for it in mine:
        codes = [c.strip() for c in it['src'].split('/') if c.strip()]
        refs = [smap.get(c, {}) for c in codes]
        src[it['id']] = {'source': 'research-20261209', 'codes': codes,
                         'urls': [r.get('url') for r in refs if r.get('url')],
                         'names': [r.get('name') for r in refs if r.get('name')], 'tier': 'B'}
    for it in imported:
        src[it['id']] = {'source': 'research-20261210', 'code': it['src'], 'url': it['url'],
                         'name': it['name'], 'date': it['date'], 'tier': it['tier']}
    json.dump(src, open(os.path.join(AUDIT, 'new_sources.json'), 'w'), ensure_ascii=False, indent=1, sort_keys=True)
    print('questions-14.js %d문항 · roleplay-5.js %d문항 · 출처 %d건' % (len(plain), len(rp), len(src)))


if __name__ == '__main__':
    main()
