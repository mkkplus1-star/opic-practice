"""1번 자기소개 고정·채점 제외(워밍업) 검증.

로컬 저장소를 그대로 http로 띄우고 Playwright(데스크톱 1440 / 모바일 390)로
실전 모의고사를 끝까지 진행해 다음을 확인한다.

1) 1번이 항상 고정 자기소개 문항인지 (여러 번 출제해도 동일)
2) 1번에 배지·안내가 뜨는지, 결과 화면에서 1번이 채점 미반영으로 표시되는지
3) 1번을 공란/단문으로 넘겨도 2~15번만으로 총점·등급이 계산되는지
   (같은 상태에서 1번 답변만 바꿔도 총점이 변하지 않는지까지 확인)
4) 콘솔 에러 0건, 기존 기능(7등급·6파트 서베이·롤플레이·GA4·쿠팡 링크) 유지

사용: python3 tools/verify_warmup.py [base_url]
  - 인자 없으면 로컬(http://127.0.0.1:8765/)을 띄워 검증
  - URL을 주면 그 주소(예: 라이브 GitHub Pages)를 검증
"""
import functools
import http.server
import json
import os
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(os.path.join(ROOT, "..", "downloads", "opic-warmup-verification"))
os.makedirs(OUT, exist_ok=True)

INTRO_Q = "Let's start the interview now. Tell me something about yourself."

STRONG = ("I live in an apartment in a quiet residential area, about twenty minutes from the city center. "
          "It is a three-bedroom unit on the eighth floor, and the living room faces south, so it gets a lot of sunlight. "
          "There is a park and a supermarket right across the street, which is very convenient. "
          "Actually, I moved here about three years ago because my old place was too noisy. "
          "For example, on weekends I usually walk to the park in the morning and cook something simple at home in the afternoon. "
          "What I like most about my neighborhood is that everything I need is within walking distance.")
ROLEPLAY = ("Hi, I am calling because I would like to ask a few questions first. "
            "How much is it, and is there an extra fee? What time does it open, and do I need a reservation? "
            "Could I change the date later? If that is not possible, what other options do I have?")
IL_ANSWER = "I like this place. It is near my house. I go there with my friends because it is fun."
SHORT_INTRO = "I am an engineer and I like hiking."
LONG_INTRO = ("Hello, my name is Jeongjae Lee and I am a process engineer at a display company in Korea. "
              "I have been working in chemical and polymer process engineering for more than ten years, "
              "and these days I mainly handle specialty gases and chemical issues. "
              "I live in Hwaseong with my wife and my daughter, and my commute takes about forty minutes by bus. "
              "On weekdays I usually study English for an hour after dinner, and on weekends I go hiking with my family. "
              "For example, last Saturday we walked for two hours near a small mountain close to our apartment. "
              "That is pretty much about me, so let us get started.")

expected_js = """() => {
  const S = window.__OPIC.state;
  const rows = S.questions.map((q, i) => ({q: q, a: S.answers[i] || {text: '', dur: 0}}));
  const graded = rows.filter(r => !r.q.warmup);
  const an = graded.map(r => window.__OPIC.analyze(r.q, r.a)).filter(x => !x.empty);
  if (!an.length) return {n: 0, auto: {fn:0,ctx:0,acc:0,fl:0}, total: 0, gradedTotal: graded.length};
  const avg = k => Math.round(an.reduce((s, x) => s + x[k], 0) / an.length);
  const auto = {fn: avg('fn'), ctx: avg('ctx'), acc: avg('acc'), fl: avg('fl')};
  const total = Math.round(auto.fn * 0.30 + auto.ctx * 0.25 + auto.acc * 0.20 + auto.fl * 0.25);
  return {n: an.length, auto: auto, total: total, gradedTotal: graded.length,
          warmupRows: rows.length - graded.length};
}"""

R = {"base": None, "checks": {}, "console_errors": [], "pass": True}


def check(name, cond, detail=None):
    R["checks"][name] = {"ok": bool(cond), "detail": detail}
    if not cond:
        R["pass"] = False


def run_exam(pg, first_text, rest_text=STRONG):
    """모의고사를 끝까지 진행. first_text는 1번(워밍업) 답변."""
    pg.click("#startBtn")
    pg.wait_for_selector("#view-exam:not([hidden])")
    pg.wait_for_timeout(350)
    total = int(pg.inner_text("#qTotal"))
    for i in range(total):
        cat = pg.evaluate("window.__OPIC.state.questions[window.__OPIC.state.idx].cat")
        txt = first_text if i == 0 else (ROLEPLAY if cat == "roleplay" else rest_text)
        pg.fill("#answerBox", txt or "")
        pg.wait_for_timeout(30)
        if i < total - 1:
            pg.click("#nextBtn")
            pg.wait_for_timeout(80)
        else:
            pg.click("#finishBtn")
    pg.wait_for_selector("#view-result:not([hidden])")
    pg.wait_for_timeout(400)
    return total


def main():
    base = sys.argv[1] if len(sys.argv) > 1 else None
    httpd = None
    if base is None:
        class Quiet(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a):
                pass
        httpd = http.server.ThreadingHTTPServer(
            ("127.0.0.1", 8765), functools.partial(Quiet, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        base = "http://127.0.0.1:8765/"
    R["base"] = base

    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])

        # ================= desktop 1440 =================
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR",
                            permissions=["microphone"])
        pg = ctx.new_page()
        pg.on("console", lambda m: R["console_errors"].append(f"desktop console.{m.type}: {m.text}")
              if m.type == "error" else None)
        pg.on("pageerror", lambda e: R["console_errors"].append(f"desktop pageerror: {e}"))
        pg.goto(base, wait_until="networkidle")
        pg.wait_for_timeout(400)

        check("qdb_total", True, pg.evaluate("QDB.length"))
        check("warmup_count_in_qdb", pg.evaluate("QDB.filter(q => q.warmup).length"), 1)
        check("grades", pg.evaluate("GRADES.map(g => g.id)") ==
              ["NH", "IL", "IM1", "IM2", "IM3", "IH", "AL"], pg.evaluate("GRADES.map(g => g.id)"))
        check("survey_parts", pg.locator("#surveyChips .sv-part").count(), 6)
        check("ga4", pg.evaluate("!!document.querySelector('script[src*=\"gtag/js?id=G-NTSP6HP2P4\"]')"))

        # ---- 1) 여러 번 출제해도 1번은 고정 자기소개 ----
        firsts = pg.evaluate("Array.from({length: 8}, () => window.__OPIC.buildExam()[0].q)")
        check("intro_fixed_8x", all(q == INTRO_Q for q in firsts), firsts[0])
        check("intro_badge_absent_on_home", pg.is_hidden("#warmupNote"))

        # ---- 2) 시나리오 A: 1번을 공란으로 넘기고 2~15번만 답변 ----
        pg.click("#gradeChips [data-grade='IM3']")
        pg.click("#startBtn")
        pg.wait_for_selector("#view-exam:not([hidden])")
        pg.wait_for_timeout(400)

        check("exam_total", int(pg.inner_text("#qTotal")), 15)
        check("q1_text", pg.inner_text("#qText").strip() == INTRO_Q, pg.inner_text("#qText"))
        check("q1_cat", pg.inner_text("#qCat"), "자기소개")
        check("q1_fn_tag", pg.inner_text("#qFn"), "자기소개 · 워밍업")
        check("q1_level_tag", pg.inner_text("#qLevel"), "채점 미반영")
        check("q1_warmup_note_visible", pg.is_visible("#warmupNote"), pg.inner_text("#warmupNote")[:40])
        check("q1_speakhint", pg.inner_text("#speakHint"), pg.inner_text("#speakHint"))
        check("q1_tip", pg.inner_text("#qTip"), pg.inner_text("#qTip")[:30])
        pg.screenshot(path=f"{OUT}/01-exam-q1-1440.png")

        # 2번 문항으로 넘어가면 배지가 사라져야 한다
        pg.fill("#answerBox", "")            # 1번 공란
        pg.click("#nextBtn")
        pg.wait_for_timeout(250)
        check("q2_no_warmup_note", pg.is_hidden("#warmupNote"))
        check("q2_level_tag", pg.inner_text("#qLevel"), "목표 IM3")
        pg.screenshot(path=f"{OUT}/02-exam-q2-1440.png")

        # 남은 2~15번 답변
        total = int(pg.inner_text("#qTotal"))
        for i in range(1, total):
            cat = pg.evaluate("window.__OPIC.state.questions[window.__OPIC.state.idx].cat")
            pg.fill("#answerBox", ROLEPLAY if cat == "roleplay" else STRONG)
            pg.wait_for_timeout(30)
            if i < total - 1:
                pg.click("#nextBtn")
                pg.wait_for_timeout(70)
            else:
                pg.click("#finishBtn")
        pg.wait_for_selector("#view-result:not([hidden])")
        pg.wait_for_timeout(400)
        pg.screenshot(path=f"{OUT}/03-result-1440.png", full_page=True)

        eyebrow = pg.inner_text("#resultEyebrow")
        check("result_eyebrow_excludes_q1", "워밍업 제외" in eyebrow and "14/14" in eyebrow, eyebrow)
        check("result_basis", pg.inner_text("#scoreBasis"), pg.inner_text("#scoreBasis"))
        check("result_band_sub", "1번 워밍업 제외" in pg.inner_text("#bandSub"), pg.inner_text("#bandSub"))
        check("qlist_items", pg.locator("#qlist .qi").count(), 15)
        q1_row = pg.locator("#qlist .qi").first
        check("q1_row_badge", "워밍업" in q1_row.locator(".qv").inner_text(), q1_row.locator(".qv").inner_text())
        check("q1_row_is_warm", "is-warm" in (q1_row.get_attribute("class") or ""))
        q1_row.locator("summary").click()
        pg.wait_for_timeout(200)
        check("q1_row_empty_note", "채점 미반영" in q1_row.inner_text(), q1_row.inner_text()[:60])
        gaps = pg.inner_text("#gapList")
        check("no_unanswered_warning", "답변하지 않은 문항" not in gaps, gaps[:80])
        q1_row.screenshot(path=f"{OUT}/04-q1-detail-1440.png")

        got = pg.evaluate("window.__OPIC.computeResult()")
        exp = pg.evaluate(expected_js)
        check("avg_equals_graded_only",
              {k: got["auto"][k] for k in ("fn", "ctx", "acc", "fl")} == exp["auto"]
              and got["autoTotal"] == exp["total"],
              {"got": got["auto"], "gotTotal": got["autoTotal"], "expected": exp["auto"], "expTotal": exp["total"]})
        check("graded_total", got["gradedTotal"], 14)
        check("warmup_rows", got["warmupRows"], 1)
        check("answered_count", got["answered"], 14)

        # ---- 3) 같은 상태에서 1번 답변만 바꿔도 총점 불변 ----
        mut = pg.evaluate(
            """(text) => {
              const S = window.__OPIC.state;
              const before = window.__OPIC.computeResult();
              const save = S.answers[0];
              S.answers[0] = {text: text, dur: 60};
              const after = window.__OPIC.computeResult();
              S.answers[0] = save;
              return {beforeTotal: before.autoTotal, afterTotal: after.autoTotal,
                      beforeBand: before.band, afterBand: after.band,
                      beforeFinal: before.finalTotal, afterFinal: after.finalTotal};
            }""", LONG_INTRO)
        check("long_intro_does_not_change_total",
              mut["beforeTotal"] == mut["afterTotal"] and mut["beforeFinal"] == mut["afterFinal"]
              and mut["beforeBand"] == mut["afterBand"], mut)

        mut2 = pg.evaluate(
            """() => {
              const S = window.__OPIC.state;
              const save = S.answers[0];
              S.answers[0] = {text: 'I am an engineer.', dur: 3};
              const r = window.__OPIC.computeResult();
              S.answers[0] = save;
              return {total: r.autoTotal, band: r.band, final: r.finalTotal};
            }""")
        check("short_intro_does_not_change_total", mut2["total"] == mut["beforeTotal"], mut2)

        check("aff_links", pg.evaluate(
            "[...document.querySelectorAll('#affBar a')].map(a => a.href).filter(h => h.includes('link.coupang.com')).length"), 2)
        check("desktop_overflow_px", pg.evaluate(
            "document.documentElement.scrollWidth - document.documentElement.clientWidth") == 0)
        ctx.close()

        # ---- 4) 시나리오 B: 1번을 단문으로 답하고 나머지 IL 수준 ----
        ctx_b = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", permissions=["microphone"])
        pb = ctx_b.new_page()
        pb.on("console", lambda m: R["console_errors"].append(f"desktopB console.{m.type}: {m.text}")
              if m.type == "error" else None)
        pb.on("pageerror", lambda e: R["console_errors"].append(f"desktopB pageerror: {e}"))
        pb.goto(base, wait_until="networkidle")
        pb.wait_for_timeout(300)
        pb.click("#gradeChips [data-grade='IL']")
        pb.click("#startBtn")
        pb.wait_for_selector("#view-exam:not([hidden])")
        pb.wait_for_timeout(350)
        t2 = int(pb.inner_text("#qTotal"))
        for i in range(t2):
            pb.fill("#answerBox", SHORT_INTRO if i == 0 else IL_ANSWER)
            pb.wait_for_timeout(25)
            if i < t2 - 1:
                pb.click("#nextBtn")
                pb.wait_for_timeout(60)
            else:
                pb.click("#finishBtn")
        pb.wait_for_selector("#view-result:not([hidden])")
        pb.wait_for_timeout(350)
        pb.locator("#qlist .qi").first.locator("summary").click()
        pb.wait_for_timeout(200)
        q1b = pb.locator("#qlist .qi").first.inner_text()
        check("q1_answered_ref_note",
              "참고 점수" in q1b and "워밍업" in q1b and "발화량" in q1b, q1b[:90])
        pb.locator("#qlist .qi").first.screenshot(path=f"{OUT}/05b-q1-answered-detail-1440.png")
        got2 = pb.evaluate("window.__OPIC.computeResult()")
        exp2 = pb.evaluate(expected_js)
        check("short_intro_run_total", got2["autoTotal"] == exp2["total"],
              {"got": got2["autoTotal"], "expected": exp2["total"], "band": got2["band"]})
        check("short_intro_run_graded", got2["gradedTotal"], 14)
        check("il_band_reasonable", "NH" in got2["band"] or "IL" in got2["band"], got2["band"])
        pb.screenshot(path=f"{OUT}/05-result-il-1440.png", full_page=True)
        ctx_b.close()

        # ================= mobile 390 =================
        ctx2 = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                             locale="ko-KR", permissions=["microphone"],
                             user_agent="Mozilla/5.0 (Linux; Android 13; SM-S911N) AppleWebKit/537.36 "
                                        "(KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")
        pg2 = ctx2.new_page()
        pg2.on("console", lambda m: R["console_errors"].append(f"mobile console.{m.type}: {m.text}")
               if m.type == "error" else None)
        pg2.on("pageerror", lambda e: R["console_errors"].append(f"mobile pageerror: {e}"))
        pg2.goto(base, wait_until="networkidle")
        pg2.wait_for_timeout(300)
        pg2.click("#startBtn")
        pg2.wait_for_selector("#view-exam:not([hidden])")
        pg2.wait_for_timeout(350)
        check("mobile_q1_text", pg2.inner_text("#qText").strip() == INTRO_Q)
        check("mobile_warmup_note_visible", pg2.is_visible("#warmupNote"))
        check("mobile_overflow_px", pg2.evaluate(
            "document.documentElement.scrollWidth - document.documentElement.clientWidth") == 0)
        pg2.screenshot(path=f"{OUT}/06-exam-q1-390.png")

        tm = int(pg2.inner_text("#qTotal"))
        for i in range(tm):
            pg2.fill("#answerBox", SHORT_INTRO if i == 0 else IL_ANSWER)
            pg2.wait_for_timeout(20)
            if i < tm - 1:
                pg2.click("#nextBtn")
                pg2.wait_for_timeout(50)
            else:
                pg2.click("#finishBtn")
        pg2.wait_for_selector("#view-result:not([hidden])")
        pg2.wait_for_timeout(350)
        check("mobile_result_eyebrow", "워밍업 제외" in pg2.inner_text("#resultEyebrow"),
              pg2.inner_text("#resultEyebrow"))
        check("mobile_result_overflow", pg2.evaluate(
            "document.documentElement.scrollWidth - document.documentElement.clientWidth") == 0)
        pg2.screenshot(path=f"{OUT}/07-result-390.png", full_page=True)
        ctx2.close()
        b.close()

    if httpd:
        httpd.shutdown()

    R["console_error_count"] = len(R["console_errors"])
    check("console_errors_zero", len(R["console_errors"]) == 0, R["console_errors"][:5])

    with open(f"{OUT}/verification.json", "w", encoding="utf-8") as f:
        json.dump(R, f, ensure_ascii=False, indent=2)

    failed = [k for k, v in R["checks"].items() if isinstance(v, dict) and not v["ok"]]
    print(json.dumps({"base": base, "pass": R["pass"], "failed": failed,
                      "console_error_count": R["console_error_count"],
                      "checks": {k: v["detail"] for k, v in R["checks"].items()}},
                     ensure_ascii=False, indent=2))
    sys.exit(0 if R["pass"] else 1)


if __name__ == "__main__":
    main()
