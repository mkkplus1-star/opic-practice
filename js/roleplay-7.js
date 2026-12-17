/* ============================================================
   롤플레이 기출 3문항 — 입사 후 사원증(ID 카드) 11·12·13번
   ------------------------------------------------------------
   2026-08-28 실제 응시(난이도 6-6, AL)의 11~13번을 응시자가 그대로
   다시 들려준 자료에서 가져왔다. 발문(q)은 그 영상·글에 나온 영어
   문장을 그대로 쓴다.

     · 영상: 연수연, 2026-09-25, 「이렇게 짧아도 AL 나옵니다.
       오픽 AL 실제 답변 (최신 2026 ver.)」 (18:46, 실제 시험 재현)
       https://www.youtube.com/watch?v=W7ZWwlbmXPo
       - 11번 "You started work at a company and you need a new ID
         card. Ask questions about it."
       - 12번 "Something's wrong with your ID card. Explain the
         situation in detail and suggest ways to fix the card."
       - 13번 "Share an experience when you had a problem with your
         ID card."
     · 같은 시험의 후기·답변 정리본: 연수연, 2026-09-25, 네이버 블로그
       https://m.blog.naver.com/sophia4902/224422703606
       (서베이: 일 경험 없음/학생 아님, 난이도 6-6, 2026-08-28 응시)

   답변(open·body·close·voc·il·im·ih·mis)은 이 저장소 형식대로 새로 썼다.
   영상에 실린 응시자 답변 문장은 쓰지 않았다.
   ============================================================ */
QDB.push(

  /* 11번 — 입사 후 새 사원증, 전화로 질문하기 */
  { id: 'rp340', cat: 'roleplay', topic: 'work', fn: '롤플레이', sub: 'ask', asks: 4,
    q: 'You started work at a company and you need a new ID card. Ask questions about it.',
    ko: '회사에 입사했는데 새 사원증(ID 카드)이 필요합니다. 전화로 관련 질문을 몇 가지 해 보세요.',
    open: 'Hello, this is Jeongjae Lee. I am starting work next Monday, and the HR team told me to call this number about my ID card.',
    body: ['how long it takes — "The first thing I need to know is how long it takes to make the card, because I start on Monday and I have to enter the building from the first morning. Is there anything I should send you in advance, like a photo or a copy of my contract?"', 'where to pick it up — "Second, do I have to come to the office to collect it, or can it be delivered to my home? I live about forty minutes away, so either is fine, but I would like to know which one to plan for."', 'the cost and the first day — "And is there a fee for the card or for the delivery? I would also like to know what I should do if the card does not open the gate on my first day, so that I am not stuck at the entrance with twenty people behind me."'],
    close: 'That answers everything I needed. Please send me a message when the card is ready, and thank you for helping me before my first day.',
    voc: ['starting work next Monday', 'how long it takes to make the card', 'send a photo in advance', 'come to the office to collect it', 'stuck at the entrance'],
    il: 'Hello, I start work next Monday. I need a new ID card. How long does it take? Can you send it to my home? Is it free? What can I do on Monday if it is not ready? Thank you.',
    im: 'Hello, I am starting work next Monday and I need a new ID card. First, how long does it take to make the card? Second, can I pick it up at the office, or can you send it to my home? Third, is there a fee? And what should I do if the card does not open the door on my first day?',
    ih: 'I would rather send everything you need today than find out on Monday morning that the card is not ready, so tell me what you need from me and I will send it right away.',
    mis: ['질문 3~4개를 만들고 각 질문 뒤에 짧은 리액션을 붙이기', '카드 이야기만 하고 첫 출근 날짜·건물 출입 같은 상황 정보를 빼기'] },

  /* 12번 — 사원증 이름 오타, 상황 설명 + 대안 제시 */
  { id: 'rp341', cat: 'roleplay', topic: 'work', fn: '롤플레이', sub: 'solve', asks: 3,
    q: 'Something\'s wrong with your ID card. Explain the situation in detail and suggest ways to fix the card.',
    ko: '사원증에 문제가 생겼습니다. 상황을 자세히 설명하고, 카드를 해결할 방법을 제안해 보세요.',
    open: 'Good morning, this is Jeongjae Lee from the process engineering team. I picked up my new ID card yesterday, and there is a problem with it.',
    body: ['the problem — "My name is spelled wrong on the card. It says Jeong-Jea instead of Jeongjae, so the last letter is missing. The photo and the employee number are correct, and the card opens the parking gate but not the door to our floor."', 'the first option — "The simplest fix is to print a new card with the correct spelling. I can come down to your office today or tomorrow, and I can bring the wrong card with me so that you can cancel it at the same time."', 'the other options — "If a new card takes a week, could you give me a temporary card or a paper pass so that I can get to my desk? And if that is not possible, could you correct the name in the system first, so that at least my emails and the door system use the right name?"'],
    close: 'I am sorry for adding work to your morning. Please tell me which option is easiest for you, and I will do that.',
    voc: ['my name is spelled wrong', 'the photo and the employee number are correct', 'cancel the wrong card', 'a temporary card or a paper pass', 'correct the name in the system'],
    il: 'Hello. I got my new ID card yesterday, but my name is wrong on the card. Can you make a new card? Can I come today? If it takes long, can I have a temporary card? Thank you.',
    im: 'Hello, I received my ID card yesterday, but my name is spelled wrong. The photo and the number are correct. The card opens the parking gate but not the door to my floor. Can you make a new card with the correct spelling? If it takes a week, can I have a temporary card? And can you fix my name in the system?',
    ih: 'What I care about most is not the plastic card but the name in the system, because every email and every door uses it, so please correct that first even if the new card takes a week.',
    mis: ['상황 설명 없이 "고쳐 주세요"만 말하기', '대안을 하나만 말하고 상대가 고를 수 있게 2~3개 제시하지 않기'] },

  /* 13번 — 사원증 때문에 겪은 일 (이어지는 경험 문항) */
  { id: 'rp342', cat: 'roleplay', topic: 'work', fn: '롤플레이', sub: 'exp', asks: 0,
    q: 'Share an experience when you had a problem with your ID card.',
    ko: '사원증 때문에 문제를 겪었던 경험을 이야기해 주세요.',
    open: 'Yes, this happened to me two years ago, and it was not the card itself but the photo that caused the problem.',
    body: ['what happened — "I had a company ID card that also worked as a debit card for the staff cafeteria. One morning it stopped working at the gate, and the security guard told me it had been deactivated because my contract had been renewed and the system had made a new card."', 'how I found out — "I had left the old card in my jacket and never picked up the new one from the mail room, so for two days I signed a paper at the gate every morning and paid for lunch in cash."', 'how it ended — "On the third day I went to the admin office, and the woman there found my new card in a drawer with eleven others. She cancelled the old one and gave me the new one in five minutes, and then laughed at me for two days of paper signing."'],
    close: 'Now I check the mail room once a month, which is a small habit I got from a small problem.',
    voc: ['worked as a debit card', 'the card had been deactivated', 'pick up the new card from the mail room', 'sign a paper at the gate', 'cancel the old one'],
    il: 'Yes, I had a problem with my ID card. One day it did not work at the door. I did not know why. I went to the office and they gave me a new card. It was in a drawer. Now it is fine.',
    im: 'Two years ago my company ID card stopped working at the gate. The guard told me it was deactivated because I got a new contract. I did not know there was a new card for me in the mail room. For two days I signed a paper at the gate and paid for lunch in cash. Then I went to the office and they found the new card.',
    ih: 'The card was fine; the problem was that nobody tells you a new card exists, so I learned to check the mail room before I decide that the system is broken.',
    mis: ['카드 문제 → 원인 → 해결 순서로 말하기', '경험 문항인데 현재 시제로만 설명하고 끝내기'] }
);
