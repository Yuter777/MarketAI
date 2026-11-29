import { makeCard } from '../../engine/deck';
import type { Card, Rank, Suit } from '../../engine/types';
import { useT, type Lang } from '../../i18n';
import { useSettings } from '../../store/settings';
import { CardFace } from '../components/Card';
import { ScreenFrame } from './ScreenFrame';

const k = (s: Suit, r: Rank): Card => makeCard(s, r);

interface Section {
  title: string;
  text: string[];
  cards?: Card[][];
}

const ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((r) => k(3, r as Rank));

const CONTENT: Record<Lang, Section[]> = {
  uz: [
    { title: 'Maqsad', text: ["36 talik kolodada jami 120 ochko bor. Vzyatkalarda imkon qadar ko'p ochko yig'ing va jarima ballaridan qoching. 12 jarima balliga yetgan o'yinchi chiqib ketadi, oxirida qolgan g'olib bo'ladi."] },
    { title: 'Kartalar kuchi va ochkolari', text: ['Kichikdan kattaga: 6, 7, 8, 9, V, D, K, 10, T. Diqqat: 10 korol va damadan kuchli!', 'Ochkolar: Tuz 11, 10 — 10, Korol 4, Dama 3, Valet 2, 9–6 — 0.', "Har qanday kozir har qanday oddiy kartani uradi."], cards: [ORDER] },
    { title: 'Tarqatish va kozir', text: ['Har kimga 4 tadan karta. Keyingi karta ochiladi — u kozir mastini belgilaydi va kolodaning ostiga qo\'yiladi: uni eng oxirida kimdir oladi. Har raundda kozir yangidan aniqlanadi.'] },
    { title: 'Yurish', text: ["Yuruvchi bir mastdagi 1 dan 4 tagacha kartani yuradi. Keyingi o'yinchi aynan shuncha karta qo'yadi: yo hammasini uradi (shu mastning kattarog'i yoki kozir bilan), yo istalgan kartalarni yopiq tashlaydi.", "3–4 kishida har keyingi o'yinchi stol ustidagi eng kuchli to'plamni urishga harakat qiladi. Oxirgi urgan — vzyatkani oladi, hech kim urmasa — yuruvchi oladi. Tashlangan kartalar ham vzyatkaga qo'shiladi."], cards: [[k(3, 3), k(3, 6)], [k(3, 7), k(0, 0)]] },
    { title: "To'ldirish", text: ["Har vzyatkadan keyin, uni olgan o'yinchidan boshlab, hamma qo'lini 4 tagacha to'ldiradi. Koloda tugagach, kartalar tugaguncha o'ynaladi."] },
    { title: 'Kombinatsiyalar', text: ["Bura — 4 ta kozir. Moskva — 3 ta tuz (biri kozir tuz). Molodka — bitta oddiy mastdan 4 karta. 4 konca — 4 ta 10 yoki tuz (sozlamada yoqiladi).", "Kombinatsiyani e'lon qilgan o'yinchi navbatdan tashqari 4 kartani birga yuradi. Bir vaqtda bir nechta bo'lsa: Bura > Moskva > Molodka > 4 konca."], cards: [[k(3, 0), k(3, 4), k(3, 6), k(3, 8)]] },
    { title: 'Jarima ballari', text: ["Eng ko'p ochko to'plagan raundni yutadi. Qolganlar: 31+ ochko — 2 ball, 1–30 — 4 ball, 0 — 6 ball.", "60:60 — «tuxum»: hech kim jarima olmaydi, keyingi raundda jarimalar ikki baravar.", "Qorong'ida o'ynagan yutqazsa jarimasi ×2, yutsa raqiblarga ×2."] },
  ],
  ru: [
    { title: 'Цель', text: ['В колоде из 36 карт 120 очков. Набирайте во взятках как можно больше очков и избегайте штрафных. Набравший 12 штрафных выбывает, оставшийся последним — победитель.'] },
    { title: 'Старшинство и очки', text: ['От младшей к старшей: 6, 7, 8, 9, В, Д, К, 10, Т. Внимание: десятка старше короля и дамы!', 'Очки: туз 11, десятка 10, король 4, дама 3, валет 2, 9–6 — 0.', 'Любой козырь бьёт любую некозырную карту.'], cards: [ORDER] },
    { title: 'Сдача и козырь', text: ['Каждому по 4 карты. Следующая карта открывается — это козырь, она кладётся под колоду и достаётся последней. В каждом раунде козырь новый.'] },
    { title: 'Ход', text: ['Ходящий кладёт от 1 до 4 карт одной масти. Следующий кладёт столько же: либо бьёт все (старшей картой той же масти или козырем), либо сбрасывает любые карты рубашкой вверх.', 'Втроём и вчетвером каждый следующий старается побить самый сильный набор на столе. Взятку берёт последний побивший, если никто не побил — ходивший. Сброшенные карты идут во взятку.'], cards: [[k(3, 3), k(3, 6)], [k(3, 7), k(0, 0)]] },
    { title: 'Добор', text: ['После каждой взятки, начиная с взявшего, все добирают карты до четырёх. Когда колода кончится, играют до последней карты.'] },
    { title: 'Комбинации', text: ['Бура — 4 козыря. Москва — 3 туза, включая козырного. Молодка — 4 карты одной некозырной масти. 4 конца — 4 десятки или туза (включается в настройках).', 'Объявивший комбинацию ходит вне очереди всеми 4 картами. Если комбинации у нескольких: Бура > Москва > Молодка > 4 конца.'], cards: [[k(3, 0), k(3, 4), k(3, 6), k(3, 8)]] },
    { title: 'Штрафные очки', text: ['Набравший больше всех очков выигрывает раунд. Остальные: 31+ очков — 2 штрафных, 1–30 — 4, 0 — 6.', '60:60 — «яйца»: штрафов нет, в следующем раунде штрафы удваиваются.', 'Игравший втёмную: проиграл — штраф ×2, выиграл — соперникам ×2.'] },
  ],
  en: [
    { title: 'Goal', text: ['The 36-card deck holds 120 points. Take as many points as you can in tricks and avoid penalty points. Reach 12 penalty points and you are out; the last one left wins.'] },
    { title: 'Card order and points', text: ['Low to high: 6, 7, 8, 9, J, Q, K, 10, A. Note: the ten beats the king and queen!', 'Points: ace 11, ten 10, king 4, queen 3, jack 2, 9–6 nothing.', 'Any trump beats any plain card.'], cards: [ORDER] },
    { title: 'Deal and trump', text: ['Everyone gets 4 cards. The next card is turned up: it sets the trump suit and goes under the deck, so it is drawn last. Every round has a new trump.'] },
    { title: 'Playing', text: ['The leader plays 1 to 4 cards of one suit. The next player must play the same number: either beat them all (a higher card of the suit, or a trump) or throw any cards face down.', 'With 3–4 players each next player tries to beat the strongest set on the table. The last to beat takes the trick; if nobody beats, the leader takes it. Thrown cards go with the trick.'], cards: [[k(3, 3), k(3, 6)], [k(3, 7), k(0, 0)]] },
    { title: 'Drawing', text: ['After every trick, starting with its winner, everyone draws back up to four. When the deck is gone, play goes on until all cards are played.'] },
    { title: 'Combinations', text: ['Bura — 4 trumps. Moskva — 3 aces including the trump ace. Molodka — 4 cards of one plain suit. Four ends — four tens or aces (optional).', 'Declaring one lets you lead all four cards out of turn. If several players hold one: Bura > Moskva > Molodka > Four ends.'], cards: [[k(3, 0), k(3, 4), k(3, 6), k(3, 8)]] },
    { title: 'Penalty points', text: ['Most points wins the round. The others get: 31+ points — 2, 1–30 — 4, 0 — 6.', '60:60 is "eggs": no penalties, and next round penalties are doubled.', 'Blind play: lose and your penalty is ×2, win and opponents get ×2.'] },
  ],
};

export function RulesScreen() {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  return (
    <ScreenFrame title={t('rules')}>
      <div className="space-y-4">
        {CONTENT[lang].map((sec) => (
          <section key={sec.title}>
            <h2 className="mb-1 text-base font-bold text-amber-200">{sec.title}</h2>
            {sec.text.map((p, i) => (
              <p key={i} className="mb-1.5 text-[15px] leading-snug text-white/90">
                {p}
              </p>
            ))}
            {sec.cards && (
              <div className="mt-1 flex flex-wrap gap-4">
                {sec.cards.map((row, i) => (
                  <div key={i} className="flex">
                    {row.map((c, j) => (
                      <div key={c} style={{ marginLeft: j === 0 ? 0 : -14 }} className="drop-shadow">
                        <CardFace card={c} width={42} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </ScreenFrame>
  );
}
