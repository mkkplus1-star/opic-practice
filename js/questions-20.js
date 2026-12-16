/* ============================================================
   2026-12-17 후기 재구성 보강 6문항
   ------------------------------------------------------------
   유튜브·블로그·인스타 공개 응시 후기에서 확인된 주제와 질문
   방향만 가져와 발문·답변을 전부 새로 쓴 재구성 문항이다.
   타 사이트·강의의 문항 문장이나 모범답안을 복사하지 않았다.
   모의고사 문항이 아니므로 기출 후기 재구성으로 구분한다.

   · r26sa01·r26sa02 미용실 롤플레이(기대와 다른 결과 대처 →
     지인에게 재진술)
       인포팝콘 2026-12-11 개인 응시 후기
       https://infopopcorn.com/review-of-my-first-opic-exam-achieving-im2-and-a-comparison-with-toeic-speaking-december-2026/
       인스타그램 2026-11-24 강사 응시 후기(미용실 새 세트 표시)
       https://www.instagram.com/p/DgH3dyrmO7u/
   · r26rc01·r26rc02 재활용 롤플레이(규칙 질문 → 잘못 버린 뒤
     개선 제안)
       youbeen 블로그 2025-09-27 응시 후기
       https://www.youbeen.com/entry/OPIC-IH-%EB%95%8C%EB%B3%B4%EB%8B%A4-%EC%A4%80%EB%B9%84-%EB%8D%9C%ED%95%98%EA%B3%A0-AL-%EB%B0%9B%EC%9D%80-%ED%9B%84%EA%B8%B0
   · r26wt01 날씨 ask-back(상대 거주지 날씨 질문하기)
       kora1492 블로그 2025-11-26 응시 후기
       https://kora1492.tistory.com/325
   · r26tv01 TV·미디어 시청 방식 10년 변화 비교
       인스타그램 2026-11-24 강사 응시 후기
       https://www.instagram.com/p/DgH3dyrmO7u/
   ============================================================ */
QDB.push(

  /* ---------- 롤플레이 · 미용실 ---------- */
  { id: 'r26sa01', cat: 'roleplay', topic: 'salon', fn: '롤플레이', sub: 'solve', asks: 3,
    q: "I'm going to give you a situation and ask you to act it out. You have just had your hair done at a salon, but the result is quite different from what you asked for. Talk to the hairdresser, explain what is different, and offer two or three ways to fix the situation.",
    ko: "상황을 드릴 테니 역할극을 해 주세요. 미용실에서 머리를 했는데 결과가 요청한 것과 꽤 다릅니다. 미용사에게 무엇이 다른지 설명하고, 해결 방법을 2~3가지 제안해 보세요.",
    open: "Excuse me, I am sorry, but the result is a little different from what I asked for, so I wanted to talk about it before I leave.",
    body: ["the difference — “I asked for the sides to stay long enough to cover my ears, but they were cut much shorter than the photo I showed you. The top is fine, so it is really only the sides that bother me.”", "the first option — “First, could you blend the sides a little more so the short part does not stand out? If that is possible today, I would be happy to wait.”", "the other options — “Or, if it cannot be fixed today, could I come back in two weeks for a free touch-up once it grows a bit? And if neither works, could we adjust the price a little, since it is not quite what I asked for?”"],
    close: "I really like this salon, so I would rather fix it together than just go home unhappy. Thank you.",
    voc: ['different from what I asked for', 'blend the sides', 'a free touch-up', 'adjust the price', 'stand out'],
    il: 'Excuse me, my hair is different from what I asked for. I wanted the sides long, but they are too short. Can you fix the sides today? Or can I come back in two weeks for a free touch-up? If that is not possible, can you lower the price a little?',
    im: 'Excuse me, I am sorry, but the result is different from what I asked for. I showed you a photo and asked for the sides to stay long enough to cover my ears, but they were cut much shorter. The top is fine. First, could you blend the sides more so the short part does not stand out? Or, if that is not possible today, could I come back in two weeks for a free touch-up? And if neither works, could we adjust the price a little?',
    ih: 'The top is fine and only the sides are wrong, so I ask for a small fix first and keep the touch-up and the price as backup options.',
    mis: ['다른 점 설명 → 대안 2~3개 순서', '불만만 말하고 대안을 빼지 않기'] },

  { id: 'r26sa02', cat: 'roleplay', topic: 'salon', fn: '롤플레이', sub: 'experience', asks: 1,
    q: "Now, tell a friend about that experience at the hair salon. Explain what you wanted, what actually happened, and how the situation was resolved in the end.",
    ko: "이제 그 미용실 경험을 친구에게 이야기해 보세요. 무엇을 원했는지, 실제로 무슨 일이 있었는지, 결국 어떻게 해결됐는지 설명해 주세요.",
    open: "You will not believe what happened at the hair salon yesterday, so let me tell you the whole story.",
    body: ["what I wanted — “I showed the hairdresser a photo and asked her to keep the sides long. I was very clear about it because I had an important meeting this week.”", "what happened — “When she finished and turned the chair around, the sides were much shorter than the photo. I almost just paid and left, but then I decided to say something politely.”", "how it ended — “She apologized right away, blended the sides so it looked natural, and told me to come back in two weeks for a free touch-up. In the end it actually looked fine, and I was glad I spoke up instead of going home upset.”"],
    close: "So the haircut was a surprise, but the way they fixed it is why I will go back.",
    voc: ['show a photo', 'turn the chair around', 'speak up politely', 'in the end', 'glad I said something'],
    il: 'Yesterday I went to a hair salon. I showed a photo and asked for long sides, but the hairdresser cut them too short. I told her politely. She fixed the sides and gave me a free touch-up in two weeks. In the end it looked fine.',
    im: 'Yesterday at the hair salon I showed the hairdresser a photo and asked her to keep the sides long, because I had an important meeting this week. But when she finished, the sides were much shorter than the photo. I almost just paid and left, but I decided to speak up politely. She apologized, blended the sides so it looked natural, and offered a free touch-up in two weeks. In the end it looked fine, and I was glad I said something.',
    ih: 'The haircut went wrong, but speaking up politely turned it into a reason to trust the salon more, not less.',
    mis: ['원했던 것 → 실제 일 → 해결 순서로 재진술', '친구에게 말하듯 자연스럽게 시작하기'] },

  /* ---------- 롤플레이 · 재활용 ---------- */
  { id: 'r26rc01', cat: 'roleplay', topic: 'recycling', fn: '롤플레이', sub: 'ask', asks: 4,
    q: "I'm going to give you a situation and ask you to act it out. You have just moved into a new apartment building, and you are not sure about the recycling rules. Call the management office and ask three or four questions about how to sort and put out your trash and recyclables.",
    ko: "상황을 드릴 테니 역할극을 해 주세요. 새 아파트로 이사했는데 분리수거 규칙을 잘 모릅니다. 관리사무소에 전화해 쓰레기와 재활용품을 어떻게 분류하고 버리는지 3~4가지 질문을 해 보세요.",
    open: "Hello, I just moved into this building last week, and I have a few questions about the recycling rules.",
    body: ["the days — “First, which days can I put out recyclables, and is there a specific time I have to follow?”", "the sorting — “Second, how should I sort plastic, cans, and paper? Do I need to use separate bags, or are there bins downstairs?”", "food waste and large items — “Third, where does food waste go, and do I need a special bag for it? And lastly, if I have a large item like an old chair, how do I throw that away?”"],
    close: "Thank you, that is very clear now. I will follow the rules from this week.",
    voc: ['the management office', 'sort recyclables', 'food waste', 'a large item', 'put out the trash'],
    il: 'Hello, I just moved here last week. Which days can I put out recyclables? How should I sort plastic, cans, and paper? Where does food waste go? And how do I throw away a large item like an old chair?',
    im: 'Hello, I just moved into this building last week, and I have a few questions about the recycling rules. First, which days can I put out recyclables, and is there a specific time? Second, how should I sort plastic, cans, and paper — do I need separate bags, or are there bins downstairs? Third, where does food waste go, and do I need a special bag for it? And lastly, how do I throw away a large item like an old chair?',
    ih: 'I ask about the days, the sorting, the food waste, and large items, because those are the four things I will actually get wrong in the first week.',
    mis: ['질문이 2개에서 끝남 → 최소 3개', '요일·분류·음식물·대형폐기물 순으로 묻기'] },

  { id: 'r26rc02', cat: 'roleplay', topic: 'recycling', fn: '롤플레이', sub: 'solve', asks: 3,
    q: "I'm sorry, but there is a problem you need to solve. You followed the recycling rules as you understood them, but a neighbor told you that you sorted everything incorrectly because the notice in the building was unclear. Call the management office, explain what happened, and suggest two or three ways to prevent this problem in the future.",
    ko: "죄송하지만 해결해야 할 문제가 생겼습니다. 이해한 대로 분리수거를 했는데, 건물 안내문이 불명확해서 전부 잘못 분류했다고 이웃이 알려줬습니다. 관리사무소에 전화해 상황을 설명하고, 앞으로 이런 문제를 막을 방법을 2~3가지 제안해 보세요.",
    open: "Hello, I am calling because I made a mistake with the recycling this week, and I think the notice made it easy to get wrong.",
    body: ["what happened — “I read the notice in the elevator and sorted everything by color, but my neighbor told me the bins are actually sorted by material. The notice only had small text, so I misunderstood it completely.”", "the first suggestion — “First, could you put simple pictures on each bin showing what goes inside? New residents like me would understand it right away.”", "the other suggestions — “Or, you could send a short guide to new residents when they move in. And if possible, a bigger notice with examples near the bins would help everyone, not just me.”"],
    close: "I am sorry about this week, and I will sort it correctly from now on. Thank you for listening.",
    voc: ['sort by material', 'an unclear notice', 'new residents', 'put pictures on the bins', 'prevent the problem'],
    il: 'Hello, I sorted the recycling wrong this week. The notice was unclear, so I sorted by color, but the bins are sorted by material. Could you put pictures on each bin? Or send a short guide to new residents? A bigger notice near the bins would also help.',
    im: 'Hello, I am calling because I made a mistake with the recycling this week. I read the notice in the elevator and sorted everything by color, but my neighbor told me the bins are actually sorted by material. The notice only had small text, so I misunderstood it. First, could you put simple pictures on each bin showing what goes inside? Or, you could send a short guide to new residents when they move in. And a bigger notice with examples near the bins would help everyone.',
    ih: 'The mistake was mine, but the unclear notice caused it, so I suggest pictures and a guide instead of just apologizing.',
    mis: ['상황 설명 → 개선 제안 2~3개 순서', '사과만 하고 제안을 빼지 않기'] },

  /* ---------- 날씨 ask-back ---------- */
  { id: 'r26wt01', cat: 'weather', topic: 'weather', fn: '롤플레이', sub: 'ask', asks: 4,
    q: "You have told me about the weather where you live. Now I would like you to ask me some questions. I live in the western part of Canada. Ask me three or four questions about the weather there and how it affects daily life.",
    ko: "사는 곳 날씨에 대해 말씀해 주셨습니다. 이제 저에게 질문을 해 보세요. 저는 캐나다 서부에 삽니다. 그곳 날씨와 날씨가 일상생활에 미치는 영향에 대해 3~4가지 질문을 해 보세요.",
    open: "That sounds interesting, and I actually have a few questions about the weather in western Canada.",
    body: ["the seasons — “First, how cold does it get in winter, and how long does the snow usually stay on the ground?”", "rain and summer — “Second, I have heard it rains a lot there. Is that true, and what is summer like compared to winter?”", "daily life — “Third, how does the weather affect your daily life? Do you need special clothes or a car with winter tires? And lastly, what do people there do for fun in each season?”"],
    close: "Thank you, I would love to visit someday and see it for myself.",
    voc: ['how cold does it get', 'stay on the ground', 'winter tires', 'compared to winter', 'see it for myself'],
    il: 'I have some questions about western Canada. How cold is it in winter? Does it rain a lot there? What is summer like? Do you need special clothes or winter tires? What do people do for fun in each season?',
    im: 'I have a few questions about the weather in western Canada. First, how cold does it get in winter, and how long does the snow stay on the ground? Second, I have heard it rains a lot there — is that true, and what is summer like compared to winter? Third, how does the weather affect your daily life? Do you need special clothes or winter tires? And lastly, what do people do for fun in each season?',
    ih: 'I ask about the cold, the rain, and daily life, because the numbers alone do not tell me what living there feels like.',
    mis: ['질문이 2개에서 끝남 → 최소 3개', '계절 → 비·여름 → 일상 영향 순으로 묻기'] },

  /* ---------- TV·미디어 변화 ---------- */
  { id: 'r26tv01', cat: 'tv', topic: 'tv', fn: '비교',
    q: "Think about how people in your country watch TV and video content. How has that changed over the past ten years or so? Give me some concrete examples of what is different now compared to before, and tell me what you think caused those changes.",
    ko: "우리나라 사람들이 TV와 영상 콘텐츠를 보는 방식을 생각해 보세요. 지난 10여 년 동안 어떻게 달라졌나요? 예전과 달라진 점을 구체적인 예를 들어 말씀해 주시고, 그런 변화의 원인이 무엇이라고 생각하는지 말씀해 주세요.",
    open: "Ten years ago the whole family watched one TV in the living room, and now everyone watches something different on a personal screen.",
    body: ["ten years ago — “We had one television at home, and everyone watched the same drama at the same time. If you missed an episode, you had to wait for a rerun or ask a friend what happened.”", "now — “Now I watch streaming services on my phone whenever I want, and I rarely watch live TV at all. My parents still watch the evening news on TV, but my younger brother watches short videos almost all day.”", "what caused it — “Fast internet and smartphones are the main reasons. Once video fit in your pocket and cost almost nothing, scheduled TV lost its power. The change also made watching a personal choice instead of a family event.”"],
    close: "We gained freedom to watch anything anytime, but we lost the habit of watching the same thing together.",
    voc: ['streaming services', 'watch live TV', 'a rerun', 'scheduled TV', 'a personal screen'],
    il: 'Ten years ago my family watched one TV together in the living room. If I missed a drama, I waited for a rerun. Now I watch streaming services on my phone anytime. My parents still watch TV news, but young people watch short videos. Smartphones and fast internet caused this change.',
    im: 'Ten years ago we had one television in the living room, and the whole family watched the same drama at the same time. If you missed an episode, you waited for a rerun. Now I watch streaming services on my phone whenever I want, and I rarely watch live TV. My parents still watch the evening news, but my younger brother watches short videos all day. Fast internet and smartphones caused the change: once video fit in your pocket, scheduled TV lost its power.',
    ih: 'The screen moved from the living room to the pocket, and watching changed from a family event into a personal choice.',
    mis: ['예전 → 지금 → 변화 원인 순서', '기기만 나열하고 시청 방식 변화를 빼지 않기'] }
);
