"""배포 후 최종 검증: 라이브 페이지 HTTP/콘솔/플로우/스크린샷을 한 번에 확인한다."""
import json, os, urllib.request
from playwright.sync_api import sync_playwright

BASE = "https://mkkplus1-star.github.io/opic-practice/"
OUT = "../downloads/opic-practice-verification"
os.makedirs(OUT, exist_ok=True)

STRONG = ("I live in an apartment in a quiet residential area, about twenty minutes from the city center. "
          "It is a three-bedroom unit on the eighth floor, and the living room faces south, so it gets a lot of sunlight. "
          "There is a park and a supermarket right across the street, which is very convenient. "
          "Actually, I moved here about three years ago because my old place was too noisy. "
          "For example, on weekends I usually walk to the park in the morning and cook something simple at home in the afternoon. "
          "What I like most about my neighborhood is that everything I need is within walking distance. "
          "Overall, it is not a fancy place, but it is comfortable and practical for my daily life, and I honestly prefer it to my previous home.")
ROLEPLAY = ("Hi, I am calling because I am thinking about joining your gym, and I would like to ask a few questions first. "
            "How much is the monthly fee, and is there a joining fee? What are your busiest hours, and do you have lockers? "
            "Could I try one session before I sign up? Also, is there a parking lot for members? "
            "Thank you, that answers everything. I will come by this weekend to see the place.")

summary = {"http": {}, "console_errors": [], "checks": {}}

for path in ["", "index.html", "css/style.css", "js/data.js", "js/app.js", "og-image.png", "robots.txt", "sitemap.xml"]:
    url = BASE + path
    with urllib.request.urlopen(url, timeout=30) as r:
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
    print("deploy marker:", pg.locator("#difficultyBlock .hint").inner_text()[:40])
    pg.screenshot(path=f"{OUT}/01-home-1440.png")

    pg.click("#startBtn")
    pg.wait_for_selector("#view-exam:not([hidden])")
    pg.wait_for_timeout(400)
    pg.screenshot(path=f"{OUT}/02-exam-1440.png")
    summary["checks"]["exam_total"] = pg.inner_text("#qTotal")
    summary["checks"]["timer_start"] = pg.inner_text("#timerText")
    pg.click("#replayBtn"); pg.wait_for_timeout(150)
    summary["checks"]["replay_limited"] = pg.is_disabled("#replayBtn")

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
    summary["checks"]["bands_sub"] = pg.inner_text("#bandSub")
    summary["checks"]["domain_rows"] = pg.locator("#domainList .domain").count()
    summary["checks"]["qlist_items"] = pg.locator("#qlist .qi").count()
    summary["checks"]["aff_links"] = pg.evaluate("[...document.querySelectorAll('#affBar a')].map(a=>a.href)")
    pg.evaluate("document.querySelector('.topbar').style.position='static'")
    pg.screenshot(path=f"{OUT}/03-result-1440.png", full_page=True)
    summary["checks"]["desktop_overflow_px"] = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    ctx.close()

    # ---------- mobile 390 ----------
    ctx2 = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, locale="ko-KR",
                         permissions=["microphone"],
                         user_agent="Mozilla/5.0 (Linux; Android 13; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")
    pg2 = ctx2.new_page()
    pg2.on("console", lambda m: errors.append(f"mobile console.{m.type}: {m.text}") if m.type == "error" else None)
    pg2.on("pageerror", lambda e: errors.append(f"mobile pageerror: {e}"))
    pg2.goto(BASE, wait_until="networkidle")
    pg2.screenshot(path=f"{OUT}/04-home-390.png")
    pg2.click("#startBtn")
    pg2.wait_for_selector("#view-exam:not([hidden])")
    pg2.wait_for_timeout(400)
    pg2.screenshot(path=f"{OUT}/05-exam-390.png")
    summary["checks"]["mobile_scrollY_after_start"] = pg2.evaluate("window.scrollY")
    pg2.fill("#answerBox", ROLEPLAY)
    pg2.wait_for_timeout(100)
    pg2.screenshot(path=f"{OUT}/06-exam-answer-390.png", full_page=False)
    total2 = int(pg2.inner_text("#qTotal"))
    for i in range(total2):
        if i < total2 - 1:
            pg2.click("#nextBtn"); pg2.wait_for_timeout(70)
            pg2.fill("#answerBox", STRONG)
        else:
            pg2.click("#finishBtn")
    pg2.wait_for_selector("#view-result:not([hidden])")
    pg2.wait_for_timeout(400)
    pg2.screenshot(path=f"{OUT}/07-result-top-390.png")
    summary["checks"]["mobile_band"] = pg2.inner_text("#bandText")
    summary["checks"]["mobile_overflow_px"] = pg2.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    pg2.click("#qlist .qi summary"); pg2.wait_for_timeout(250)
    pg2.locator("#qlist .qi").first.screenshot(path=f"{OUT}/08-question-detail-390.png")
    ctx2.close()
    b.close()

summary["console_errors"] = errors
with open(f"{OUT}/verification.json", "w", encoding="utf-8") as f:
    json.dump(summary, f, ensure_ascii=False, indent=2)
print(json.dumps(summary, ensure_ascii=False, indent=2))
