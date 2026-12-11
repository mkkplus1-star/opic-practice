#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""audio/manifest.json 정리 — 현재 QDB 에 있는 문항의 음성만 남긴다.

  · QDB 에 없는 id 의 mp3 파일을 지운다(창작 문항을 걷어낸 뒤 남은 파일).
  · manifest 는 현재 QDB 문항만 담아 다시 쓴다.
  실행: python3 tools/prune_audio.py [--dry-run]
"""
import json
import os
import sys

import quickjs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = ['js/data.js', 'js/questions-13.js', 'js/questions-14.js', 'js/questions-15.js', 'js/questions-16.js',
       'js/questions-17.js', 'js/questions-18.js', 'js/roleplay-4.js', 'js/roleplay-5.js', 'js/roleplay-6.js']
AUDIO = os.path.join(ROOT, 'audio')


def main():
    dry = '--dry-run' in sys.argv
    ctx = quickjs.Context()
    for rel in SRC:
        ctx.eval(open(os.path.join(ROOT, rel), encoding='utf-8').read())
    ids = [i for i in json.loads(ctx.eval('JSON.stringify(QDB.map(q => q.id))'))]

    mpath = os.path.join(AUDIO, 'manifest.json')
    old = json.load(open(mpath, encoding='utf-8'))
    keep, missing = {}, []
    for qid in ids:
        path = os.path.join(AUDIO, qid + '.mp3')
        if os.path.exists(path) and os.path.getsize(path) > 2000:
            keep[qid] = {'file': qid + '.mp3', 'bytes': os.path.getsize(path)}
        else:
            missing.append(qid)

    removed = 0
    for name in os.listdir(AUDIO):
        if not name.endswith('.mp3'):
            continue
        qid = name[:-4]
        if qid in keep:
            continue
        removed += 1
        if not dry:
            os.remove(os.path.join(AUDIO, name))

    if not dry:
        json.dump(keep, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)

    print('문항 %d · 음성 %d · 정리한 파일 %d · 이전 manifest %d'
          % (len(ids), len(keep), removed, len(old)))
    if missing:
        print('음성 없음 %d: %s' % (len(missing), ', '.join(missing)))
        return 2
    return 0


if __name__ == '__main__':
    sys.exit(main())
