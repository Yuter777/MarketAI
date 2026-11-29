import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';

export function Modal({ open, children, wide }: { open: boolean; children: ReactNode; wide?: boolean }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] grid place-items-center bg-black/55 p-3 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          // stop catching taps the moment the dialog starts closing
          exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.15 } }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            className={[
              'max-h-full overflow-y-auto rounded-2xl border border-white/10 bg-[#13211c]/95 p-4 text-white shadow-2xl',
              wide ? 'w-full max-w-2xl' : 'w-full max-w-md',
            ].join(' ')}
            initial={{ scale: 0.92, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Button({
  children,
  onClick,
  disabled,
  variant = 'primary',
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  className?: string;
}) {
  const styles = {
    primary: 'bg-amber-400 text-black hover:bg-amber-300 active:bg-amber-500 shadow-lg shadow-amber-900/30',
    secondary: 'bg-white/12 text-white hover:bg-white/20 active:bg-white/25 ring-1 ring-white/15',
    danger: 'bg-rose-500 text-white hover:bg-rose-400 active:bg-rose-600',
    ghost: 'bg-transparent text-white/80 hover:bg-white/10',
  }[variant];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        'min-h-[40px] rounded-xl px-4 py-2 text-[15px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-35',
        styles,
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}
