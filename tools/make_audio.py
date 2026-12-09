#!/usr/bin/env python3
"""질문 오디오(MP3) 생성기 — edge-tts en-US-AvaMultilingualNeural

사용법
  python3 tools/make_audio.py            # 없는 파일만 생성 (이어받기)
  python3 tools/make_audio.py --force    # 전부 다시 생성
  python3 tools/make_audio.py --only pk01,bh02

생성 위치: audio/<id>.mp3, 목록: audio/manifest.json (id → 파일명·글자 수)
질문 본문은 js/data.js, js/questions-*.js 에서 읽는다.
"""
import argparse
import asyncio
import json
import os
import re
import sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = ['js/data.js', 'js/questions-1.js', 'js/questions-2.js',
       'js/questions-3.js', 'js/questions-4.js', 'js/questions-5.js',
       'js/questions-6.js', 'js/roleplay.js',
       'js/questions-7.js', 'js/questions-8.js', 'js/questions-9.js', 'js/roleplay-2.js',
       'js/questions-10.js', 'js/roleplay-3.js', 'js/questions-11.js',
       'js/questions-12.js', 'js/questions-13.js', 'js/roleplay-4.js']
OUT = os.path.join(ROOT, 'audio')
VOICE = 'en-US-AvaMultilingualNeural'
RATE = '-5%'          # 실제 OPIc 화자와 비슷한 속도 (살짝 천천히)
PITCH = '+0Hz'
CONCURRENCY = 8


def read_js(src_files):
    return '\n'.join(open(os.path.join(ROOT, f), encoding='utf-8').read() for f in src_files)


def js_string_at(text, i):
    """text[i] 가 따옴표일 때 JS 문자열 리터럴을 읽어 (값, 끝 위치) 반환."""
    quote = text[i]
    i += 1
    out = []
    while i < len(text):
        c = text[i]
        if c == '\\':
            nxt = text[i + 1]
            mapping = {'n': '\n', 't': '\t', 'r': '\r', "'": "'", '"': '"', '\\': '\\', '/': '/'}
            out.append(mapping.get(nxt, nxt))
            i += 2
            continue
        if c == quote:
            return ''.join(out), i + 1
        if c == '\n':
            break
        out.append(c)
        i += 1
    return None, i


def extract_questions():
    src = read_js(SRC)
    items = []
    for m in re.finditer(r"\bid:\s*'([^']+)'", src):
        qid = m.group(1)
        window = src[m.end():m.end() + 3000]
        qm = re.search(r"[\s,]q:\s*(['\"])", window)
        if not qm:
            continue
        start = m.end() + qm.start(1)
        text, _ = js_string_at(src, start)
        if not text:
            continue
        # 롤플레이 등 추가 발문 필드
        extra = ''
        eidx = src.find('id:', m.end())
        block = src[m.end(): eidx if eidx != -1 else m.end() + 3000]
        em = re.search(r"[\s,]ask:\s*(['\"])", block)
        if em:
            etxt, _ = js_string_at(src, m.end() + em.start(1))
            if etxt:
                extra = ' ' + etxt
        items.append({'id': qid, 'text': text + extra})
    # 같은 id가 두 번 잡히면 첫 번째만
    seen, uniq = set(), []
    for it in items:
        if it['id'] in seen:
            continue
        seen.add(it['id'])
        uniq.append(it)
    return uniq


def clean(text):
    t = text.replace('\u2019', "'").replace('\u2018', "'")
    t = t.replace('\u201c', '"').replace('\u201d', '"')
    t = t.replace('\u2014', ', ').replace('\u2013', ', ')
    t = re.sub(r'\s+', ' ', t).strip()
    return t


async def synth(qid, text, force, sem, counter, total):
    path = os.path.join(OUT, qid + '.mp3')
    if not force and os.path.exists(path) and os.path.getsize(path) > 2000:
        counter['skip'] += 1
        return qid, os.path.getsize(path), 'skip'
    async with sem:
        for attempt in range(1, 5):
            try:
                comm = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH)
                await comm.save(path)
                size = os.path.getsize(path)
                if size < 2000:
                    raise RuntimeError('too small: %d' % size)
                counter['done'] += 1
                print('  [%d/%d] %s  %d KB' % (counter['done'] + counter['skip'], total, qid, size // 1024), flush=True)
                return qid, size, 'ok'
            except Exception as e:  # noqa: BLE001
                if attempt == 4:
                    counter['fail'].append(qid)
                    print('  !! %s 실패: %s' % (qid, e), flush=True)
                    return qid, 0, 'fail'
                await asyncio.sleep(1.5 * attempt)


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--only', default='')
    args = ap.parse_args()

    qs = extract_questions()
    qs = [q for q in qs if re.fullmatch(r'[A-Za-z0-9_-]+', q['id'])]
    if args.only:
        keep = {x.strip() for x in args.only.split(',') if x.strip()}
        qs = [q for q in qs if q['id'] in keep]
    print('질문 %d개 · 음성 %s · rate %s' % (len(qs), VOICE, RATE), flush=True)

    os.makedirs(OUT, exist_ok=True)
    sem = asyncio.Semaphore(CONCURRENCY)
    counter = {'done': 0, 'skip': 0, 'fail': []}
    results = await asyncio.gather(*[synth(q['id'], clean(q['text']), args.force, sem, counter, len(qs)) for q in qs])

    manifest = {}
    for q in qs:
        path = os.path.join(OUT, q['id'] + '.mp3')
        if os.path.exists(path):
            manifest[q['id']] = {'file': q['id'] + '.mp3', 'bytes': os.path.getsize(path)}
    # 기존 manifest 병합 (부분 생성 시)
    mpath = os.path.join(OUT, 'manifest.json')
    if os.path.exists(mpath):
        try:
            old = json.load(open(mpath, encoding='utf-8'))
            old.update(manifest)
            manifest = old
        except Exception:
            pass
    with open(mpath, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=0, sort_keys=True)

    total_bytes = sum(v['bytes'] for v in manifest.values())
    print('\n완료: 생성 %d · 건너뜀 %d · 실패 %d' % (counter['done'], counter['skip'], len(counter['fail'])))
    print('manifest %d개 · 총 %.1f MB' % (len(manifest), total_bytes / 1024 / 1024))
    if counter['fail']:
        print('실패 목록:', ','.join(counter['fail']))
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
