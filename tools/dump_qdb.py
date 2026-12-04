#!/usr/bin/env python3
"""질문 풀 덤프 (개발용) — 주제별 문항 id·유형·발문 확인."""
import re
import sys
from collections import defaultdict

SRC = ['js/data.js', 'js/questions-1.js', 'js/questions-2.js',
       'js/questions-3.js', 'js/questions-4.js', 'js/questions-5.js',
       'js/roleplay.js', 'js/combos.js']


def load():
    src = ''
    for f in SRC:
        try:
            src += '\n' + open(f, encoding='utf-8').read()
        except FileNotFoundError:
            pass
    objs = []
    for m in re.finditer(r"\{\s*id:\s*'([^']+)'", src):
        end = src.find('\n  },', m.end())
        if end == -1 or end > m.end() + 4500:
            end = m.end() + 4500
        block = src[m.start():end]
        def g(field):
            mm = re.search(r"[\s,{]" + field + r":\s*'([^']*)'", block)
            return mm.group(1) if mm else ''
        mq = re.search(r"[\s,]q:\s*(['\"])(.*?)\1,?\s*\n", block, re.S)
        if not mq:
            continue
        objs.append({'id': m.group(1), 'cat': g('cat'), 'topic': g('topic'),
                     'topics': g('topics'), 'fn': g('fn'), 'sub': g('sub'),
                     'set': g('set'), 'q': ' '.join(mq.group(2).split()),
                     'block': block})
    return objs


def main():
    objs = load()
    mode = sys.argv[1] if len(sys.argv) > 1 else 'all'
    only = sys.argv[2] if len(sys.argv) > 2 else None
    by = defaultdict(list)
    for o in objs:
        k = ('RP:' + o['set']) if o['cat'] == 'roleplay' else (o['topic'] or o['topics'] or o['cat'])
        by[k].append(o)
    print('total', len(objs))
    for k in sorted(by):
        if only and only != k:
            continue
        if mode == 'summary':
            fns = defaultdict(int)
            for o in by[k]:
                fns[o['fn']] += 1
            print(f"{k:24s} n={len(by[k]):2d} " + ' '.join(f"{a}:{b}" for a, b in fns.items()))
        else:
            print('\n##', k, len(by[k]))
            for o in by[k]:
                print('  ', o['id'], '|', o['fn'], '|', o['sub'], '|', o['q'][:150])


if __name__ == '__main__':
    main()
