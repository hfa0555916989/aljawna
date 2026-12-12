'use client';

import { useRef, useState } from 'react';

/** نسخ رقم الحساب أو الآيبان: واجهة الحافظة، ثم النسخ القديم، ثم حقل محدَّد للنسخ اليدوي. */
export function CopyField({ label, value, display }: { label: string; value: string; display?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manual = useRef<HTMLInputElement>(null);

  async function copy() {
    let copied = false;

    try {
      await navigator.clipboard.writeText(value);
      copied = true;
    } catch {
      const field = document.createElement('textarea');
      field.value = value;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();

      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }

      field.remove();
    }

    if (timer.current) {
      clearTimeout(timer.current);
    }

    if (copied) {
      setState('copied');
      timer.current = setTimeout(() => setState('idle'), 2500);

      return;
    }

    setState('manual');
    setTimeout(() => {
      manual.current?.focus();
      manual.current?.select();
    }, 0);
  }

  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span dir="ltr" className="min-w-0 select-all break-all text-start font-mono text-base font-semibold text-ink sm:text-lg">
          {display ?? value}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label={`نسخ ${label}`}
          className="inline-flex min-h-11 min-w-16 items-center justify-center rounded-[10px] border border-pri px-4 text-sm font-semibold text-pri hover:bg-brass-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pri"
        >
          نسخ
        </button>
        <span role="status" aria-live="polite" className="text-sm font-semibold text-good">
          {state === 'copied' && 'تم النسخ'}
        </span>
      </dd>
      {state === 'manual' && (
        <div className="mt-2">
          <p role="alert" className="text-sm text-bad">تعذّر النسخ تلقائيًا. حدّدنا الرقم، فانسخه يدويًا.</p>
          <input
            ref={manual}
            type="text"
            readOnly
            dir="ltr"
            value={value}
            aria-label={label}
            className="mt-1.5 block min-h-11 w-full rounded-[10px] border border-line bg-surface px-3 py-2 text-start font-mono text-base text-ink focus:border-pri focus:outline-none focus-visible:ring-2 focus-visible:ring-pri/40"
          />
        </div>
      )}
    </div>
  );
}
