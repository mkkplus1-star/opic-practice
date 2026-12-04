/* ============================================================
   콤보 세트 보강 문항 (H) — 돌발 콤보 2번(변화·비교) 보강
   ============================================================ */
QDB.push(

  /* ---------- 환경: 과거와 현재 ---------- */
  { id: 'en03', cat: 'environment', topic: 'environment', fn: '비교',
    q: 'How has the environment around you changed over the last ten or fifteen years? Compare what you remember with what you see now.',
    ko: '지난 10~15년 사이 주변 환경은 어떻게 달라졌나요? 기억나는 것과 지금 보이는 것을 비교해 주세요.',
    open: 'The biggest change I notice is that the air is worse than it was when I was a student, and the summers are longer.',
    body: ['before — "Ten years ago, fine dust was something we talked about a few days a year, not a season."', 'now — "Now every phone has an air quality app, and schools cancel outdoor classes several times a spring."', 'what changed it — "More cars, more heating, and dust coming from outside the country, so the problem is not only ours."'],
    close: 'The environment did not change overnight; we just started measuring it and noticing.',
    voc: ['the air is worse', 'fine dust', 'an air quality app', 'cancel outdoor classes', 'measuring it'],
    il: 'Before, the air was better. Now it is bad in spring. There are more cars.',
    im: 'Ten years ago the air was cleaner. Now we check an app every day in spring, and schools cancel classes when it is bad.',
    ih: 'The change is not only physical; we also became a country that checks a number before going outside.',
    mis: ['한쪽만 — 과거와 현재를 모두', '무엇이 바꿨는지 이유를 붙이기'] },
  { id: 'trn11', cat: 'traffic', topic: 'traffic', fn: '비교',
    q: 'Compare the traffic in your city ten years ago with the traffic today. What is better and what is worse?',
    ko: '10년 전과 지금, 사는 도시의 교통을 비교해 주세요. 무엇이 나아졌고 무엇이 나빠졌나요?',
    open: 'Traffic today is better in the center and worse on the edges, mostly because the city grew outward.',
    body: ['better — "New subway lines and bus lanes cut my old commute almost in half."', 'worse — "The new towns outside the city were built faster than the roads, so the highway is jammed every morning."', 'the reason — "People moved out for cheaper housing and still work in the city, so everyone drives the same direction at the same time."'],
    close: 'The city solved the problem downtown and moved it to the highway.',
    voc: ['bus lanes', 'cut my commute', 'new towns', 'jammed every morning', 'the same direction'],
    il: 'Before, the bus was slow. Now the subway is fast. But the highway is very crowded.',
    im: 'Ten years ago the center was crowded. Now the subway is better, but the highway outside the city is worse because new towns were built there.',
    ih: 'The improvement and the new problem came from the same decision, which is why neither is easy to fix.',
    mis: ['나빠진 것만 — 양쪽 모두', '이유(주거 이동·도로)를 연결'] }

);
