/* ============================================================
   달달에듀 2026-11 모의고사 연습용 문항 (10문항, 2026-12-10)
   ------------------------------------------------------------
   출처: 달달에듀 26년 11월 2주차 모의고사(난이도 5-5, 2026-11-12)
         https://opic.daldaledu.com/blog/opic-mock-2026-11-w2-5-5
         달달에듀 26년 11월 3주차 모의고사(난이도 6-6, 2026-11-19)
         https://opic.daldaledu.com/blog/opic-mock-2026-11-w3-6-6
   기출이 아님. 모의고사 문항을 연습용으로 가져온 것이며,
   '기출' 배지(exam)는 넣지 않는다. 출처는
   work/audit/sources.json 에 문항 id 별로 남겼다
   (source_type: "mock", tier: "C").
   질문 영문은 달달에듀 모의고사 원문 그대로, 한국어 번역은
   달달에듀 페이지 번역을 간결하게 줄인 것이다.
   답변(open/body/close/il/im/ih)은 전부 새로 쓴 표준 모범 답안이며,
   달달에듀의 IH·AL 답변 문장을 복사하지 않았다.
   실전 모의고사에는 중급 세트 1개(n26m_internet)와
   어드밴스 세트 1개(n26a_envtech)로만 출제되고,
   나머지 6문항은 주제별 집중 연습에서 카테고리로 출제된다.
   ============================================================ */
QDB.push(

  /* ---------- 패션·의류 ---------- */
  { id: 'n26cl01', cat: 'fashion', topic: 'fashion', fn: '과거경험',
    q: "Can you tell me about a specific time when clothing played a big role in a memorable moment? Maybe a special occasion, a shopping trip that stands out, or a time you wore something that really made an impression. Set the scene — when was it, where were you, and what happened?",
    ko: "옷차림이 특별한 순간에 큰 역할을 했던 경험이 있나요? 특별한 행사, 기억에 남는 쇼핑, 입은 옷이 인상을 남겼던 순간 중 하나를 골라 언제, 어디서, 무슨 일이 있었는지 말씀해 주세요.",
    open: "The moment I remember best is my college graduation, and the dress I wore that day is part of the memory.",
    body: ["the day — “It was a hot afternoon in late August, and the ceremony was outside. I had bought a light blue dress with my mother two weeks before, and she said it looked elegant on me.”", "what happened — “It rained hard just as we walked to the hall, and my shoes sank into the wet grass. I almost fell, and everyone around me laughed, including me.”", "why it stayed — “When I look at the photos now, the dress is perfect in every one of them. My mother cried a little when she saw me, and that is the part I remember, not the rain.”"],
    close: "The dress did not cause the moment, but it is how I still picture it.",
    voc: ['a graduation ceremony', 'look elegant on', 'sink into the wet grass', 'look back at the photos', 'paid off'],
    il: 'I remember my graduation ceremony. I wore a light blue dress that my mother bought with me. It rained that day and my shoes sank into the grass. The photos are still beautiful, and I keep the dress.',
    im: 'The moment I remember best is my college graduation about three years ago. My mother and I bought a light blue dress two weeks before the ceremony, and she said it looked elegant on me. On the day it rained hard, my shoes sank into the wet grass, and I almost fell. When I look at the photos now, the dress looks perfect, and my mother was crying a little when she saw me.',
    ih: 'The dress matters because of who was standing next to me when I wore it, not because of the dress itself.',
    mis: ['언제·어디서·무슨 일 세 가지를 다 말하기', '옷 설명만 하고 사건을 빼지 않기'] },

  { id: 'n26cl02', cat: 'fashion', topic: 'fashion', fn: '비교',
    q: "How is the way you dress now different from how you used to dress a few years ago? What has actually changed — the styles, the brands, the way you put outfits together — and what do you think drove those changes?",
    ko: "몇 년 전과 비교해서 지금 옷 입는 방식이 어떻게 달라졌나요? 스타일, 브랜드, 코디하는 방식에서 실제로 바뀐 점과 그 이유를 말씀해 주세요.",
    open: "A few years ago I wore whatever was comfortable, and now I think about the whole outfit before I leave the house.",
    body: ["a few years ago — “I bought cheap basics from fast fashion brands, mostly plain t-shirts and jeans, and I never thought about whether things matched. If it was comfortable, I wore it.”", "now — “I pay attention to fit and color, and I buy fewer but better pieces in neutral colors that I can mix and match. My wardrobe is smaller, but everything in it works with everything else.”", "what drove it — “Work was the main reason. When I started at a company I had to look professional, so I learned to care about the overall look. I also watched a few videos about styling, and for the first time I actually enjoy putting outfits together.”"],
    close: "My style now feels more like me, and less like whatever was on sale that week.",
    voc: ['fast fashion', 'pay attention to the fit', 'neutral colors', 'mix and match', 'fewer but better pieces'],
    il: 'A few years ago I wore cheap t-shirts and jeans. I did not think about matching clothes. Now I buy fewer clothes, but better ones. I wear neutral colors and think about the fit. My job made me change.',
    im: 'A few years ago I wore whatever was comfortable, mostly cheap basics from fast fashion brands, and I never thought about matching. Now I pay attention to fit and color, and I buy fewer but better pieces in neutral colors that I can mix and match. The main reason is my job: I had to look professional, so I started thinking about the whole outfit, and now I actually enjoy it.',
    ih: 'The change was not about fashion itself; it was about work forcing me to decide what I wanted to look like, and then liking the result.',
    mis: ['예전 → 지금 → 이유 순서로 비교하기', '"달라졌어요"만 말하고 구체적 변화를 빼지 않기'] },

  /* ---------- 병원·건강 ---------- */
  { id: 'n26hl01', cat: 'health', topic: 'health', fn: '습관/루틴',
    q: "Let's talk about hospitals and healthcare. How do you personally manage your health these days? Walk me through what you actually do — things like checkups, any habits you keep, or how often you see a doctor.",
    ko: "병원 이용과 건강 관리에 대해 이야기해 보세요. 요즘 건강을 어떻게 관리하는지, 정기 검진, 건강 습관, 병원 방문 빈도 등 실제로 하고 있는 것을 말씀해 주세요.",
    open: "I do not go to the hospital often, but I try to keep a few small habits that keep me healthy.",
    body: ["daily habits — “Every morning I drink a glass of water first thing, and after dinner I walk for about thirty minutes. I also try to sleep before midnight, which is harder than it sounds.”", "checkups — “My company provides a health screening once a year, so I go every spring. Last year the doctor said my blood pressure was a little high, so I started eating less salty food.”", "doctor visits — “I only see a doctor when something is really wrong. I have not been back since the screening, but I am planning to go again this year, because catching a problem early is cheaper than fixing it late.”"],
    close: "Nothing I do is dramatic, but the small habits are the ones I actually keep.",
    voc: ['a health screening', 'first thing in the morning', 'catch problems early', 'blood pressure', 'take something for granted'],
    il: 'I do not go to the hospital often. I drink water in the morning and walk after dinner. I try to sleep early. My company gives me a health check every year. I went last spring and the doctor said my blood pressure was a little high.',
    im: 'I do not go to the hospital often unless I feel really sick. Every morning I drink a glass of water, and after dinner I walk for about thirty minutes. I try to sleep before midnight. My company provides a health screening once a year, so I went last spring, and the doctor said my blood pressure was a little high, so I started eating less salty food. I plan to go again this year.',
    ih: 'The screening matters more than the daily habits, because it is the only time someone actually measures what I cannot feel.',
    mis: ['검진 → 습관 → 병원 방문 빈도를 나눠 말하기', '건강하다고만 말하고 실제 행동을 빼지 않기'] },

  { id: 'n26hl02', cat: 'health', topic: 'health', fn: '비교',
    q: "Thinking about how you approach healthcare now versus several years ago, what are the most noticeable differences? Maybe it's how you use hospitals, what you expect from doctors, or how much attention you pay to your own health — give me some concrete examples of what's changed.",
    ko: "몇 년 전과 비교해서 지금 건강 관리 방식이 어떻게 달라졌나요? 병원 이용 방식, 의사에게 기대하는 것, 건강에 기울이는 관심에서 달라진 점을 구체적인 예를 들어 말씀해 주세요.",
    open: "A few years ago I only went to the hospital when I was really sick, and now I try to prevent problems before they start.",
    body: ["before — “In my early twenties I ignored my body completely. I skipped meals, stayed up late, and only went to the hospital with a high fever. I never thought about prevention, and I accepted whatever the doctor said without a question.”", "now — “I go for a checkup once or twice a year even when I feel fine, and I pay attention to sleep and what I eat. I also ask questions now, like why I need this medicine or whether it has side effects.”", "why it changed — “Getting older made me realize I cannot take my health for granted. One bad week of ignoring a pain taught me that waiting only makes the treatment longer and more expensive.”"],
    close: "I used to leave my health to the doctor, and now I treat it as my own job with the doctor as an adviser.",
    voc: ['preventive care', 'regular check-ups', 'ask follow-up questions', 'take ownership of', 'a wake-up call'],
    il: 'A few years ago I only went to the hospital when I was very sick. I did not think about prevention. Now I go for a checkup every year even when I feel fine. I sleep more and ask the doctor questions. I take my health more seriously now.',
    im: 'A few years ago I ignored my health completely and only went to the hospital when I had a high fever. I never thought about prevention and I accepted whatever the doctor said. Now I go for regular check-ups once or twice a year even when I feel fine, and I pay attention to sleep and food. I also ask questions, like why I need a medicine or what its side effects are. Getting older made me realize I cannot take my health for granted.',
    ih: 'The real change is not the checkups; it is that I stopped treating the doctor as the person in charge and started asking questions myself.',
    mis: ['예전 → 지금 → 바뀐 이유 순서', '추상적인 다짐만 하고 구체적 행동을 빼지 않기'] },

  /* ---------- 인터넷 ---------- */
  { id: 'n26in01', cat: 'internet', topic: 'internet', fn: '과거경험',
    q: "Can you tell me about a specific time when the internet played a really significant role in something that happened to you? Set the scene — when was it, where were you, and what exactly went on?",
    ko: "인터넷이 삶에서 아주 중요한 역할을 했던 특정 경험을 말씀해 주세요. 언제, 어디서, 구체적으로 어떤 일이 있었는지 이야기해 주세요.",
    open: "The internet saved an important day for me once, and I still double-check everything online because of it.",
    body: ["the night before — “It was about two years ago, the night before a big exam. Around eleven I realized I had the wrong information about the exam location. I thought it was at my school, but it had moved to a building across the city.”", "what I did — “I panicked, and then I searched online and found the official website. I confirmed the correct address and checked the bus route in a few minutes. Without it I would have gone to the wrong place the next morning.”", "after — “It was a close call, and it changed a habit. Now I always double-check important information online before any big event, even when I am sure I already know it.”"],
    close: "That night taught me that the internet is most valuable exactly when there is no time to ask anyone else.",
    voc: ['a close call', 'double-check', 'the official website', 'go to the wrong place', 'saved the day'],
    il: 'Two years ago, the night before an exam, I found out I had the wrong exam place. I searched online and found the correct address and the bus route. Without the internet I would have gone to the wrong place. Now I always double-check important information online.',
    im: 'This happened about two years ago, the night before a big exam. Around eleven I realized I had the wrong information about the exam location: I thought it was at my school, but it had moved to a building across the city. I searched online, found the official website, and confirmed the correct address and the bus route. Without the internet I would have gone to the wrong place the next morning. Since then I always double-check important information online.',
    ih: 'The internet did not just give me an address; it gave me the few minutes that decided whether the whole day worked.',
    mis: ['언제·어디서·무슨 일 순서로 장면 만들기', '결과만 말하고 위기 상황을 빼지 않기'] },

  { id: 'n26in02', cat: 'internet', topic: 'internet', fn: '비교',
    q: "Think about how you used the internet five or ten years ago compared to now. What are the most noticeable differences in the way you use it, and what do you think drove those changes?",
    ko: "5년 또는 10년 전 인터넷 사용 방식과 지금을 비교해 보면 어떤 점이 가장 많이 달라졌나요? 그리고 그런 변화가 생긴 이유가 무엇이라고 생각하나요?",
    open: "Ten years ago the internet was a tool I sat down to use, and now it is part of almost everything I do.",
    body: ["ten years ago — “I used it for specific things, like searching for homework or downloading music. I sat at a desktop computer at home, did what I needed, and then closed it. It was a destination, not a part of my day.”", "now — “I wake up and check my phone, watch videos, order food, talk to friends, and pay for things, all on the same device. I do not even think about it anymore; it just happens automatically.”", "what drove it — “Smartphones are the main reason. Once the internet fit in my pocket, it stopped being something I visited and became the air I breathe. Apps also made everything easier to reach, which is why it is now hard to step away from.”"],
    close: "The internet did not just get faster; it moved from my desk into my pocket, and that changed everything else.",
    voc: ['woven into my day', 'on my smartphone', 'a destination', 'drove the change', 'step away from it'],
    il: 'Ten years ago I used the internet only on a computer at home, for homework or music. Now I use it all day on my phone. I watch videos, order food, and pay for things. Smartphones changed everything. The internet is now part of my daily life.',
    im: 'Ten years ago I used the internet for specific things, like searching for homework or downloading music, and I only used it on a desktop computer at home. Now I use it almost every moment of the day: I watch videos, order food, talk to friends, and pay for things, all on my smartphone. The biggest driver was smartphones becoming affordable and fast. Once the internet fit in my pocket, it stopped being a tool I visited and became part of my daily life.',
    ih: 'The change was not about speed; it was about place, because a tool you carry is used differently from a tool you sit down at.',
    mis: ['예전 → 지금 → 변화 원인 순서', '기기만 나열하고 사용 방식 변화를 빼지 않기'] },

  /* ---------- 롤플레이 · 식당 ---------- */
  { id: 'n26rp01', cat: 'roleplay', topic: 'restaurant', fn: '롤플레이', sub: 'ask', asks: 4,
    q: "I'm going to give you a situation and ask you to act it out. You are at a restaurant for the first time and you want to order dinner. The waiter comes to your table. Ask three or four questions about the menu before you order — things like what's popular, how dishes are prepared, or whether you can make changes to what you order.",
    ko: "지금부터 상황을 드릴 테니 역할극을 해 주세요. 처음 방문한 식당에서 저녁을 주문하려고 합니다. 웨이터가 테이블로 왔습니다. 주문하기 전에 메뉴에 대해 3~4가지 질문을 해 보세요. 인기 메뉴, 조리법, 재료 변경 가능 여부 등을 물어보면 됩니다.",
    open: "Hello, this is my first time here, and I have a few questions before I order.",
    body: ["the popular dish — “First, what is the most popular dish here? I would like to try something most people really like.”", "how it is prepared — “Second, I am curious about the pasta. How is it prepared, and is the sauce made fresh? I care a lot about the ingredients.”", "changes and sides — “Third, I have a slight allergy to shrimp, so can I remove it from a dish or substitute it with something else? And lastly, does the main dish come with any sides, or do I order those separately?”"],
    close: "Thank you so much for your patience. I think I am ready to order now.",
    voc: ['the house specialty', 'prepared fresh', 'a shellfish allergy', 'substitute it with something else', 'come with any sides'],
    il: 'Hello, this is my first time here. What is the most popular dish? How is the pasta prepared? I am allergic to shrimp. Can I change the ingredients? Does the main dish come with sides?',
    im: 'Hello, this is my first time here, so I have a few questions before I order. First, what is the most popular dish here? I want to try something most people like. Second, how is the pasta prepared, and is the sauce made fresh? Third, I have a slight allergy to shrimp, so can I remove it or substitute it with something else? And lastly, does the main dish come with any sides?',
    ih: 'I need the popular dish, the cooking method, and the allergy answer before I can order safely, so I ask all four before I choose.',
    mis: ['질문이 2개에서 끝남 → 최소 3개', '인기 메뉴·조리법·알레르기·사이드 순으로 묻기'] },

  { id: 'n26rp02', cat: 'roleplay', topic: 'restaurant', fn: '롤플레이', sub: 'solve', asks: 3,
    q: "I'm sorry, but there's a problem you need to solve. The dish you ordered arrives, but it's not what you expected — it has an ingredient you can't eat, and on top of that, it's cold. Talk to the server, explain what's wrong, and offer two or three ways to fix the situation.",
    ko: "죄송하지만 해결해야 할 문제가 생겼습니다. 주문한 음식이 나왔는데 기대와 다릅니다. 먹을 수 없는 재료가 들어 있고 음식도 차갑습니다. 직원에게 상황을 설명하고 해결 방법을 2~3가지 제안해 보세요.",
    open: "Excuse me, I am sorry to bother you, but there is a problem with the dish I ordered.",
    body: ["the problem — “I ordered the pasta without any seafood because I am allergic to it, but this one has shrimp on top, and I really cannot eat it. Also, the food is quite cold, so I think it was sitting for a long time before it came to me.”", "the first option — “First, could you take it back to the kitchen and make a new one without the shrimp? That would be the best for me, and please make sure it comes out hot this time.”", "the other options — “Or, if that takes too long, I could have a different dish from the menu, something without seafood. And if neither works, could we talk about adjusting the bill? I am not trying to complain, I just cannot eat what I am allergic to.”"],
    close: "I would really appreciate your help. Thank you.",
    voc: ['allergic to shrimp', 'sitting for a long time', 'make a new one', 'a different dish', 'adjusting the bill'],
    il: 'Excuse me, there is a problem with my dish. I ordered pasta without seafood, but it has shrimp. I am allergic to shrimp. The food is also cold. Can you make a new one without shrimp? Or can I have a different dish?',
    im: 'Excuse me, I am sorry, but there is a problem with my dish. I ordered the pasta without any seafood because I am allergic to it, but this one has shrimp on top, and I cannot eat it. The food is also cold, so it was probably sitting for a long time. First, could you make a new one without the shrimp and make sure it comes out hot? Or, if that takes too long, I could have a different dish without seafood. And if neither works, could we talk about adjusting the bill?',
    ih: 'The allergy is the urgent part and the cold food is the second problem, so I ask for a fresh dish first and offer the other options only if that is too slow.',
    mis: ['상황 설명 → 대안 2~3개 순서', '알레르기 사실만 말하고 대안을 빼지 않기'] },

  /* ---------- 환경 ---------- */
  { id: 'n26en01', cat: 'environment', topic: 'environment', fn: '비교',
    q: "Over the past ten years or so, the way people think about the environment has really changed. How have you personally seen that change — in your own neighborhood, your workplace, or just in everyday life? Give me some concrete examples of what's different now compared to before.",
    ko: "지난 10여 년 동안 환경에 대한 사람들의 인식이 많이 바뀌었습니다. 본인이 직접 느낀 변화가 있나요? 동네, 직장, 일상생활에서 예전과 달라진 점을 구체적인 예를 들어 말씀해 주세요.",
    open: "The change is easy to see in my own building, where recycling went from an option to a rule.",
    body: ["at home — “Ten years ago nobody cared much about separating trash. Now my apartment building has strict rules: plastic, paper, and food waste go in separate bins, and if you sort it wrong, the neighbors complain.”", "at work — “At my workplace they removed the personal trash cans from the desks and put shared ones in the hallway. At first it was annoying, but people got used to it, and now almost everything is shared digitally instead of printed.”", "in everyday life — “I see far more people with reusable cups at coffee shops, and some cafes charge extra for a disposable cup. It is no longer just activists who care; it is expected from everyone now.”"],
    close: "The awareness has seeped into daily habits in a way that feels natural now, not forced.",
    voc: ['sort the recycling', 'a reusable cup', 'become more conscious', 'seeped into daily habits', 'social pressure'],
    il: 'Ten years ago nobody cared about recycling. Now my building has strict rules for sorting trash. At work we print much less and use shared bins. I see many people with reusable cups. Everyone is expected to care about the environment now.',
    im: 'The change is big, especially compared to ten years ago. When I was in high school, nobody cared much about separating trash or saving energy. Now my apartment building has strict recycling rules, and if you sort it wrong, the neighbors complain. At work they removed personal trash cans and put shared ones in the hallway, and almost everything is shared digitally instead of printed. In everyday life I see many people using reusable cups, and some cafes charge extra for a disposable cup.',
    ih: 'The difference is that caring about the environment stopped being a choice for a few people and became the normal expectation for everyone.',
    mis: ['동네 → 직장 → 일상 순서로 구체적 예 들기', '인식 변화만 말하고 달라진 행동을 빼지 않기'] },

  /* ---------- 기술 ---------- */
  { id: 'n26tc01', cat: 'tech', topic: 'tech', fn: '이슈',
    q: "With all these changes, there are probably things you think have genuinely gotten better — but maybe some things that feel like they've gotten worse, or at least more complicated. What's your honest take? Do you think technology has made your life richer overall, or has it brought trade-offs that bother you?",
    ko: "이런 변화 속에서 분명히 더 나아진 부분도 있고, 오히려 나빠지거나 더 복잡해진 부분도 있을 것입니다. 솔직한 생각을 말씀해 주세요. 기술이 전반적으로 삶을 더 풍요롭게 만들었다고 생각하나요, 아니면 신경 쓰이는 부작용도 있나요?",
    open: "On balance, technology has made my life richer, but it has taken a few quiet things away too.",
    body: ["what got better — “I can connect with people in other countries easily, learn almost anything by searching online, and work from anywhere. The amount of information I can reach is incredible compared to before.”", "what got worse — “I used to remember phone numbers and focus on one thing for a long time. Now I check my phone every few minutes, and my concentration is getting worse. On the subway I reach for my phone without thinking, instead of letting my mind wander.”", "my honest take — “So overall, yes, my life is richer because of technology, but I have to use it more wisely instead of just depending on it. The trade-offs bother me, and that is exactly why I try to notice them.”"],
    close: "Technology did not just add good things; it quietly took some things away, and the honest answer has to hold both.",
    voc: ['trade-offs', 'more connected', 'let my mind wander', 'take a toll on', 'use it more wisely'],
    il: 'Technology made my life more convenient, but there are trade-offs. I can learn anything online and talk to people in other countries. But I check my phone too often and my concentration is worse. Overall my life is richer, but I need to use technology more wisely.',
    im: 'Honestly, technology has made my life much more convenient, but there are trade-offs that I think about. Before smartphones I remembered phone numbers and could focus on one thing for a long time. Now I check my phone every few minutes and my concentration is getting worse. On the other hand, I can connect with people in other countries easily and learn almost anything by searching online. So overall, yes, my life is richer, but I have to use it more wisely.',
    ih: 'It made life richer and more complicated at the same time, and pretending it is only one of those would be dishonest.',
    mis: ['좋아진 점 → 나빠진 점 → 솔직한 결론 순서', '한쪽만 말하고 반대쪽을 빼지 않기'] }
);
