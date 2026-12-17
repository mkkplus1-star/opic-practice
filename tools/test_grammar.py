#!/usr/bin/env python3
"""OPIc 문법 점검(시제·관사·단수/복수) 엔진 테스트.

  python3 tools/test_grammar.py            # 전체 (단위 케이스 + 오탐 코퍼스)
  python3 tools/test_grammar.py --corpus   # 오탐 코퍼스만

quickjs(파이썬 패키지)로 js/grammar.js를 실제로 실행해 검사한다.
"""
import json
import os
import sys

import quickjs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = os.path.join(ROOT, 'js')

# (문항, 텍스트, 기대)  기대: {'tense':n,'article':n,'plural':n} — None이면 "0건"
CASES = [
    # ---------- 정상 발화: 아무것도 잡히면 안 된다 ----------
    ('과거경험', "Last summer I went to a small cafe near my apartment with my friends. We ordered two cups of coffee and talked for three hours. It was a really nice day, so I still remember it.", {'tense': 0, 'article': 0, 'plural': 0}),
    ('묘사', "The park is located near my house. There are many trees and a wide path along the river. It is a good place to walk with my family.", {'tense': 0, 'article': 0, 'plural': 0}),
    ('습관/루틴', "I usually go to the gym after work. I work out for about an hour, and then I have dinner with my wife. On weekends we go hiking in the mountains.", {'tense': 0, 'article': 0, 'plural': 0}),
    ('이슈', "I think working from home is a good idea because it saves time. For example, I do not need to drive to the office every morning, so I can spend more time with my family.", {'tense': 0, 'article': 0, 'plural': 0}),
    ('비교', "The city is much busier than the countryside. There are more restaurants and stores in the city, but the countryside is quieter and the air is cleaner.", {'tense': 0, 'article': 0, 'plural': 0}),
    ('롤플레이', "Hello, this is Jeongjae Lee. I am calling about the reservation I made last week. Could you check the time for me? And is there a parking lot near the hotel?", {'tense': 0, 'article': 0, 'plural': 0}),

    # ---------- 시제 ----------
    ('과거경험', "Yesterday I go to the cafe with my friend and we talk for two hours.", {'tense': 1}),
    ('과거경험', "Last year I visit Jeju Island with my family. We stay there for four days.", {'tense': 1}),
    ('과거경험', "I didn't went to the party because I was tired.", {'tense': 1}),
    ('과거경험', "I have went to Busan three times.", {'tense': 1}),
    ('과거경험', "When I was a child, I live in a small town near the sea.", {'tense': 1}),
    ('과거경험', "Two years ago I start a new job at a big company.", {'tense': 1}),
    ('과거경험', "Last weekend I went to the market with my wife and we buy some vegetables.", {'tense': 1}),
    ('과거경험', "Last weekend I went to the market with my wife. We buy some vegetables and cook dinner together. It was delicious.", {'tense': 0}),
    ('습관/루틴', "Usually I get up at seven and go to work by bus.", {'tense': 0}),
    ('묘사', "There is a big window in my room, so the room is bright in the morning.", {'tense': 0}),

    # ---------- 관사 ----------
    ('과거경험', "I went to cafe with my friend and had a good time.", {'article': 1}),
    ('묘사', "It is good movie, so I watched it twice.", {'article': 1}),
    ('묘사', "My father is doctor at a big hospital.", {'article': 1}),
    ('과거경험', "I ate a apple and an banana for breakfast.", {'article': 2}),
    ('습관/루틴', "I usually exercise in morning before work.", {'article': 1}),
    ('묘사', "My sister can play piano very well.", {'article': 1}),
    ('과거경험', "I have car, so I drive to work every day.", {'article': 1}),
    ('묘사', "It is best place in my city.", {'article': 1}),
    ('과거경험', "I met friend at the station and we took bus to the mall.", {'article': 2}),

    # ---------- 단수/복수 ----------
    ('과거경험', "I bought two book and three pen at the store.", {'plural': 2}),
    ('습관/루틴', "I meet many friend at the gym.", {'plural': 1}),
    ('과거경험', "I lived there for several year.", {'plural': 1}),
    ('묘사', "There is many people in the park on weekends.", {'plural': 1}),
    ('묘사', "People is very kind in my town.", {'plural': 1}),
    ('묘사', "My brother go to school by bike.", {'plural': 1}),
    ('묘사', "One of the best movie I saw is this one.", {'plural': 1}),
    ('과거경험', "I made a friends at the language school.", {'plural': 1}),
    ('과거경험', "I got many informations about the trip.", {'plural': 1}),
    ('습관/루틴', "I go to the gym with two person from my office.", {'plural': 1}),
    ('묘사', "These book are very interesting.", {'plural': 1}),
    ('묘사', "The children plays in the park every day.", {'plural': 1}),

    # ---------- 추가: 정상 발화·오류 혼합 ----------
    ('롤플레이', "Hi, I'm calling about the reservation. Can I change the date? What time does the store close? Do you have a parking lot?", {'tense': 0, 'article': 0, 'plural': 0}),
    ('묘사', "There are two bedrooms and a kitchen in my apartment. The kitchen is small, but I like it.", {'tense': 0, 'article': 0, 'plural': 0}),
    ('과거경험', "I went to the beach last summer and I swam all day. It was the best day of the year.", {'tense': 0, 'article': 0, 'plural': 0}),
    ('습관/루틴', "I usually take the bus to work. It takes about forty minutes, and I listen to music on the way.", {'tense': 0, 'article': 0, 'plural': 0}),
    ('묘사', "I have a dog and a cat. My dog likes to run in the park, and my cat sleeps all day.", {'tense': 0, 'article': 0, 'plural': 0}),
    ('이슈', "I think it is a big problem because many people do not have time to cook at home.", {'tense': 0, 'article': 0, 'plural': 0}),
    ('롤플레이', "I would like to book a table for two people at seven. Is there a window seat?", {'tense': 0, 'article': 0, 'plural': 0}),
    # 약어는 글자 이름으로 읽는다 — an MP3(em) · a USB(you)
    ('롤플레이', "I want to buy an MP3 player, and I need a USB cable for it.", {'tense': 0, 'article': 0, 'plural': 0}),
    ('롤플레이', "I want to buy a MP3 player this weekend.", {'article': 1}),
    ('과거경험', "Last year I go to the beach with my family.", {'tense': 1}),
    ('과거경험', "When I was young, my family move to another city.", {'tense': 1}),
    ('묘사', "There are three room in my apartment.", {'plural': 1}),
    ('습관/루틴', "I check my phone every minutes.", {'plural': 1}),
    ('묘사', "I live in a small apartment near station.", {'article': 1}),
    ('과거경험', "I was very tired, so I take a taxi home.", {'tense': 1}),
    ('묘사', "People in Korea use smartphone a lot and they pay with it.", {'article': 1}),
    ('묘사', "It have a small screen and a bad battery.", {'plural': 1}),
    ('과거경험', "I restart it two time but it did not work.", {'plural': 1}),
    ('묘사', "We print document at home from the government website.", {'article': 1}),
]

CLEAN_TEXTS = [c[1] for c in CASES if c[2].get('tense', 0) == 0 and c[2].get('article', 0) == 0 and c[2].get('plural', 0) == 0]


def load_ctx():
    ctx = quickjs.Context()
    with open(os.path.join(JS, 'grammar.js'), encoding='utf-8') as f:
        ctx.eval(f.read())
    return ctx


def run_cases(ctx):
    fails = []
    for i, (fn, text, expect) in enumerate(CASES):
        payload = json.dumps({'text': text, 'q': {'fn': fn, 'q': 'test'}})
        out = ctx.eval('JSON.stringify(OPIC_GRAMMAR.check(%s.text, %s.q))' % (payload, payload))
        r = json.loads(out)
        ok = True
        for k, v in expect.items():
            if r['counts'][k] != v:
                ok = False
        tag = 'PASS' if ok else 'FAIL'
        if not ok:
            fails.append((i, fn, text, expect, r['counts'], [f['quote'] + ' → ' + f['fix'] for f in r['findings']]))
        print('[%s] #%02d %-6s %s' % (tag, i, fn, text[:70]))
        if not ok:
            print('       기대 %s / 실제 %s' % (expect, {k: r['counts'][k] for k in ('tense', 'article', 'plural')}))
            for f in r['findings']:
                print('       · [%s] %s → %s  (%s)' % (f['type'], f['quote'], f['fix'], f['msg']))
    return fails


def load_qdb(ctx):
    for name in ['data.js', 'questions-13.js', 'questions-14.js', 'questions-15.js', 'questions-16.js', 'questions-17.js', 'questions-18.js',
                 'questions-19.js', 'questions-20.js', 'questions-21.js',
                 'roleplay-4.js', 'roleplay-5.js', 'roleplay-6.js', 'roleplay-7.js']:
        path = os.path.join(JS, name)
        if os.path.exists(path):
            with open(path, encoding='utf-8') as f:
                ctx.eval(f.read())
    return ctx.eval('QDB.length')


def run_corpus(ctx):
    """모범 답변(open·body·close·il·im·ih)으로 오탐 측정 — 좋은 영어에는 0건이어야 한다."""
    n = load_qdb(ctx)
    out = ctx.eval("""
      (function () {
        var res = { total: 0, q: 0, hits: [] };
        QDB.forEach(function (q) {
          var texts = [];
          function push(x) { if (typeof x === 'string' && /[a-z]/i.test(x)) texts.push(x); }
          [q.open, q.close, q.il, q.im, q.ih].forEach(push);
          (q.body || []).forEach(function (b) { push(String(b).replace(/^[^"“]*[—:-]\\s*/, '').replace(/^["“]|["”]$/g, '')); });
          texts.forEach(function (t) {
            var r;
            try { r = OPIC_GRAMMAR.check(t, q); } catch (e) { res.hits.push('ERR ' + e); return; }
            res.total += 1;
            r.findings.forEach(function (f) {
              res.hits.push([q.id, q.fn, f.type, f.quote, f.fix, t.slice(0, 100)].join(' | '));
            });
          });
          res.q += 1;
        });
        return JSON.stringify(res);
      })()
    """)
    r = json.loads(out)
    print('\n=== 오탐 코퍼스: 문항 %d개 · 문장 %d개 → 지적 %d건 ===' % (r['q'], r['total'], len(r['hits'])))
    for h in r['hits'][:80]:
        print('  ' + h)
    return r


if __name__ == '__main__':
    ctx = load_ctx()
    only_corpus = '--corpus' in sys.argv
    fails = []
    if not only_corpus:
        fails = run_cases(ctx)
        print('\n=== 단위 케이스: %d/%d PASS ===' % (len(CASES) - len(fails), len(CASES)))
    corpus = run_corpus(ctx)
    if fails:
        sys.exit(1)
