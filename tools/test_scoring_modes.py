"""모드별 채점 분모 검증 — 실전(미응답 0점·전 문항 평균) / 연습(답변 문항만 평균).

로컬 정적 서버에서 실행:
    python -m http.server 8123 &     (저장소 루트에서)
    python tools/test_scoring_modes.py
"""
import os
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:8123/")

STRONG = ("I live in an apartment in a quiet residential area, about twenty minutes from the city center. "
          "It is a three-bedroom unit on the eighth floor, and the living room faces south, so it gets a lot of sunlight. "
          "There is a park and a supermarket right across the street, which is very convenient. "
          "Actually, I moved here about three years ago because my old place was too noisy. "
          "For example, on weekends I usually walk to the park in the morning and cook something simple at home in the afternoon. "
          "What I like most about my neighborhood is that everything I need is within walking distance. "
          "Overall, it is not a fancy place, but it is comfortable and practical for my daily life, and I honestly prefer it to my previous home.")

errors = []


def check(label, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + label + ("" if not detail else " :: " + detail))
    return ok


def graded_avg(pg):
    """state에서 채점 대상(1번 제외) 문항의 영역별 합/분모를 직접 계산해 화면값과 비교."""
    return pg.evaluate("""() => {
      const S = window.__OPIC.state, R = S.result;
      const graded = R.rows.filter(r => !(r.q && r.q.warmup));
      const answered = graded.filter(r => !r.an.empty);
      const sum = k => graded.reduce((s,r) => s + r.an[k], 0);
      const sumA = k => answered.reduce((s,r) => s + r.an[k], 0);
      return {
        mode: S.mode,
        gradedTotal: graded.length,
        answered: answered.length,
        rule: R.rule,
        screen: {fn: R.auto.fn, ctx: R.auto.ctx, acc: R.auto.acc, fl: R.auto.fl, autoTotal: R.autoTotal, finalTotal: R.finalTotal},
        examExpect: answered.length ? {fn: Math.round(sumA('fn')/answered.length), ctx: Math.round(sumA('ctx')/answered.length),
                     acc: Math.round(sumA('acc')/answered.length), fl: Math.round(sumA('fl')/answered.length)} : null,
        drillExpect: answered.length ? {fn: Math.round(sumA('fn')/answered.length), ctx: Math.round(sumA('ctx')/answered.length),
                     acc: Math.round(sumA('acc')/answered.length), fl: Math.round(sumA('fl')/answered.length)} : null,
        firstAnsweredTotal: answered.length ? answered[0].an.total : null,
        eyebrow: document.querySelector('#resultEyebrow').textContent.trim(),
        basis: document.querySelector('#scoreBasis').textContent.trim(),
        band: document.querySelector('#bandText').textContent.trim(),
        bandSub: document.querySelector('#bandSub').textContent.trim()
      };
    }""")


def run():
    ok_all = True
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        pg = ctx.new_page()
        pg.on("console", lambda m: errors.append(f"[console.{m.type}] {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append(f"[pageerror] {e}"))
        pg.goto(BASE, wait_until="networkidle")

        # ---------- 1) 실전 모의고사: 1문항만 답하고 결과 ----------
        pg.click(".mode-card[data-mode='exam']")
        pg.click("#startBtn")
        pg.wait_for_selector("#view-exam:not([hidden])")
        total = int(pg.inner_text("#qTotal"))
        pg.fill("#answerBox", STRONG)   # 1번 자기소개(워밍업)
        pg.click("#nextBtn")            # 2번으로
        pg.wait_for_timeout(150)
        pg.fill("#answerBox", STRONG)   # 2번만 답변하고 나머지는 스킵
        pg.click("#finishBtn")
        pg.wait_for_selector("#view-result:not([hidden])", timeout=8000)
        pg.wait_for_timeout(300)
        r = graded_avg(pg)
        print("\n[실전]", r["gradedTotal"], "문항 중", r["answered"], "문항 답변")
        print("  eyebrow:", r["eyebrow"])
        print("  basis  :", r["basis"])
        print("  band   :", r["band"], "|", r["bandSub"])
        print("  화면 영역:", r["screen"], "\n  기대(답변 문항만):", r["examExpect"], "| rule:", r.get("rule"))
        ok_all &= check("exam: 15문항 출제", total == 15, str(total))
        ok_all &= check("exam: 채점 대상 14문항(1번 제외)", r["gradedTotal"] == 14, str(r["gradedTotal"]))
        ok_all &= check("exam: 답변 1문항만 집계", r["answered"] == 1, str(r["answered"]))
        ok_all &= check("exam: 영역 점수 = 답변 문항 평균(총체 평가)", all(r["screen"][k] == r["examExpect"][k] for k in ("fn", "ctx", "acc", "fl")),
                        f"{r['screen']} vs {r['examExpect']}")
        ok_all &= check("exam: 1문항만 답하면 스킵 13문항 → 낮은 점수(NH~IL)", r["band"] in ("NH", "NH~IL", "IL"),
                        f"autoTotal={r['screen']['autoTotal']} band={r['band']} rule={r.get('rule')}")
        ok_all &= check("exam: 안내 문구(총체 평가·스킵)", "총체적으로" in r["basis"] and "스킵" in r["eyebrow"],
                        r["basis"] + ' | ' + r["eyebrow"])

        # ---------- 2) 집중 연습: 1문항만 답하고 결과 ----------
        pg.click("#homeBtn")
        pg.wait_for_timeout(250)
        pg.click(".mode-card[data-mode='drill']")
        pg.wait_for_timeout(150)
        # 첫 번째 콤보만 남기고 나머지 해제
        ids = pg.eval_on_selector_all("#comboChips .chip", "els => els.map(e => e.dataset.combo)")
        first = ids[0]
        for cid in ids[1:]:
            if pg.locator(f"#comboChips .chip[data-combo='{cid}'].is-on").count():
                pg.click(f"#comboChips .chip[data-combo='{cid}']")
        if not pg.locator(f"#comboChips .chip[data-combo='{first}'].is-on").count():
            pg.click(f"#comboChips .chip[data-combo='{first}']")
        pg.click("#startBtn")
        pg.wait_for_selector("#view-exam:not([hidden])")
        dtot = int(pg.inner_text("#qTotal"))
        pg.fill("#answerBox", STRONG)
        pg.click("#finishBtn")          # 연습: 첫 문항에서 바로 결과 보기
        pg.wait_for_selector("#view-result:not([hidden])", timeout=8000)
        pg.wait_for_timeout(300)
        d = graded_avg(pg)
        print("\n[집중 연습]", d["gradedTotal"], "문항 중", d["answered"], "문항 답변")
        print("  eyebrow:", d["eyebrow"])
        print("  basis  :", d["basis"])
        print("  band   :", d["band"], "|", d["bandSub"])
        print("  화면 영역:", d["screen"], "\n  기대(답변 문항만):", d["drillExpect"], "| 1문항 총점:", d["firstAnsweredTotal"])
        ok_all &= check("drill: 답변 1문항만 집계", d["answered"] == 1, str(d["answered"]))
        ok_all &= check("drill: 영역 점수 = 답변 문항 평균", all(d["screen"][k] == d["drillExpect"][k] for k in ("fn", "ctx", "acc", "fl")),
                        f"{d['screen']} vs {d['drillExpect']}")
        ok_all &= check("drill: 안내 문구", d["basis"] == "채점 기준: 집중 연습 — 답변한 1문항 기준 평균(미응답 문항 제외)", d["basis"])
        ok_all &= check("drill: 눈금 문구(답변한 1문항 기준)", "답변한 1문항 기준" in d["eyebrow"], d["eyebrow"])

        ok_all &= check("콘솔/페이지 오류 없음", not errors, " | ".join(errors[:5]))
        ctx.close()
        b.close()
    print("\nRESULT:", "ALL PASS" if ok_all else "FAILURES")
    return 0 if ok_all else 1


if __name__ == "__main__":
    raise SystemExit(run())
