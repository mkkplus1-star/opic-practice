/* ============================================================
   롤플레이 기출 4문항 — 해외여행 12번(항공편 취소), MP3 플레이어 11·12·13번
   ------------------------------------------------------------
   ① 2026-12-12 사용자 지시: 실제 시험에서 나온 롤플레이 3문항 세트
      (여행사 여행 문의 → 항공편 취소 → 비슷한 경험)를 반영.
      rp331 의 발문(q)은 사용자가 준 네이버 블로그 글에 실린 영어 문장
      그대로이고, 한국어(ko)도 그 글의 해석을 그대로 옮겼다.

      출처: https://m.blog.naver.com/sampi52/221625046549
            OPIc Master 윤석환, 2019-08-22, 「OPIc IM2 IM3 롤플레이
            오픽스크립트 만들기 (서베이 해외여행 기출문제)」

   ② 같은 날 두 번째 지시: "MP3 플레이어 관련 문제도 있었어"
      — 11번 친구에게 MP3 질문 / 12번 빌린 MP3 고장 대안 / 13번 기기 고장 경험.
      이미 있던 rp301·rp302 는 매장에 전화하는 다른 각도이고, 이 세 문항은
      친구에게 거는 전화라 새로 넣었다(rp332·rp333·rp334).

      · rp332·rp333 발문: https://opicme.tistory.com/entry/롤플레이-11번-12번-문제-모음-및-만능-답변-모음
        오픽미, 2023-03-31, 「[롤플레이 11번, 12번] 문제 모음 및 만능 답변 모음」의
        MP3 플레이어 항목 영어 문장. rp332 원문은 "...the product friend is
        using" 으로 your 가 빠져 있어 your 를 넣었다(원문 오탈자).
      · rp334 발문: https://opicmansur.com/오픽-mp3-롤플레이-콤보-스크립트-ih-al/
        오픽만수르, 2024-03-27, 「[IH/AL] 오픽 MP3 롤플레이 콤보 스크립트」의
        13번 문장 그대로.

   답변(open·body·close·voc·il·im·ih·mis)은 이 저장소 형식대로 새로 썼다.
   블로그에 실린 강사의 모범 답안 문장은 쓰지 않았다.
   ============================================================ */
QDB.push(

  { id: 'rp331', cat: 'roleplay', topic: 'trip_overseas', fn: '롤플레이', sub: 'solve', asks: 3,
    q: 'Upon arriving at the airport, you are informed that your flight has been cancelled and that there are no other flights available because they are all booked. Contact your travel agency, discuss this situation, and suggest some possible resolutions to this predicament.',
    ko: '공항에 도착해서 당신의 항공편이 취소되었고 다른 항공편들도 모두 예약이 되어서 이용이 불가능하다는 사실을 알게 되었습니다. 여행사에 연락을 해서 상황을 설명하고 이 문제(곤경)를 해결하기 위한 몇 가지 해결책을 제안하세요.',
    open: 'Hello, this is Jeongjae Lee. I booked a flight to Bangkok through your agency, and I am calling from the airport because something has gone wrong this morning.',
    body: ['the situation — "The airline cancelled my flight about an hour ago, and the desk told me that every other flight to Bangkok today is fully booked. I have a meeting tomorrow afternoon, so I cannot wait two or three days for the next seat."', 'the first option — "The first thing I would like you to check is whether you can move me to another airline today, even if it means one connection in Hong Kong or Taipei. I am willing to pay a reasonable difference in the fare if that is what it takes."', 'the other options — "If no seat is available today, could you book me on the first flight tomorrow morning and arrange a hotel near the airport for tonight? And if even that is full, I would like a refund for the cancelled flight and help renting a car, because the drive from here is about five hours."'],  // eslint-disable-line
    close: 'I am sitting near gate twelve with my ticket and my passport, so please call me back as soon as you have checked. Thank you for helping me with this.',
    voc: ['my flight has been cancelled', 'fully booked', 'one connection', 'the difference in the fare', 'a refund for the cancelled flight'],
    il: 'Hello, my flight to Bangkok was cancelled. The airline says all the other flights today are full. I have a meeting tomorrow. Can you find me another flight? Can you book a hotel? Can I get my money back?',
    im: 'Hello, my flight to Bangkok was cancelled this morning and the airline says every other flight today is fully booked. I have a meeting tomorrow afternoon, so I need to leave today or early tomorrow. Can you move me to another airline today, even with a connection? If that is not possible, can you book the first flight tomorrow and a hotel near the airport, and if nothing works, can I get a refund?',
    ih: 'I would rather pay a little more for a seat on another airline today than miss tomorrow\'s meeting, so please check that first and tell me what the difference would cost before you book anything.',
    mis: ['상황 설명 → 대안 2~3개 → 요청 순서 지키기', '항공사·목적지·시각 같은 구체 정보 없이 "취소됐어요"만 말하지 않기'] },

  /* 11번 — MP3 플레이어를 사기 전에, 그 기기를 쓰는 친구에게 전화해 묻기 */
  { id: 'rp332', cat: 'roleplay', topic: 'music', fn: '롤플레이', sub: 'ask', asks: 4,
    q: 'I\'d like to give you a situation and ask you to act it out. You would like to buy an MP3 player. Call your friend and ask about the MP3 player he or she is using. Ask three or four questions that will help you decide whether you want to buy the product your friend is using.',
    ko: '상황을 하나 드릴게요. MP3 플레이어를 사려고 합니다. 친구에게 전화해 그 사람이 쓰고 있는 MP3 플레이어에 대해 물어보세요. 그 친구가 쓰는 제품을 살지 결정하는 데 도움이 될 질문을 3~4가지 해 보세요.',
    open: 'Hey, it is me. I have been thinking about buying an MP3 player for the bus, and you have had yours for a while, so I want to ask you a few things before I spend the money.',
    body: ['which one and why — "First, which one did you buy, and why did you pick it over the others? I only need something small for the bus, so I do not want to pay for features I will never use."', 'songs and battery — "Second, how many songs can it hold, and how long does the battery really last? The number on the box is always better than real life."', 'price and files — "Last, how much did you pay, and where did you buy it? And is it easy to put my own files on it from a computer, or do I have to buy the songs from a site?"'],  // eslint-disable-line
    close: 'That helps a lot. I will go and look at the same model this weekend, and if I buy it, dinner is on me. Thanks.',
    voc: ['which one did you buy', 'how many songs can it hold', 'the battery really last', 'put my own files on it', 'the same model'],
    il: 'Hey, I want to buy an MP3 player. Which one did you buy? How much was it? How many songs can it hold? Where did you buy it?',
    im: 'Hey, I want to buy an MP3 player like yours. Which model did you buy, and why did you choose it? How many songs can it hold, and how long does the battery last? How much was it, and where did you buy it? Is it easy to put my own songs on it?',
    ih: 'Before I buy the same one, tell me what you would change about yours, because that is the part the reviews never mention.',
    mis: ['질문 3~4개를 만들고 "아 그렇구나" 같은 리액션으로 이어 가기', '친구에게 거는 전화인데 매장 직원에게 묻는 말투(How much are they)로 말하기'] },

  /* 12번 — 빌린 친구의 MP3 플레이어를 망가뜨려, 친구에게 상황 설명 + 대안 제시 */
  { id: 'rp333', cat: 'roleplay', topic: 'music', fn: '롤플레이', sub: 'solve', asks: 3,
    q: 'I\'m sorry, but there is a problem I need you to resolve. You have borrowed your friend\'s MP3 player but broke it by accident. Call your friend and explain the situation. Give two or three alternatives that will help solve the situation.',
    ko: '죄송하지만 해결해야 할 문제가 있습니다. 친구의 MP3 플레이어를 빌렸는데 실수로 망가뜨렸습니다. 친구에게 전화해 상황을 설명하고, 문제를 해결할 대안을 2~3가지 제시해 보세요.',
    open: 'Hey, it is me. I have to tell you something about your MP3 player, and I would rather say it on the phone than send it in a text.',
    body: ['what happened — "I had it in my jacket pocket on the bus yesterday, and when I stood up it fell out and hit the floor. The screen is cracked and it will not turn on now. The outside still looks fine, but nothing happens when I press the button."', 'the first option — "The first thing I want to do is take it to the repair shop near the station and ask what it would cost. If it can be fixed, I will pay for it and bring it back to you this week."', 'the other options — "If the repair costs more than the player is worth, I will buy you a new one, the same model if I can still find it, and you can keep the old one for parts. And if you need a player before the weekend, take mine until this is sorted out."'],  // eslint-disable-line
    close: 'I know it was my fault, and I am not going to pretend it just stopped working on its own. Tell me which of those you prefer and I will do it.',
    voc: ['the screen is cracked', 'it will not turn on', 'the repair shop near the station', 'more than the player is worth', 'until this is sorted out'],
    il: 'Hey, I have a problem. I broke your MP3 player. I am very sorry. It fell on the bus. Can I repair it for you? Or can I buy you a new one?',
    im: 'Hey, I am really sorry, but I broke your MP3 player. It fell out of my pocket on the bus, and now the screen is cracked and it will not turn on. I want to take it to a repair shop and pay for it. If the repair is too expensive, I will buy you a new one. Tell me what you prefer.',
    ih: 'I would rather pay for the repair than hand you cash, because the point is that you get your player back, not that I get out of it cheaply.',
    mis: ['상황 설명 → 대안 2~3개 → 상대 선택 요청 순서', '사과만 하고 구체적인 대안(수리·새것·내 것 빌려주기)을 빼먹기'] },

  /* 13번 — 기기·가전이 고장 나서 겪은 일 (상황이 끝난 뒤 이어지는 경험 문항) */
  { id: 'rp334', cat: 'roleplay', topic: 'appliance', fn: '롤플레이', sub: 'exp', asks: 0,
    q: 'That\'s the end of the situation. Have you ever been in a situation where you had some equipment that broke or was not working properly? What was the problem, and how did you solve it? Provide as many details as possible.',
    ko: '상황은 여기까지입니다. 장비나 가전이 고장 나거나 제대로 작동하지 않아 곤란했던 적이 있나요? 무엇이 문제였고, 어떻게 해결했나요? 가능한 한 자세히 말해 주세요.',
    open: 'Yes, this happened with our washing machine last winter, and it turned a quiet Sunday morning into a small disaster.',
    body: ['the problem — "The machine stopped in the middle of a cycle with the drum full of water. The display showed an error code, and the door would not open. I unplugged it, plugged it back in, and ran the drain cycle twice, but the water stayed where it was."', 'what I tried first — "I put every towel we own around the base and pulled the machine away from the wall, and I found that the drain hose was bent under it. I straightened the hose, which helped a little, but the water still would not go out."', 'how it ended — "On Monday I called the service center, and a technician came on Wednesday. The drain pump was dead. He replaced it, showed me a piece of a sock stuck inside the old one, and charged about eighty thousand won for the part and the visit. He was at the door for twenty minutes."'],  // eslint-disable-line
    close: 'The repair was cheap for a washing machine and expensive for my Sunday. Since then I check my pockets before I put anything in, and I clean the drain filter once a month.',
    voc: ['stopped in the middle of a cycle', 'an error code', 'the drain hose was bent', 'the drain pump was dead', 'charged about eighty thousand won'],
    il: 'Yes, my washing machine broke last winter. It stopped with water inside. I tried to fix it, but I could not. I called a repairman. He changed a part, and it worked again. I paid about eighty thousand won.',
    im: 'Yes, last winter my washing machine stopped in the middle of a cycle with water inside, and the door would not open. I checked the hose and ran the drain cycle again, but the water stayed. On Monday I called the service center, and a technician came on Wednesday. The drain pump was broken, so he replaced it. It cost about eighty thousand won.',
    ih: 'What I remember is not the repair but the two days without a machine: a family of three makes a surprising amount of laundry, and every towel in the house was wet by Sunday night.',
    mis: ['문제 → 내가 해 본 것 → 해결 순서로 말하기', '기기 이름만 말하고 증상(물이 안 빠짐·문이 안 열림)을 빼먹기'] }

);
