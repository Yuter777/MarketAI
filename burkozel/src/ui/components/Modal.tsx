import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';

/** Centered dialog on a dimmed backdrop: a white card. */
export function Modal({ open, children, paper = false }: { open: boolean; children: ReactNode; paper?: boolean }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] grid place-items-center bg-black/55 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          // stop catching taps the moment the dialog starts closing
          exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.15 } }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            className={paper ? 'paper w-full max-w-sm p-5' : 'w-full max-w-sm rounded-2xl bg-white p-4 text-[#2b3440] shadow-2xl'}
            initial={{ scale: 0.9, y: 14 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function GoldButton({
  children,
  onClick,
  className = '',
  big = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  big?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} className={['btn-gold', big ? 'btn-gold-big' : '', className].join(' ')}>
      {children}
    </button>
  );
}

export function SquareButton({ children, onClick, label, className = '' }: { children: ReactNode; onClick?: () => void; label: string; className?: string }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={['btn-sq', className].join(' ')}>
      {children}
    </button>
  );
}
