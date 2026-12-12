import { Fragment } from 'react';
import { useT } from '../../i18n';
import { useSettings } from '../../store/settings';
import { ScreenShell } from '../components/ScreenShell';
import { RULES_TEXT } from '../rulesText';

/** "**bold**" marks the words shown highlighted. */
function Rich({ text }: { text: string }) {
  const parts = text.split('**');
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <strong key={i} className="font-black text-[#ffe08a]">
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
  return (
    <ScreenShell title={t('menuRules')}>
      <div className="space-y-4 pb-4">
        {RULES_TEXT[lang].map(([title, paras]) => (
          <section key={title}>
            <h2 className="mb-1 text-[17px] font-black tracking-wide text-[#ffe08a]">{title}</h2>
            {paras.map((p, i) => (
              <p key={i} className="mb-1.5 text-[16px] leading-snug text-white/95">
                <Rich text={p} />
              </p>
            ))}
          </section>
        ))}
        <section>
          <h2 className="mb-1 text-[17px] font-black uppercase tracking-wide text-[#ffe08a]">{t('menuPlayOnline')}</h2>
          <p className="text-[16px] leading-snug text-white/95">{t('timeRule')}</p>
        </section>
      </div>
    </ScreenShell>
  );
}
