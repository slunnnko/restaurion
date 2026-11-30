'use client';

import React, { useState } from 'react';
import { ApiError } from '@/lib/api';
import { plural } from '@/lib/format';
import { ModalShell, ErrorBox, FieldError, textareaCls, labelCls, dangerBtn, secondaryBtn } from './ui';

const MIN_REASON = 5;
const MAX_REASON = 500;

interface CloseJobModalProps {
  title: string;
  interestedCount: number;
  onClose: () => void;
  /** Při chybě vyhodí výjimku; modal zůstane otevřený a ukáže chybu. */
  onConfirm: (reason?: string) => Promise<void>;
}

/** D60: ukončení inzerátu; pokud má aktivní zájemce, zadavatel jim musí napsat krátkou zprávu (5–500 znaků). */
export const CloseJobModal: React.FC<CloseJobModalProps> = ({ title, interestedCount, onClose, onConfirm }) => {
  const [reason, setReason] = useState('');
  const [requireReason, setRequireReason] = useState(interestedCount > 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');

  const needsReason = interestedCount > 0 || requireReason;
  const trimmed = reason.trim();
  const len = [...trimmed].length;
  const tooShort = needsReason && len < MIN_REASON;
  const tooLong = len > MAX_REASON;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || tooShort || tooLong) return;
    setBusy(true);
    setError('');
    setFieldError('');
    try {
      await onConfirm(needsReason ? trimmed : undefined);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors?.reason) {
          setRequireReason(true);
          setFieldError(err.fieldErrors.reason);
        }
      } else {
        setError('Inzerát se nepodařilo ukončit.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell onClose={onClose} maxWidth="max-w-md" labelledBy="close-job-title">
      <div className="mb-4 pr-10">
        <span className="inline-block px-2.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950 border border-[#111111] dark:border-rose-400/70 text-xs font-extrabold uppercase tracking-wider text-[#111111] dark:text-rose-100 mb-1.5">
          Ukončit inzerát
        </span>
        <h2 id="close-job-title" className="font-serif text-xl font-bold text-[#111111] dark:text-white break-words">
          {title}
        </h2>
        <p className="mt-1 text-xs font-medium text-stone-700 dark:text-stone-300">
          {needsReason
            ? interestedCount > 0
              ? `Na inzerát čeká ${interestedCount} ${plural(interestedCount, 'zájemce', 'zájemci', 'zájemců')}. Napiš jim krátkou zprávu, proč inzerát ukončuješ — pošleme ji všem v upozornění i e-mailem.`
              : 'Na inzerát mezitím přibyl zájemce. Napiš krátkou zprávu, proč inzerát ukončuješ — pošleme ji v upozornění i e-mailem.'
            : 'Inzerát zmizí z nástěnky a nepůjde už upravit.'}
        </p>
      </div>

      <form onSubmit={submit} className="space-y-3.5">
        {needsReason && (
          <div>
            <label htmlFor="close-job-reason" className={labelCls}>
              Zpráva pro zájemce (povinné)
            </label>
            <textarea
              id="close-job-reason"
              rows={3}
              maxLength={MAX_REASON}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Např. zakázka je už obsazená nebo se odkládá na jaro…"
              className={textareaCls}
            />
            <div className="mt-1 flex items-center justify-between gap-2">
              <FieldError message={fieldError || (tooLong ? `Nejvýše ${MAX_REASON} znaků.` : undefined)} />
              <span className="ml-auto text-[11px] font-bold text-stone-600 dark:text-stone-400">
                {len}/{MAX_REASON}
              </span>
            </div>
          </div>
        )}

        {error && <ErrorBox message={error} />}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button type="button" onClick={onClose} className={secondaryBtn}>
            Zpět
          </button>
          <button type="submit" disabled={busy || tooShort || tooLong} className={dangerBtn}>
            {busy ? 'Ukončuji…' : needsReason ? 'Ukončit a poslat zprávu' : 'Ukončit inzerát'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
