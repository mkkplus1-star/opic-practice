import json
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8123/"

def main():
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=[
            "--use-fake-ui-for-media-stream",
            "--use-fake-device-for-media-stream",
        ])
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR",
                            permissions=["microphone"])
        pg = ctx.new_page()
        pg.on("console", lambda m: errors.append(f"[console.{m.type}] {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append(f"[pageerror] {e}"))
        pg.goto(BASE, wait_until="networkidle")

        # --- difficulty 1 => 12 questions ---
        pg.click(".diff-btn[data-diff='1']")
        print("start btn:", pg.inner_text("#startBtn"))
        pg.click("#startBtn")
        pg.wait_for_selector("#view-exam:not([hidden])")
        print("difficulty 1 exam total:", pg.inner_text("#qTotal"), "| badge:", pg.inner_text("#modeBadge"))
        # scroll position should be top (exam bar visible)
        print("scrollY after start:", pg.evaluate("window.scrollY"))
        print("exam-bar visible:", pg.locator(".exam-bar").is_visible())
        box = pg.locator(".exam-bar").bounding_box()
        print("exam-bar y:", round(box["y"], 1) if box else None)
        pg.screenshot(path="../browser/opic-exam-top-1440.png")

        # --- recording with fake device ---
        pg.click("#recBtn")
        pg.wait_for_timeout(2600)
        print("rec btn on:", "is-on" in (pg.get_attribute("#recBtn", "class") or ""))
        print("rec time:", pg.inner_text("#recTime"))
        pg.click("#recBtn")
        pg.wait_for_timeout(900)
        au = pg.evaluate("() => { const a=document.querySelector('#recAudio'); return {hidden:a.hidden, src:(a.src||'').slice(0,12)}; }")
        print("recAudio:", au)
        print("micNote:", pg.inner_text("#micNote")[:60])

        # --- text + copy + download ---
        pg.fill("#answerBox", "I live in a small apartment near the city center. It has two rooms and a sunny living room. "
                              "There is a park across the street, so I usually walk there on weekends. For example, last Saturday I spent an hour there with my nephew.")
        print("words:", pg.inner_text("#wordCount"))
        for i in range(12):
            if i < 11:
                pg.click("#nextBtn")
                pg.wait_for_timeout(80)
                pg.fill("#answerBox", "This is my answer with a reason because it matters. For example, it happened last year.")
                pg.wait_for_timeout(50)
            else:
                pg.click("#finishBtn")
        pg.wait_for_selector("#view-result:not([hidden])", timeout=8000)
        pg.wait_for_timeout(300)
        print("band:", pg.inner_text("#bandText"), "| gap text:", pg.inner_text("#targetGap"))
        print("tip last:", pg.locator("#tipList li").last.inner_text())
        pg.click("#copyAllBtn")
        pg.wait_for_timeout(400)
        print("toast after copy:", pg.inner_text("#toast"))
        with pg.expect_download() as dl:
            pg.click("#downloadBtn")
        d = dl.value
        print("download:", d.suggested_filename)
        print("disclaimer present:", pg.locator(".disclaimer").is_visible())
        print("aff links:", pg.locator("#affBar a").count())
        ctx.close()

        # --- mobile drill layout ---
        ctx2 = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                             locale="ko-KR", permissions=["microphone"])
        pg2 = ctx2.new_page()
        pg2.on("pageerror", lambda e: errors.append(f"[m.pageerror] {e}"))
        pg2.goto(BASE, wait_until="networkidle")
        pg2.click(".mode-card[data-mode='drill']")
        pg2.click("#comboChips .chip[data-combo='roleplay']")
        if pg2.locator("#comboChips .chip[data-combo='home'].is-on").count():
            pg2.click("#comboChips .chip[data-combo='home']")
        pg2.click("#startBtn")
        pg2.wait_for_selector("#view-exam:not([hidden])")
        print("mobile q badges:", pg2.inner_text("#qCat"), "/", pg2.inner_text("#qFn"))
        pg2.screenshot(path="../browser/opic-exam-390.png")
        pg2.fill("#answerBox", "Hi, I am calling about the class. How much is it? When does it start? Is there a trial lesson?")
        pg2.click("#nextBtn")
        pg2.wait_for_timeout(300)
        print("main next hidden during feedback:", pg2.is_hidden("#nextBtn"))
        pg2.click("#drillFinishBtn")
        pg2.wait_for_selector("#view-result:not([hidden])")
        pg2.wait_for_timeout(300)
        pg2.screenshot(path="../browser/opic-result-top-390.png")
        print("mobile band:", pg2.inner_text("#bandText"))
        pg2.locator("#qlist .qi summary").first.click()
        pg2.wait_for_timeout(200)
        pg2.screenshot(path="../browser/opic-result-detail-390.png", full_page=False)
        ctx2.close()
        b.close()
    print("ERRORS:", errors)

main()
