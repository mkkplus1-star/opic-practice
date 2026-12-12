/* ============================================================
   2026-12-12 보강 — 병원 · 치과 · 공원 · 주택(housing) 기출 5문항
              + 카페 (사람들이 카페에서 하는 일) 1문항
   ------------------------------------------------------------
   사용자 지시 두 건으로 넣은 문항이다.
     ① "오픽 시험에 병원이나 치과 방문 질문, 공원 관련 질문도 있었다"
     ② 이니오픽 티스토리(https://innieworld.tistory.com/m/4)를 보내며
        "여기 문제도 반영해줘"

   발문(q)의 영어 문장은 아래 출처에 실린 문장을 그대로 쓴다.
   출처가 한국어로만 정리한 문항(hp04·hp05)은 그 주제·유형을
   OPIc 발문 형식으로 옮기고 source_type 을 review_ko 로 남겼다.

   · pk08  공원 최근 방문 — 오픽만수르, 2023-04-12, 「[IH/AL] 오픽 공원
           스크립트 PDF 3가지, 과거경험 묶음」
           https://mansour.tistory.com/entry/오픽-공원-스크립트-PDF-과거경험-ih-al
   · hp04  병원 묘사 — 오픽만수르, 2024-02-18, 「최근 3개월 간 나온 오픽
           기출문제 유형」의 24년 1월 난이도 3-3 Combo3 8번 '우리나라 병원 묘사'
           https://mansour.tistory.com/entry/오픽-최신-기출문제-유형-전략
   · hp05  최근 병원·치과 방문(치료 전후) — 누네띠, 2014-09-13,
           「[OPIC] 오픽 기출문제 자료 모음」의 치과 3단 콤보 2번
           https://nuneti.tistory.com/42
   · hh01  어린 시절 집과 동네 — 이니오픽, 2025-03-30, 「[오픽 기출 문제
           모음] housing 집 기출 문제 정리」 5번
   · hh02  주택 관련 뉴스·이슈 — 같은 글 16번
           https://innieworld.tistory.com/m/4

   · cf11  사람들이 카페에서 하는 일 — daebal, 2024-01-15,
           「[2024 OPIC IM2] 영포자의 오픽 후기 및 출제 질문 정리」의
           2023년 12월 4-4 실제 출제 지문 6번
           '당신의 나라 사람들은 카페에 가서 주로 무엇을 하나요?'
           https://daebal.tistory.com/14
           (후기에 한국어로만 적혀 있어 발문 영어는 OPIc 형식으로 옮기고
            source_type 을 review_ko 로 남겼다. 같은 회차 5번·7번은
            이미 있는 x5cf03·x5cf06 과 같은 문항이다.)

   답변(open·body·close·voc·il·im·ih·mis)은 이 저장소 형식대로 새로 썼다.
   ============================================================ */
QDB.push(

  { id: 'pk08', cat: 'park', topic: 'park', fn: '과거경험',
    q: "Tell me about the last time you went to a park recently. When was it? Which park did you go to? Who did you go with? What did you do there? Use as many details as possible to explain it",
    ko: "최근에 공원에 갔던 때를 말해 주세요. 언제였고, 어느 공원에 갔고, 누구와 함께 갔고, 그곳에서 무엇을 했나요? 가능한 한 많은 세부 사항으로 설명해 주세요.",
    open: "The last time I went to a park was two Saturdays ago, and it was not a special day at all. I had been sitting at a desk all week, so I simply wanted to walk outside for an hour.",
    body: ['the park — "It is the small park about ten minutes from my apartment, the one with a walking track around a pond. There is a gate on the north side, a line of cherry trees along the track, and a playground where the track bends. On a Saturday afternoon it is full of families, dogs, and people on bicycles."', 'what we did — "I went with my wife and our daughter. We walked two laps around the pond, slowly, because my daughter stopped every few steps to look at the ducks. Then she wanted the swings, so we stood at the playground for maybe twenty minutes. My wife bought two cups of coffee from a cart near the gate, and we sat on a bench and watched people pass."', 'how the day ended — "We stayed much longer than we planned, until the streetlights came on and the air turned cold. On the way home we stopped at a small shop and bought something for dinner, so the whole trip took about three hours."'],
    close: "It was an ordinary Saturday, and that is exactly why I remember it. The park is the one place where nobody in my family is looking at a screen.",
    voc: ['a walking track around a pond', 'two laps around the pond', 'a cart near the gate', 'until the streetlights came on', 'an ordinary Saturday'],
    il: "Last Saturday I went to a small park near my home. I went with my family. We walked around the pond and my daughter played on the swings. We drank coffee and went home. It was a nice day.",
    im: "The last time I went to a park was two Saturdays ago. I went to the small park near my apartment with my wife and my daughter. We walked two laps around the pond and my daughter played on the swings. We bought coffee from a cart and sat on a bench. We stayed until the lights came on, and then we went home.",
    ih: "What stays with me is not the park itself but how long we stayed without doing anything in particular, which almost never happens on a weekend.",
    mis: ['언제·누구와·무엇을 했는지 시간 순서로 이어 가기', '장소 소개만 하고 그날 있었던 장면을 빠뜨리기'] },

  { id: 'hp04', cat: 'health', topic: 'health', fn: '묘사',
    q: "Tell me about the hospital or clinic you usually go to. What does it look like inside, and what are the doctors and nurses like? Please describe it in detail.",
    ko: "보통 다니는 병원이나 의원에 대해 말해 주세요. 안은 어떻게 생겼고, 의사와 간호사는 어떤가요? 자세히 묘사해 주세요.",
    open: "I go to a small internal medicine clinic on the second floor of a medical building near the subway station, and I have been going there for about four years.",
    body: ['inside — "The building is old but the clinic is bright. There is a reception desk on the left as you enter, a row of chairs along the window, and a screen on the wall that shows waiting numbers. Behind the desk a corridor leads to four treatment rooms, and each door has a paper sign with the doctor\'s name. The first floor of the building is a pharmacy, so I can pick up medicine on my way out."', 'the staff — "The doctor is a man in his fifties who speaks slowly and draws a small diagram on the back of the prescription sheet when he explains something. The nurses at the desk are the ones who really run the place: they measure blood pressure, take the payment, and tell you which room to wait in front of. They are quick and not very warm, but they never make a mistake."', 'why I keep going — "The clinic is not modern and the waiting area is small, but my records have been there since 2022. The doctor remembers that I had the same problem two winters ago, so I do not have to explain my history from the beginning every time."'],
    close: "It is not a fancy hospital, but I know exactly what happens from the front door to the pharmacy downstairs, and that is worth more to me than a new building.",
    voc: ['a medical building', 'a screen with waiting numbers', 'measure blood pressure', 'the back of the prescription sheet', 'my records have been there'],
    il: "I go to a small clinic near the subway station. It is on the second floor. Inside, there is a desk and some chairs. The doctor is kind and the nurses are busy. I go there when I have a cold.",
    im: "I go to a small clinic near the subway station. It is on the second floor of an old building. Inside, there is a desk, a row of chairs, and a screen with waiting numbers. The doctor speaks slowly and explains things well. The nurses take my blood pressure and tell me where to wait. The pharmacy is on the first floor, so it is very easy.",
    ih: "The reason I stay with this clinic is not the building but the record: the doctor already knows what happened two winters ago, so the visit starts from the second question instead of the first.",
    mis: ['병원 건물만 묘사하고 의사·간호사 묘사를 빼기', 'inside와 staff를 한 문단에 뭉쳐서 말하기'] },

  { id: 'hp05', cat: 'health', topic: 'health', fn: '과거경험',
    q: "Have you been to a hospital or a dentist recently? If so, tell me everything that happened from before the treatment to after it.",
    ko: "최근에 병원이나 치과에 간 적이 있나요? 있다면 진료를 받기 전부터 받은 뒤까지 있었던 일을 전반적으로 말해 주세요.",
    open: "Yes, I went to the dentist in October, because a filling on my lower right tooth had cracked and I could feel the sharp edge with my tongue every time I ate.",
    body: ['before the treatment — "I called the clinic on a Monday morning and they gave me a slot on Wednesday at seven in the evening. I arrived fifteen minutes early, wrote my name on a form, and sat in the waiting room with a magazine I did not read. An assistant took an X-ray of the tooth and asked whether the tooth hurt when I drank something cold. It did."', 'during the treatment — "The dentist explained that the old filling had to come out and a new one put in. She gave me two injections, waited about five minutes for the area to go numb, and then drilled out the old filling. It took around thirty minutes. The only strange part was the smell and the sound, not the pain."', 'after the treatment — "For about three hours my mouth was still numb, so I could not drink properly and I kept biting my cheek by accident. I had soup for dinner. The clinic sent me a text the next morning to ask how the tooth felt, and I did not need a painkiller after the first night."'],
    close: "The visit itself was far less frightening than the two days I spent worrying about it, which is a lesson I seem to learn again every time.",
    voc: ['a filling had cracked', 'take an X-ray of the tooth', 'the area went numb', 'drill out the old filling', 'sent me a text the next morning'],
    il: "Yes, I went to the dentist last month. One of my teeth was broken. I called the clinic and made an appointment. The dentist fixed my tooth. It did not hurt much. I went home and ate soup.",
    im: "Yes, I went to the dentist in October because my tooth was cracked. I called on Monday and got an appointment for Wednesday evening. They took an X-ray, and the dentist gave me an injection and fixed the tooth. It took about thirty minutes. After that my mouth was numb, so I ate soup at home.",
    ih: "The part I remember is the waiting, not the treatment: two days of imagining the drill was much worse than thirty minutes in the chair.",
    mis: ['치료 전·중·후를 구분하지 않고 한 덩어리로 말하기', '병원 이름·비용만 말하고 내가 겪은 일을 빼기'] },

  { id: 'hh01', cat: 'home', topic: 'home', fn: '묘사',
    q: "Tell me about a house or apartment where you grew up. What did your home and the surrounding area look like when you were younger?",
    ko: "어린 시절 살던 집이나 아파트에 대해 말해 주세요. 그때 집과 주변 지역은 어떻게 생겼나요?",
    open: "I grew up in an old apartment complex at the edge of the city, in a five-story building without an elevator, and we lived on the fourth floor.",
    body: ['the home — "The apartment had two small bedrooms, a living room with a brown floor, and a balcony where my mother kept boxes and flower pots. The kitchen was narrow enough that only one person could stand in it, and in winter the windows were covered with plastic sheets to keep the cold out."', 'the surrounding area — "The complex had twelve buildings of the same shape, so visitors always got lost. In the middle there was a small playground with a slide and two benches, and behind the buildings a hill with a path that led to the elementary school. At the front gate there was a market street with a bakery, a fruit shop, and a bus stop where the number 7 bus came every ten minutes."', 'what I remember most — "Every evening around six the whole complex smelled of cooking, because everyone cooked at the same time. I could tell which floor was having fish by the smell in the stairwell."'],
    close: "The building was torn down a few years ago and a taller one stands there now, but when I think of home I still see that brown floor and the number 7 bus.",
    voc: ['a five-story building without an elevator', 'the balcony', 'a hill behind the buildings', 'the front gate', 'the stairwell'],
    il: "I grew up in an old apartment. It was on the fourth floor and there was no elevator. The apartment was small. There was a playground and a small market near my home. I went to school by bus.",
    im: "I grew up in an old apartment complex. Our building had five floors and no elevator, and we lived on the fourth floor. The apartment had two bedrooms and a small kitchen. In the middle of the complex there was a playground, and behind it there was a hill with a path to my school. Near the front gate there was a market and a bus stop.",
    ih: "What I remember most is not the apartment itself but the routine around it: the smell of everyone cooking at six, and the same bus arriving every ten minutes.",
    mis: ['집 구조와 동네를 구분해 묘사하기', '어린 시절 이야기인데 현재 시제로만 말하기'] },

  { id: 'hh02', cat: 'home', topic: 'home', fn: '이슈',
    q: "Tell me about what people in your country discuss when it comes to housing. Talk about a news story you remember about homes.",
    ko: "사람들이 주거에 관해 어떤 이야기를 하는지 말해 주세요. 집에 관한 기억에 남는 뉴스 이야기도 해 주세요.",
    open: "Housing is one of the two or three topics that come up at every family dinner in Korea, and most of the conversation is about price.",
    body: ['what people talk about — "The first subject is always apartment prices in Seoul, because a small apartment in a good school district costs more than most people will earn in a lifetime. The second is jeonse, the deposit system we use instead of monthly rent. When interest rates went up, the deposit went down and many tenants could not get their money back, so people now talk about whether jeonse is still safe."', 'a news story I remember — "The story I remember best is from 2023, when a number of jeonse fraud cases came out. A man had bought dozens of cheap houses in the outskirts of the city, rented them to young people with fake documents, and then disappeared with the deposits. Some of the tenants lost everything, and the government had to set up a special support program. I remember watching a young couple on the news who had saved for eight years."', 'why it matters to me — "I do not own an apartment, so this is not a story about other people. It changed how I read a contract and how I check the owner of a building before I pay a deposit."'],
    close: "Housing is not a hobby topic in Korea. It is the largest number most people will ever deal with, and one bad contract can erase years of saving.",
    voc: ['a good school district', 'the jeonse deposit system', 'tenants could not get their money back', 'jeonse fraud cases', 'check the owner of a building'],
    il: "In Korea, people talk about house prices a lot. Apartments in Seoul are very expensive. We also have jeonse, a deposit system. These days people worry about jeonse because of fraud. I saw a news story about young people who lost their money.",
    im: "In Korea, people talk about housing all the time. The first topic is apartment prices in Seoul, and the second is jeonse, the deposit system. When interest rates went up, many people could not get their deposit back. I remember a news story about jeonse fraud in 2023. A man took deposits from young people and disappeared. Some of them lost everything.",
    ih: "The story changed how I read a contract, because I realised that the risk is not the apartment but the person who owns it.",
    mis: ['주제(가격·전세)와 뉴스 사례를 구분해 말하기', '뉴스 사례를 남의 일처럼만 말하고 내 생활과 연결하지 않기'] },

  { id: 'cf11', cat: 'cafe', topic: 'cafe', fn: '습관/루틴',
    q: "Tell me about what people in your country usually do at cafes. Who do they go with, when do they go, and what do they do there? Please give me as many details as possible.",
    ko: "우리나라 사람들이 카페에서 보통 무엇을 하는지 말해 주세요. 누구와 가고, 언제 가며, 그곳에서 무엇을 하나요? 가능한 한 자세히 말해 주세요.",
    open: "Cafes in Korea are used for almost everything except drinking coffee quickly, and that is the first thing visitors notice.",
    body: ['who goes and when — "On weekday mornings the tables are full of people with laptops: students who have an exam coming, freelancers, and office workers who would rather not sit in the office that day. In the afternoon it is mothers with small children and friends who meet once every few months. On weekends the same cafe is full of couples and families, and you wait ten minutes for a table."', 'what they do there — "Most people order one drink and stay for two or three hours, which is why the seat matters more than the coffee. Students spread books and notes over the whole table, office workers take calls quietly in a corner, and friends talk in low voices for hours. Some cafes put a sign on one row of tables that says no laptops, or a two-hour limit, because the owner needs the tables to move."', 'the small habits — "There is a photo habit too: people take pictures of the drink and the window before they touch it, and some cafes are built for exactly that. And when the weather is good, everyone wants the window seat, so the person who sits down first keeps it until they leave."'],
    close: "So when someone in Korea says let us meet at a cafe, it does not mean coffee. It means two hours of talking, studying, or working in a warm place with a bathroom and wi-fi.",
    voc: ['the tables are full of people with laptops', 'wait for a table', 'the seat matters more than the coffee', 'a two-hour limit', 'the window seat'],
    il: "In Korea, many people go to cafes. Students study there. People meet friends and talk. Some people work on their laptops. Most people stay a long time.",
    im: "In Korea, people use cafes for many things. On weekdays, students study there and office workers use their laptops. On weekends, friends meet and families go together. Most people order one drink and stay for two or three hours, so the seat is more important than the coffee.",
    ih: "What makes Korean cafes different is that almost nobody is there for the coffee; the drink is the price of a seat, and people stay until they have finished what they came to do.",
    mis: ['내가 카페에서 하는 일만 말하고 사람들 일반의 행동으로 넓히지 않기', '묘사(어떻게 생겼나)로 흘러가고 무엇을 하는지를 빼먹기'] }
);
