import { Fragment } from 'react';
import { useT, type Lang } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { GoldButton } from '../components/Modal';

/** [heading, paragraphs]; words inside **…** are highlighted in red. */
type Section = [string, string[]];

const CONTENT: Record<Lang, Section[]> = {
  uz: [
    ["O'YINCHILAR:", ["2, 3 yoki 4 kishi, yoki **2 × 2** juftlik (sheriklar qarama-qarshi o'tiradi, ochkolari qo'shiladi). Siz pastdasiz, qolganlar — kompyuter."]],
    ["O'YIN MAQSADI:", ["Vzyatkalarda imkon qadar ko'p ochko yig'ing. Raund oxirida kam ochko olganlar **jarima ballari** oladi. **12 jarima**ga (o'yin yaratishda **24** ham tanlash mumkin) yetgan o'yindan chiqadi, oxirida qolgan — g'olib."]],
    ['KOLODA:', ['36 karta. Kuchi: 6, 7, 8, 9, V, D, K, **10**, T — o\'nlik korol va damadan kuchli!', 'Ochkolar: Tuz **11**, O\'nlik **10**, Korol 4, Dama 3, Valet 2, qolganlari 0. Jami **120**.']],
    ['TARQATISH VA KOZIR:', ["Har kimga 4 tadan karta. Keyingi karta ochilib **kozir**ni belgilaydi va koloda ostiga qo'yiladi. Har raundda kozir yangidan aniqlanadi.", "**Kozir almashishi** (rejim): kozir karta ostida yana bitta **yopiq karta** yotadi. U **eng oxirida** olinadi va ochiladi — uning guli **yangi kozir** bo'ladi."]],
    ['YURISH:', ["Yuruvchi **bir mastdagi** 1–4 kartani yuradi. Keyingi o'yinchi **aynan shuncha** karta qo'yadi: yo hammasini **uradi** (shu mastning kattarog'i yoki kozir bilan), yo yopiq **tashlaydi**.", "3–4 kishida stol ustidagi eng kuchli to'plamni urish kerak. **Oxirgi urgan** vzyatkani oladi, hech kim urmasa — yuruvchi."]],
    ["TO'LDIRISH:", ["Vzyatkadan keyin, uni olgandan boshlab, hamma qo'lini **4 tagacha** to'ldiradi. Koloda tugagach, kartalar tugaguncha o'ynaladi.", "Keyingi raundni oldingi raundning **oxirgi vzyatkasini olgan** o'yinchi boshlaydi."]],
    ['BURA:', ["**Bura** — qo'ldagi **4 ta kartaning hammasi kozir**. Boshqa hech narsa Bura emas (masalan, 3–4 ta tuz ham).", "Bura egasi **navbatdan tashqari** 4 kartani birga yuradi. Qolganlar ham 4 karta bilan javob beradi — butun qo'l o'zi tanlanadi."]],
    ['JARIMA BALLARI:', ["**2 kishi va 2×2:** 60+ ochko — **0**, 40–59 — **2**, 1–39 — **4**, 0 — **6**.", "**3 kishi:** 40+ — **0**, 30–39 — **2**, 1–29 — **4**, 0 — **6**.", "**4 kishi:** 30+ — **0**, 20–29 — **2**, 1–19 — **4**, 0 — **6**.", "Kimdir chiqib ketsa, qolganlar soniga mos jadval ishlaydi."]],
    ['BOSHQARUV:', ["Kartani bosing — yurishda shu guldagi kartalar **birga** tanlanadi, ortiqchasini bosib tushiring. Keyin kartani **stolga sudrang** yoki **stol markazini** bosing.", "Javobda ura oladigan kartalar **ko'tarilib, yorug'** bo'ladi. Tanlangan kartalar ura olsa — **uriladi**, aks holda — **yopiq tashlanadi**.", "**Bura** (4 kozir) chiqsa, kartalar o'zi tanlanadi — stolga tashlang."]],
  ],
  ru: [
    ['ИГРОКИ:', ['2, 3 или 4 человека, либо **2 × 2** пары (партнёры сидят напротив, очки складываются). Вы внизу, остальные — компьютер.']],
    ['ЦЕЛЬ ИГРЫ:', ['Набирайте во взятках как можно больше очков. В конце раунда отстающие получают **штрафные очки**. Набравший **12 штрафных** (при создании игры можно выбрать **24**) выбывает, оставшийся последним — победитель.']],
    ['КОЛОДА:', ['36 карт. Старшинство: 6, 7, 8, 9, В, Д, К, **10**, Т — десятка старше короля и дамы!', 'Очки: туз **11**, десятка **10**, король 4, дама 3, валет 2, остальные 0. Всего **120**.']],
    ['СДАЧА И КОЗЫРЬ:', ['Каждому по 4 карты. Следующая карта открывается — это **козырь**, она кладётся под колоду. В каждом раунде козырь новый.', '**Смена козыря** (режим): под козырной картой лежит ещё одна **закрытая карта**. Её берут **последней** и открывают — её масть становится **новым козырем**.']],
    ['ХОД:', ['Ходящий кладёт 1–4 карты **одной масти**. Следующий кладёт **столько же**: либо **бьёт** все (старшей картой масти или козырем), либо **сбрасывает** рубашкой вверх.', 'Втроём и вчетвером бьют самый сильный набор на столе. Взятку берёт **последний побивший**, если никто не побил — ходивший.']],
    ['ДОБОР:', ['После взятки, начиная с взявшего, все добирают до **четырёх** карт. Когда колода кончится, играют до последней карты.', 'Следующий раунд начинает тот, кто взял **последнюю взятку** прошлого раунда.']],
    ['БУРА:', ['**Бура** — **все 4 карты** в руке **козыри**. Больше ничего Бурой не считается (даже 3–4 туза).', 'Владелец Буры ходит **вне очереди** всеми 4 картами. Остальные отвечают тоже 4 картами — вся рука выбирается сама.']],
    ['ШТРАФНЫЕ ОЧКИ:', ['**Вдвоём и 2×2:** 60+ очков — **0**, 40–59 — **2**, 1–39 — **4**, 0 — **6**.', '**Втроём:** 40+ — **0**, 30–39 — **2**, 1–29 — **4**, 0 — **6**.', '**Вчетвером:** 30+ — **0**, 20–29 — **2**, 1–19 — **4**, 0 — **6**.', 'Если кто-то выбыл, действует таблица для оставшихся.']],
    ['УПРАВЛЕНИЕ:', ['Нажмите на карту — при ходе выделятся **все** карты этой масти, лишние снимите нажатием. Затем **перетащите** карту на стол или нажмите на **центр стола**.', 'При ответе карты, которые могут бить, **приподняты и подсвечены**. Если выбранные карты бьют — они **бьют**, иначе — **сбрасываются** рубашкой вверх.', 'Если у вас **Бура** (4 козыря), карты выберутся сами — бросайте на стол.']],
  ],
  en: [
    ['PLAYERS:', ['2, 3 or 4 players, or **2 × 2** teams (partners sit opposite and add up their points). You are at the bottom, the rest are the computer.']],
    ['GOAL:', ['Take as many points in tricks as you can. At the end of a round the others get **penalty points**. Reach **12 penalties** (or **24**, chosen when you create the game) and you are out; the last one left wins.']],
    ['DECK:', ['36 cards. Order: 6, 7, 8, 9, J, Q, K, **10**, A — the ten beats the king and queen!', 'Points: ace **11**, ten **10**, king 4, queen 3, jack 2, others 0. **120** in total.']],
    ['DEAL AND TRUMP:', ['Everyone gets 4 cards. The next card is turned up — it sets **trumps** and goes under the deck. Each round has a new trump.', '**Trump change** (mode): one more **face-down card** lies under the trump card. It is drawn **last** and turned up — its suit becomes the **new trump**.']],
    ['PLAYING:', ['The leader plays 1–4 cards of **one suit**. The next player plays **the same number**: either **beats** them all (a higher card of the suit or a trump) or **throws** cards face down.', 'With 3–4 players you beat the strongest set on the table. The **last to beat** takes the trick; if nobody beats, the leader takes it.']],
    ['DRAWING:', ['After a trick, starting with its winner, everyone draws back up to **four**. When the deck is gone, play goes on to the last card.', 'Whoever took the **last trick** of a round leads the next round.']],
    ['BURA:', ['**Bura** — **all 4 cards** in hand are **trumps**. Nothing else is a Bura (not even 3–4 aces).', 'Its owner leads all 4 cards **out of turn**. The others answer with 4 cards too — the whole hand is picked for you.']],
    ['PENALTY POINTS:', ['**2 players and 2×2:** 60+ points — **0**, 40–59 — **2**, 1–39 — **4**, 0 — **6**.', '**3 players:** 40+ — **0**, 30–39 — **2**, 1–29 — **4**, 0 — **6**.', '**4 players:** 30+ — **0**, 20–29 — **2**, 1–19 — **4**, 0 — **6**.', 'When someone is out, the table for the players left applies.']],
    ['CONTROLS:', ['Tap a card — when leading, **all** cards of that suit are picked; tap extra ones to drop them. Then **drag** a card onto the table or tap the **middle of the table**.', 'When answering, cards that can beat are **raised and lit**. If the chosen cards can beat, they **beat**; otherwise they are **thrown** face down.', 'Holding a **Bura** (4 trumps)? The cards are picked for you — throw them on the table.']],
  ],
};

function Rich({ text }: { text: string }) {
  const parts = text.split('**');
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <strong key={i} className="font-black text-[#ff6b6b] [text-shadow:0_1px_2px_rgba(0,0,0,0.45)]">
            {p}
          </strong>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

export function RulesScreen() {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const setScreen = useGame((s) => s.setScreen);
  return (
    <div className="fixed inset-0 flex flex-col bg-[#1565c0] text-white">
      <div className="pt-safe min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        <div className="mx-auto max-w-[560px] space-y-4">
          {CONTENT[lang].map(([title, paras]) => (
            <section key={title}>
              <h2 className="mb-1 text-[17px] font-black tracking-wide text-[#f5e04a]">{title}</h2>
              {paras.map((p, i) => (
                <p key={i} className="mb-1.5 text-[16px] leading-snug">
                  <Rich text={p} />
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
      <div className="pb-safe flex shrink-0 justify-center bg-[#0f4f9c] px-4 pt-3">
        <GoldButton className="min-w-[180px]" onClick={() => setScreen('home')}>
          {t('back')}
        </GoldButton>
      </div>
    </div>
  );
}
