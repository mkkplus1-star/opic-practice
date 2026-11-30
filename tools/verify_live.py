"""배포 후 최종 검증: 라이브 HTTP/콘솔/6파트 서베이/IL·NH 진단/스크린샷을 한 번에 확인한다."""
import json, os, urllib.request
from playwright.sync_api import sync_playwright

BASE = "https://mkkplus1-star.github.io/opic-practice/"
OUT = "../../downloads/opic-practice-verification"
os.makedirs(OUT, exist_ok=True)

STRONG = ("I live in an apartment in a quiet residential area, about twenty minutes from the city center. "
          "It is a three-bedroom unit on the eighth floor, and the living room faces south, so it gets a lot of sunlight. "
          "There is a park and a supermarket right across the street, which is very convenient. "
          "Actually, I moved here about three years ago because my old place was too noisy. "
          "For example, on weekends I usually walk to the park in the morning and cook something simple at home in the afternoon. "
          "What I like most about my neighborhood is that everything I need is within walking distance.")
MID = ("I usually go there on weekends with my friends. It is close to my house, so it is easy to go. "
       "I like it because it is quiet and comfortable. For example, last month I went there with two friends, "
       "and we stayed for about two hours.")
IL_ANSWER = ("I like this place. It is near my house. I go there with my friends because it is fun.")
ROLEPLAY = ("Hi, I am calling because I would like to ask a few questions first. "
            "How much is it, and is there an extra fee? What time does it open, and do I need a reservation? "
            "Could I change the date later? If that is not possible, what other options do I have?")

summary = {"http": {}, "console_errors": [], "checks": {}}

for path in ["", "index.html", "css/style.css", "js/data.js", "js/questions-1.js", "js/questions-2.js",
             "js/questions-3.js", "js/questions-4.js", "js/questions-5.js", "js/app.js", "og-image.png", "robots.txt", "sitemap.xml"]:
    with urllib.request.urlopen(BASE + path, timeout=30) as r:
        summary["http"][path or "/"] = {"status": r.status, "bytes": len(r.read())}

errors = []
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])

    # ---------- desktop 1440 ----------
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", permissions=["microphone"])
    pg = ctx.new_page()
    pg.on("console", lambda m: errors.append(f"desktop console.{m.type}: {m.text}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append(f"desktop pageerror: {e}"))
    pg.goto(BASE, wait_until="networkidle")
    pg.wait_for_timeout(500)

    summary["checks"]["title"] = pg.title()
    summary["checks"]["qdb_total"] = pg.evaluate("QDB.length")
    summary["checks"]["grades"] = pg.evaluate("GRADES.map(g=>g.id)")
    summary["checks"]["grade_cards"] = pg.locator("#gradeGrid .grade-card").count()
    summary["checks"]["survey_parts"] = pg.locator("#surveyChips .sv-part").count()
    summary["checks"]["survey_items"] = pg.locator("#surveyChips .sv-item").count()
    summary["checks"]["survey_total_text"] = pg.inner_text("#surveyTotal").split("\n")[0]
    pg.screenshot(path=f"{OUT}/01-home-1440.png", full_page=False)
    pg.evaluate("document.querySelector('#surveyBlock').scrollIntoView()")
    pg.wait_for_timeout(250)
    pg.screenshot(path=f"{OUT}/02-survey-1440.png")

    # IL 목표 선택 + 서베이 카운터 동작
    pg.click("#gradeChips [data-grade='IL']")
    summary["checks"]["il_brief"] = pg.inner_text("#gradeBrief").split("\n")[0]
    pg.click("#surveyChips .sv-item[data-part='p3'][data-item='movie']")
    summary["checks"]["after_deselect"] = pg.inner_text("#surveyTotal").split("\n")[0]
    summary["checks"]["start_blocked"] = "is-blocked" in (pg.get_attribute("#startBtn", "class") or "")
    pg.click("#startBtn"); pg.wait_for_timeout(200)
    summary["checks"]["blocked_stays_home"] = pg.is_visible("#view-home")
    pg.click("#surveyChips .sv-item[data-part='p3'][data-item='movie']")
    summary["checks"]["restored"] = pg.inner_text("#surveyTotal").split("\n")[0]

    # NH 목표도 선택 가능한지 확인 후 IM3로 응시
    pg.click("#gradeChips [data-grade='NH']")
    summary["checks"]["nh_brief"] = pg.inner_text("#gradeBrief").split("\n")[0]
    pg.click("#gradeChips [data-grade='IM3']")

    pg.click("#startBtn")
    pg.wait_for_selector("#view-exam:not([hidden])")
    pg.wait_for_timeout(400)
    summary["checks"]["exam_total"] = int(pg.inner_text("#qTotal"))
    summary["checks"]["timer_start"] = pg.inner_text("#timerText")
    summary["checks"]["exam_structure"] = pg.evaluate(
        "window.__OPIC.state.questions.map(q=>q.cat+':'+q.fn)")
    summary["checks"]["roleplay_count"] = pg.evaluate(
        "window.__OPIC.state.questions.filter(q=>q.cat==='roleplay').length")
    summary["checks"]["survey_topic_match"] = pg.evaluate("""() => {
      const S = window.__OPIC.state;
      const picks = [...S.survey.leisure, ...S.survey.hobby, ...S.survey.exercise, ...S.survey.vacation];
      const relevant = S.questions.slice(1, 7).filter(q => picks.indexOf(q.topic) !== -1 || picks.indexOf(q.cat) !== -1);
      return {picks, matched: relevant.length};
    }""")
    pg.screenshot(path=f"{OUT}/03-exam-1440.png")

    total = int(pg.inner_text("#qTotal"))
    for i in range(total):
        cat = pg.evaluate("window.__OPIC.state.questions[window.__OPIC.state.idx].cat")
        txt = ROLEPLAY if cat == "roleplay" else STRONG
        pg.fill("#answerBox", txt)
        pg.wait_for_timeout(40)
        if i < total - 1:
            pg.click("#nextBtn"); pg.wait_for_timeout(90)
        else:
            pg.click("#finishBtn")
    pg.wait_for_selector("#view-result:not([hidden])")
    pg.wait_for_timeout(500)
    summary["checks"]["band"] = pg.inner_text("#bandText")
    summary["checks"]["band_sub"] = pg.inner_text("#bandSub")
    summary["checks"]["domain_rows"] = pg.locator("#domainList .domain").count()
    summary["checks"]["qlist_items"] = pg.locator("#qlist .qi").count()
    summary["checks"]["il_expression_in_result"] = "IL 수준" in pg.inner_html("#qlist")
    summary["checks"]["aff_links"] = pg.evaluate("[...document.querySelectorAll('#affBar a')].map(a=>a.href)")
    pg.evaluate("document.querySelector('.topbar').style.position='static'")
    pg.screenshot(path=f"{OUT}/04-result-1440.png", full_page=True)
    summary["checks"]["desktop_overflow_px"] = pg.evaluate(
        "document.documentElement.scrollWidth - document.documentElement.clientWidth")
    ctx.close()

    # ---------- mobile 390 ----------
    ctx2 = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, locale="ko-KR",
                         permissions=["microphone"],
                         user_agent="Mozilla/5.0 (Linux; Android 13; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")
    pg2 = ctx2.new_page()
    pg2.on("console", lambda m: errors.append(f"mobile console.{m.type}: {m.text}") if m.type == "error" else None)
    pg2.on("pageerror", lambda e: errors.append(f"mobile pageerror: {e}"))
    pg2.goto(BASE, wait_until="networkidle")
    pg2.wait_for_timeout(400)
    pg2.screenshot(path=f"{OUT}/05-home-390.png")
    summary["checks"]["mobile_home_overflow"] = pg2.evaluate(
        "document.documentElement.scrollWidth - document.documentElement.clientWidth")
    pg2.evaluate("document.querySelector('#surveyBlock').scrollIntoView()")
    pg2.wait_for_timeout(250)
    pg2.screenshot(path=f"{OUT}/06-survey-390.png")

    pg2.click("#gradeChips [data-grade='IL']")
    pg2.click("#startBtn")
    pg2.wait_for_selector("#view-exam:not([hidden])")
    pg2.wait_for_timeout(400)
    summary["checks"]["mobile_exam_total"] = int(pg2.inner_text("#qTotal"))
    summary["checks"]["mobile_exam_overflow"] = pg2.evaluate(
        "document.documentElement.scrollWidth - document.documentElement.clientWidth")
    pg2.screenshot(path=f"{OUT}/07-exam-390.png")

    total2 = int(pg2.inner_text("#qTotal"))
    for i in range(total2):
        pg2.fill("#answerBox", IL_ANSWER)
        pg2.wait_for_timeout(30)
        if i < total2 - 1:
            pg2.click("#nextBtn"); pg2.wait_for_timeout(60)
        else:
            pg2.click("#finishBtn")
    pg2.wait_for_selector("#view-result:not([hidden])")
    pg2.wait_for_timeout(400)
    summary["checks"]["mobile_band"] = pg2.inner_text("#bandText")
    summary["checks"]["mobile_overflow_px"] = pg2.evaluate(
        "document.documentElement.scrollWidth - document.documentElement.clientWidth")
    pg2.screenshot(path=f"{OUT}/08-result-top-390.png")
    pg2.click("#qlist .qi summary"); pg2.wait_for_timeout(250)
    pg2.locator("#qlist .qi").first.screenshot(path=f"{OUT}/09-question-detail-390.png")
    ctx2.close()
    b.close()

summary["console_errors"] = errors
with open(f"{OUT}/verification.json", "w", encoding="utf-8") as f:
    json.dump(summary, f, ensure_ascii=False, indent=2)
print(json.dumps(summary, ensure_ascii=False, indent=2))
