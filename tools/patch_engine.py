#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""app.js 출제 엔진을 콤보 세트 방식으로 교체 (1회성 패치 스크립트)."""
import io
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, 'js', 'app.js')

NEW = r'''  /* ==========================================================
     콤보 세트 출제 — js/combos.js 의 COMBO_SETS 를 그대로 재생한다.
     실제 시험은 문항을 낱개로 뽑지 않고, 같은 주제 3문항이 한 세트로
     이어진다. 유형(fn)으로 문항을 골라 맞추던 방식은 쓰지 않는다.
     ========================================================== */
  const QBY_ID = {};
  QDB.forEach(q => { if (q && q.id && !QBY_ID[q.id]) QBY_ID[q.id] = q; });

  function setQuestions(set, limit) {
    if (!set) return [];
    const qs = (set.items || []).map(id => QBY_ID[id]).filter(Boolean);
    return limit ? qs.slice(0, limit) : qs;
  }

  /* 세트가 다루는 주제 태그 — 없으면 첫 문항의 주제를 쓴다 */
  function topicsOfSet(set) {
    if (!set) return [];
    if (set.topics && set.topics.length) return set.topics;
    const first = QBY_ID[(set.items || [])[0]];
    if (!first) return [];
    if (first.topics) return first.topics.slice();
    return [first.topic || first.cat];
  }

  /* 서베이에서 고른 항목 → 콤보 세트 id (중복 제거, 고른 순서 유지) */
  function pickedSetIds(blocks) {
    const out = [];
    SURVEY.forEach(part => {
      if (blocks && blocks.indexOf(part.block) === -1) return;
      part.items.forEach(it => {
        if (!isPicked(part, it)) return;
        const sid = SURVEY_SET[it.id];
        if (sid && out.indexOf(sid) === -1) out.push(sid);
      });
    });
    return out;
  }

  /* 서베이에서 고른 항목의 주제 태그 (롤플레이·어드밴스 세트 연결용) */
  function pickedSurveyTopics() {
    const out = [];
    SURVEY.forEach(part => part.items.forEach(it => {
      if (!isPicked(part, it)) return;
      (it.topics || []).forEach(t => { if (out.indexOf(t) === -1) out.push(t); });
    }));
    return out;
  }

  /* 주제가 겹치는 세트를 우선하고, 없으면 같은 목록에서 아무거나 */
  function pickSetByTopic(list, topics, used) {
    const pool = list.filter(s => used.indexOf(s.id) === -1);
    const use = pool.length ? pool : list;
    const hit = use.filter(s => topicsOfSet(s).some(t => topics.indexOf(t) !== -1));
    const chosen = rnd(hit.length ? hit : use);
    used.push(chosen.id);
    return chosen;
  }

  /* 돌발은 이미 다룬 주제를 피한다 (콤보 1·2와 같은 주제가 또 나오지 않게) */
  function pickDropSet(topics, used) {
    const pool = COMBO_SETS.drop.filter(s => used.indexOf(s.id) === -1);
    const fresh = pool.filter(s => !topicsOfSet(s).some(t => topics.indexOf(t) !== -1));
    const chosen = rnd(fresh.length ? fresh : (pool.length ? pool : COMBO_SETS.drop));
    used.push(chosen.id);
    return chosen;
  }

  /* 실제 시험 구조
     1 자기소개 → 2~4 콤보1(서베이 A) → 5~7 콤보2(서베이 B) → 8~10 콤보3(돌발)
     → 11~13 콤보4(롤플레이) → 14~15 콤보5(어드밴스)
     난이도 1~2(12문항)는 콤보 1~4만, 롤플레이도 2문항(질문·문제)까지. */
  function buildExam() {
    const rows = [];   /* { q, no, label, pos, size } */
    const need = S.difficulty <= 2 ? 12 : 15;
    const full = need >= 15;
    const usedSets = [];
    const pushCombo = (no, label, items) => {
      const qs = items.filter(Boolean);
      qs.forEach((q, i) => rows.push({ q, no, label, pos: i + 1, size: qs.length }));
    };

    /* 1번: 실제 시험과 같은 고정 자기소개(워밍업) */
    pushCombo(0, '자기소개 · 워밍업', [INTRO_WARMUP]);

    const primary = pickedSetIds(['leisure', 'hobby', 'exercise', 'vacation']);
    const secondary = pickedSetIds(['field', 'student', 'housing']);

    /* 콤보 1: 여가·취미·운동·휴가에서 한 세트 */
    const sidA = primary.length ? rnd(primary) : (secondary.length ? rnd(secondary) : 'sv_home');
    usedSets.push(sidA);
    let setA = comboSetById(sidA);
    if (!setQuestions(setA).length) setA = COMBO_SETS.survey[0];
    pushCombo(1, setA.label, setQuestions(setA));

    /* 콤보 2: 직업·학생·거주 형태에서 한 세트 (없으면 다른 서베이 주제) */
    const candB = secondary.concat(primary).filter(id => id !== setA.id);
    const sidB = candB.length ? rnd(candB)
      : rnd(COMBO_SETS.survey.filter(s => s.id !== setA.id).map(s => s.id));
    usedSets.push(sidB);
    let setB = comboSetById(sidB);
    if (!setQuestions(setB).length) setB = COMBO_SETS.survey.filter(s => s.id !== setA.id)[0];
    pushCombo(2, setB.label, setQuestions(setB));

    /* 콤보 3: 돌발 — 현황 → 변화 → 경험 */
    const examTopics = pickedSurveyTopics();
    const setD = pickDropSet(examTopics, usedSets);
    pushCombo(3, '돌발 · ' + setD.label, setQuestions(setD));

    /* 콤보 4: 롤플레이 — 서베이·돌발 주제와 이어지는 상황을 우선 */
    const rpTopics = examTopics.concat(topicsOfSet(setD));
    const setR = pickSetByTopic(COMBO_SETS.roleplay, rpTopics, usedSets);
    pushCombo(4, '롤플레이 · ' + setR.label, setQuestions(setR, full ? 3 : 2));

    /* 콤보 5: 어드밴스 — 비교·분석 → 사회 이슈 (15문항일 때) */
    if (full) {
      const advTopics = examTopics.concat(topicsOfSet(setD), topicsOfSet(setR));
      const setE = pickSetByTopic(COMBO_SETS.advanced, advTopics, usedSets);
      pushCombo(5, setE.label + ' · 심화', setQuestions(setE));
    }

    const out = rows.slice(0, need);
    S.comboMeta = out.map(x => ({ no: x.no, label: x.label, pos: x.pos, size: x.size }));
    return out.map(x => x.q);
  }
'''

src = io.open(PATH, encoding='utf-8').read()
lines = src.split('\n')
start = None
end = None
for i, l in enumerate(lines):
    if start is None and l.strip().startswith('/* 주제 → 콤보 세트 출제'):
        start = i
    if start is not None and l.strip() == 'function buildDrill() {':
        end = i - 1  # buildDrill 앞 빈 줄까지 남긴다
        break
assert start is not None and end is not None, (start, end)
new_lines = lines[:start] + NEW.split('\n') + lines[end:]
io.open(PATH, 'w', encoding='utf-8').write('\n'.join(new_lines))
print('교체 완료: %d~%d행 → 새 엔진 %d행' % (start + 1, end, len(NEW.split('\n'))))
