import { Fragment } from 'react';
import { useT } from '../../i18n';
import { RULES_TEXT } from '../rulesText';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { GoldButton } from '../components/Modal';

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
          {RULES_TEXT[lang].map(([title, paras]) => (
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
