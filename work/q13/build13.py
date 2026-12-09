#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""엑셀 135문항(x5*) 답변 재작성 → js/questions-13.js · js/roleplay-4.js 생성

  입력: work/q13/questions.json  (질문 원문 — 엑셀에서 옮긴 q·ko·cat·topic·fn·sub·asks)
        work/q13/answers.txt     (새 모범 답안 — 주제별로 덧붙여 쓴 블록)
  출력: js/questions-13.js, js/roleplay-4.js, work/audit/x5_sources.json
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
Q13 = os.path.join(ROOT, 'work', 'q13')
AUDIT = os.path.join(ROOT, 'work', 'audit')


KEYMAP = {'O': 'open', 'C': 'close'}


def parse_blocks(path):
    blocks = {}
    order = []
    cur = None
    for raw in open(path, encoding='utf-8'):
        line = raw.rstrip('\n')
        if not line.strip() or line.lstrip().startswith('#'):
            if line.lstrip().startswith('### '):
                pass
            else:
                continue
        if line.startswith('### '):
            cur = line[4:].strip()
            blocks[cur] = {'id': cur}
            order.append(cur)
            continue
        if cur is None:
            continue
        m = re.match(r'^([A-Z]{1,4}\d?):\s?(.*)$', line)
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


def main():
    qs = json.load(open(os.path.join(Q13, 'questions.json'), encoding='utf-8'))
    answers, order = parse_blocks(os.path.join(Q13, 'answers.txt'))
    missing = [q['id'] for q in qs if q['id'] not in answers]
    extra = [i for i in order if i not in {q['id'] for q in qs}]
    if missing:
        raise SystemExit('답변 없음 %d개: %s' % (len(missing), ', '.join(missing)))
    if extra:
        raise SystemExit('질문에 없는 id: %s' % ', '.join(extra))

    fields = ('open', 'body', 'close', 'voc', 'il', 'im', 'ih', 'mis')
    for q in qs:
        a = answers[q['id']]
        for f in fields:
            if not a.get(f):
                raise SystemExit('%s: %s 없음' % (q['id'], f))
        if len(a['body']) != 3:
            raise SystemExit('%s: body %d개 (3개 필요)' % (q['id'], len(a['body'])))
        if len(a['voc']) != 5:
            raise SystemExit('%s: voc %d개 (5개 필요)' % (q['id'], len(a['voc'])))
        if len(a['mis']) != 2:
            raise SystemExit('%s: mis %d개 (2개 필요)' % (q['id'], len(a['mis'])))

    def emit_item(q, a):
        lines = []
        head = "  { id: '%s', cat: '%s', topic: '%s', fn: '%s'," % (q['id'], q['cat'], q['topic'], q['fn'])
        if q.get('sub'):
            head += " sub: '%s', asks: %s," % (q['sub'], q['asks'])
        lines.append(head)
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

    plain = [q for q in qs if q['id'].startswith('x5') and not q['id'].startswith('x5rp')]
    rp = [q for q in qs if q['id'].startswith('x5rp')]

    head = """/* ============================================================
   난이도 5 기출 정리 — 사용자 제공 엑셀(26년 9월, 135문항) 중 롤플레이 제외
   ------------------------------------------------------------
   질문(q·ko·cat·topic·fn)만 엑셀에서 그대로 옮겼고, 답변(open·body·close·
   voc·il·im·ih·mis)은 앱의 다른 문항과 같은 형식의 표준 OPIc 모범 답안으로
   새로 작성했다. 엑셀에 적힌 사용자 본인 답변 문장과 개인 정보(거주 지역·
   가족·직장·이름)는 전혀 쓰지 않았다.
   '기출' 표시(exam)는 2026-12-10 사용자 지시로 전부 제거했다.
   ============================================================ */
QDB.push(

"""
    out = head + '\n\n'.join(emit_item(q, answers[q['id']]) for q in plain) + '\n);\n'
    open(os.path.join(ROOT, 'js', 'questions-13.js'), 'w', encoding='utf-8').write(out)

    head_r = """/* ============================================================
   롤플레이 — 사용자 제공 엑셀의 11·12번 유형 (x5rp*)
   ------------------------------------------------------------
   발문(q·ko)과 유형(sub: ask/solve)·질문 개수(asks)는 엑셀에서 옮기고,
   답변은 표준 OPIc 롤플레이 모범 답안으로 새로 작성했다. 사용자 본인
   답변과 개인 정보는 쓰지 않았다. 세트 13번(비슷한 경험)은 이 파일의
   문항이 아니라 별도 경험 문항으로 붙인다.
   ============================================================ */
QDB.push(

"""
    out_r = head_r + '\n\n'.join(emit_item(q, answers[q['id']]) for q in rp) + '\n);\n'
    open(os.path.join(ROOT, 'js', 'roleplay-4.js'), 'w', encoding='utf-8').write(out_r)

    os.makedirs(AUDIT, exist_ok=True)
    src = {q['id']: {'source': 'excel-135', 'file': 'js/questions-13.js' if not q['id'].startswith('x5rp') else 'js/roleplay-4.js'}
           for q in qs}
    json.dump(src, open(os.path.join(AUDIT, 'x5_sources.json'), 'w'), ensure_ascii=False, indent=1, sort_keys=True)
    print('questions-13.js %d문항 · roleplay-4.js %d문항' % (len(plain), len(rp)))


if __name__ == '__main__':
    main()
