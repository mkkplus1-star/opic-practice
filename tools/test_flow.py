import sys, json
from playwright.sync_api import sync_playwright

import os
BASE = os.environ.get("BASE_URL", "http://localhost:8123/")
PREFIX = os.environ.get("SHOT_PREFIX", "opic")
SHOTS = []

STRONG = ("I live in an apartment in a quiet residential area, about twenty minutes from the city center. "
          "It is a three-bedroom unit on the eighth floor, and the living room faces south, so it gets a lot of sunlight. "
          "There is a park and a supermarket right across the street, which is very convenient. "
          "Actually, I moved here about three years ago because my old place was too noisy. "
          "For example, on weekends I usually walk to the park in the morning and cook something simple at home in the afternoon. "
          "What I like most about my neighborhood is that everything I need is within walking distance. "
          "Overall, it is not a fancy place, but it is comfortable and practical for my daily life, and I honestly prefer it to my previous home.")

MEDIUM = ("I live in an apartment near my office. It has three rooms and a living room. "
          "There is a park near my house, so I usually walk there on weekends. "
          "I like my home because it is quiet and comfortable. "
          "The rent is not cheap, but it is close to my workplace, so I am satisfied with it.")

WEAK = "I live in an apartment. It is good. I like it."

ROLEPLAY = ("Hi, I am calling because I am thinking about joining your gym, and I would like to ask a few questions first. "
            "How much is the monthly fee, and is there a joining fee? "
            "What are your busiest hours, and do you have lockers? "
            "Could I try one session before I sign up? "
            "Also, is there a parking lot for members? "
            "Thank you, that answers everything. I will come by this weekend to see the place. Overall, I appreciate your help.")

answers = {"strong": STRONG, "medium": MEDIUM, "weak": WEAK, "roleplay": ROLEPLAY}

def main():
    errors = []
    failed = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        pg = ctx.new_page()
        pg.on("console", lambda m: errors.append(f"[console.{m.type}] {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append(f"[pageerror] {e}"))
        pg.on("requestfailed", lambda r: failed.append(f"{r.url} :: {r.failure}"))

        pg.goto(BASE, wait_until="networkidle")
        pg.add_style_tag(content=".topbar{position:static !important}")
        print("TITLE:", pg.title())
        print("H1:", pg.inner_text("h1").replace("\n", " / "))
        print("QDB count:", pg.evaluate("QDB.length"))
        print("cats:", pg.evaluate("""() => { const o={}; QDB.forEach(q=>o[q.cat]=(o[q.cat]||0)+1); return o; }"""))
        print("survey parts:", pg.locator("#surveyChips .sv-part").count(), "items:", pg.locator("#surveyChips .sv-item").count())
        print("grade cards:", pg.locator("#gradeGrid .grade-card").count())
        pg.screenshot(path=f"../browser/{PREFIX}-home-1440.png", full_page=False)
        SHOTS.append("../browser/opic-home-1440.png")

        # start exam (default IM3, 15 questions)
        pg.click("#startBtn")
        pg.wait_for_selector("#view-exam:not([hidden])")
        total = pg.inner_text("#qTotal")
        print("EXAM total:", total, "| timer:", pg.inner_text("#timerText"))
        pg.screenshot(path=f"../browser/{PREFIX}-exam-1440.png")
        SHOTS.append("../browser/opic-exam-1440.png")

        # replay limit test
        pg.click("#replayBtn")
        pg.wait_for_timeout(200)
        print("replay disabled after 1 use:", pg.is_disabled("#replayBtn"), "| cnt:", pg.inner_text("#replayCnt"))
        # subtitle toggle
        pg.click("#subBtn")
        hidden = pg.evaluate("document.querySelector('#qText').classList.contains('is-hidden')")
        print("subtitle hidden after toggle:", hidden)
        pg.click("#subBtn")

        n = int(total)
        for i in range(n):
            qid = pg.evaluate("window.__OPIC.state.questions[window.__OPIC.state.idx].id")
            fn = pg.evaluate("window.__OPIC.state.questions[window.__OPIC.state.idx].fn")
            cat = pg.evaluate("window.__OPIC.state.questions[window.__OPIC.state.idx].cat")
            if cat == "roleplay":
                txt = ROLEPLAY
            elif i % 3 == 0:
                txt = STRONG
            elif i % 3 == 1:
                txt = MEDIUM
            else:
                txt = STRONG
            pg.fill("#answerBox", txt)
            pg.wait_for_timeout(60)
            print(f"  Q{i+1} [{fn}] words={pg.inner_text('#wordCount')}")
            if i < n - 1:
                pg.click("#nextBtn")
                pg.wait_for_timeout(120)
            else:
                pg.click("#finishBtn")
        pg.wait_for_selector("#view-result:not([hidden])", timeout=8000)
        pg.wait_for_timeout(400)
        print("BAND:", pg.inner_text("#bandText"), "|", pg.inner_text("#bandSub"))
        print("domain rows:", pg.locator("#domainList .domain").count())
        print("qlist items:", pg.locator("#qlist .qi").count())
        print("gap items:", pg.locator("#gapList li").count())
        pg.screenshot(path=f"../browser/{PREFIX}-result-1440.png", full_page=True)
        SHOTS.append("../browser/opic-result-1440.png")

        # self-check click updates score
        before = pg.inner_text("#bandSub")
        pg.click("#selfGrid .self-opts[data-key='fn'] button[data-v='100']")
        pg.wait_for_timeout(200)
        after = pg.inner_text("#bandSub")
        print("self-check changes score:", before != after, "|", after)

        # open first question detail
        pg.click("#qlist .qi summary")
        pg.wait_for_timeout(150)
        print("detail open:", pg.evaluate("document.querySelector('#qlist .qi').open"))

        # overflow check desktop
        ov = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        print("desktop overflow px:", ov)

        ctx.close()

        # ---------- mobile ----------
        ctx2 = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", is_mobile=True, has_touch=True,
                             user_agent="Mozilla/5.0 (Linux; Android 13; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")
        pg2 = ctx2.new_page()
        pg2.on("console", lambda m: errors.append(f"[m.console.{m.type}] {m.text}") if m.type == "error" else None)
        pg2.on("pageerror", lambda e: errors.append(f"[m.pageerror] {e}"))
        pg2.goto(BASE, wait_until="networkidle")
        pg2.add_style_tag(content=".topbar{position:static !important}")
        ov2 = pg2.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        print("mobile overflow px:", ov2)
        pg2.screenshot(path=f"../browser/{PREFIX}-home-390.png", full_page=False)
        SHOTS.append("../browser/opic-home-390.png")

        # drill mode: roleplay combo
        pg2.click(".mode-card[data-mode='drill']")
        pg2.wait_for_timeout(150)
        pg2.click("#comboChips .chip[data-combo='roleplay']")
        # keep only roleplay selected
        for c in ["home"]:
            if pg2.locator(f"#comboChips .chip[data-combo='{c}'].is-on").count():
                pg2.click(f"#comboChips .chip[data-combo='{c}']")
        pg2.click("#startBtn")
        pg2.wait_for_selector("#view-exam:not([hidden])")
        print("drill badge:", pg2.inner_text("#modeBadge"), "| total:", pg2.inner_text("#qTotal"))
        pg2.fill("#answerBox", ROLEPLAY)
        pg2.click("#nextBtn")
        pg2.wait_for_timeout(400)
        print("drill feedback visible:", not pg2.is_hidden("#drillFeedback"))
        print("drill feedback head:", pg2.inner_text("#drillFeedback h3"))
        pg2.screenshot(path=f"../browser/{PREFIX}-drill-390.png", full_page=True)
        SHOTS.append("../browser/opic-drill-390.png")
        pg2.click("#drillFinishBtn")
        pg2.wait_for_selector("#view-result:not([hidden])", timeout=8000)
        pg2.wait_for_timeout(300)
        print("mobile result band:", pg2.inner_text("#bandText"))
        pg2.screenshot(path=f"../browser/{PREFIX}-result-390.png", full_page=True)
        SHOTS.append("../browser/opic-result-390.png")
        print("mobile result overflow:", pg2.evaluate("document.documentElement.scrollWidth - window.innerWidth"))
        ctx2.close()
        b.close()

    print("\nCONSOLE ERRORS:", len(errors))
    for e in errors[:20]:
        print(" ", e)
    print("FAILED REQUESTS:", len(failed))
    for f in failed[:10]:
        print(" ", f)
    print("SHOTS:", json.dumps(SHOTS))

main()
