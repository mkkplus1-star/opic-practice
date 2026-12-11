/* ============================================================
   롤플레이 기출 1문항 — 해외여행 12번(항공편 취소)
   ------------------------------------------------------------
   2026-12-12 사용자 지시: 실제 시험에서 나온 롤플레이 3문항 세트
   (여행사 여행 문의 → 항공편 취소 → 비슷한 경험)를 반영.
   발문(q)은 사용자가 준 네이버 블로그 글에 실린 영어 문장 그대로이고,
   한국어(ko)도 그 글의 해석을 그대로 옮겼다. 답변(open·body·close·
   voc·il·im·ih·mis)은 이 저장소의 다른 문항과 같은 형식으로 새로 썼다.
   (블로그에 실린 강사의 모범 답안 문장은 쓰지 않았다.)

   출처: https://m.blog.naver.com/sampi52/221625046549
         OPIc Master 윤석환, 2019-08-22, 「OPIc IM2 IM3 롤플레이
         오픽스크립트 만들기 (서베이 해외여행 기출문제)」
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
    mis: ['상황 설명 → 대안 2~3개 → 요청 순서 지키기', '항공사·목적지·시각 같은 구체 정보 없이 "취소됐어요"만 말하지 않기'] }

);
