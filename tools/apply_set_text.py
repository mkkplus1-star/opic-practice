#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build/text_*.py 의 발문/해석을 js 문항 파일에 반영한다.

사용법
  python3 tools/apply_set_text.py --check   # 무엇이 바뀔지 미리 보기
  python3 tools/apply_set_text.py           # 실제 반영

동작
  - id: 'xxxx' 가 있는 객체 블록 안에서 q: / ko: 줄만 새 값으로 바꾼다.
  - 따옴표는 본문에 없는 쪽을 고르고, 둘 다 있으면 작은따옴표를 이스케이프한다.
"""
import argparse
import glob
import importlib.util
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ['js/data.js', 'js/questions-1.js', 'js/questions-2.js', 'js/questions-3.js',
         'js/questions-4.js', 'js/questions-5.js', 'js/roleplay.js', 'js/questions-6.js']


def load_text():
    out = {}
    for path in sorted(glob.glob(os.path.join(ROOT, 'build', 'text_*.py'))):
        spec = importlib.util.spec_from_file_location('t_' + os.path.basename(path), path)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        for k, v in getattr(mod, 'TEXT', {}).items():
            if k in out:
                raise SystemExit('중복 id: %s (%s)' % (k, path))
            out[k] = v
    return out


def lit(text):
    if "'" not in text:
        return "'" + text + "'"
    if '"' not in text:
        return '"' + text + '"'
    return "'" + text.replace('\\', '\\\\').replace("'", "\\'") + "'"


def apply(texts, check):
    missing = set(texts)
    changed = 0
    for rel in FILES:
        path = os.path.join(ROOT, rel)
        if not os.path.exists(path):
            continue
        lines = open(path, encoding='utf-8').read().split('\n')
        cur = None
        done_q = done_ko = False
        for i, line in enumerate(lines):
            m = re.search(r"\{\s*id:\s*'([^']+)'", line)
            if m:
                cur = m.group(1)
                done_q = done_ko = False
            if cur not in texts:
                continue
            if not done_q and re.match(r"^\s*q:\s*", line):
                new = lit(texts[cur][0])
                lines[i] = re.sub(r"^(\s*q:\s*).*$", lambda mm: mm.group(1) + new + ',', line)
                done_q = True
                missing.discard(cur)
                changed += 1
            elif done_q and not done_ko and re.match(r"^\s*ko:\s*", line):
                new = lit(texts[cur][1])
                lines[i] = re.sub(r"^(\s*ko:\s*).*$", lambda mm: mm.group(1) + new + ',', line)
                done_ko = True
                changed += 1
        if check:
            print('%s: %d lines inspected' % (rel, len(lines)))
            continue
        open(path, 'w', encoding='utf-8').write('\n'.join(lines))
    print('반영 %d개 필드' % changed)
    if missing:
        print('찾지 못한 id %d개: %s' % (len(missing), ', '.join(sorted(missing))))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    args = ap.parse_args()
    texts = load_text()
    print('재작성 대상 %d문항' % len(texts))
    apply(texts, args.check)


if __name__ == '__main__':
    sys.exit(main())
