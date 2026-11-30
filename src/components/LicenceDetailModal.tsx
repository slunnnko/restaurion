'use client';

import React, { useState } from 'react';
import { LicenceFailureReason } from '@/types/api';
import { api, ApiError } from '@/lib/api';
import {
  ErrorBox,
  FieldError,
  ModalShell,
  labelCls,
  primaryBtn,
  safeHttpUrl,
  secondaryBtn,
  textareaCls,
} from './ui';
import { BadgeCheck, CheckCircle2, ExternalLink, Flag, Info, Lock, Send } from 'lucide-react';

export interface LicenceInfo {
  profileId: string;
  name: string;
  verified: boolean;
  unverified: boolean;
  licenceNumber?: string;
  registryName?: string;
  registryUrl?: string;
  scope?: string[];
  checkReason?: LicenceFailureReason;
  checkedAt?: string;
}

interface LicenceDetailModalProps {
  info: LicenceInfo;
  jobId?: string;
  isLoggedIn: boolean;
  onLogin: () => void;
  onClose: () => void;
}

const RRKP_BASE = 'https://rrkp.mkcr.cz';
const MAX_NOTE = 1000;

function formatCheckedAt(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('cs-CZ');
}

function unverifiedReasonText(reason?: LicenceFailureReason): string {
  switch (reason) {
    case 'not_found':
      return 'Zadané číslo povolení se v Rejstříku restaurátorů MK ČR nepodařilo najít. Může jít o překlep nebo jiný formát zápisu.';
    case 'name_mismatch':
      return 'Číslo v rejstříku existuje, ale jméno v profilu se neshoduje se jménem v rejstříku (např. jiný tvar jména nebo název firmy).';
    case 'ambiguous':
      return 'Pod zadaným číslem rejstřík vrátil více záznamů. Pro automatické ověření je potřeba zadat celé číslo jednací.';
    case 'taken':
      return 'Toto číslo povolení už má v Restaurionu ověřené jiný profil.';
    default:
      return 'Automatická kontrola v Rejstříku restaurátorů MK ČR toto povolení nepotvrdila.';
  }
}

export const LicenceDetailModal: React.FC<LicenceDetailModalProps> = ({
  info,
  jobId,
  isLoggedIn,
  onLogin,
  onClose,
}) => {
  const [reportOpen, setReportOpen] = useState(false);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const checkedDate = formatCheckedAt(info.checkedAt);
  const verifiedUrl = info.verified && info.registryUrl ? safeHttpUrl(info.registryUrl) : null;
  const externalUrl =
    verifiedUrl ??
    (info.licenceNumber
      ? `${RRKP_BASE}/rejstrik?form[cisloJednaci]=${encodeURIComponent(info.licenceNumber)}`
      : `${RRKP_BASE}/rejstrik`);

  const noteLen = [...note.trim()].length;

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setError('');
    setFieldErrors({});
    setSending(true);
    try {
      await api('/api/licence-report', {
        method: 'POST',
        body: {
          profileId: info.profileId,
          note: note.trim(),
          ...(jobId ? { jobId } : {}),
        },
      });
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.fieldErrors ?? {});
      } else {
        setError('Hlášení se nepodařilo odeslat.');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <ModalShell onClose={onClose} maxWidth="max-w-lg" labelledBy="licence-detail-title">
      <div className="mb-4 pr-10 flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border-2 border-[#111111] dark:border-stone-400 shadow-[2px_2px_0px_#111111] dark:shadow-[2px_2px_0px_#000000] text-xs font-extrabold shrink-0 ${
            info.verified
              ? 'bg-emerald-600 text-white'
              : 'bg-stone-500 dark:bg-stone-600 text-white'
          }`}
        >
          MK
        </span>
        <div className="min-w-0">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600 dark:text-stone-400">
            Ověření povolení MK ČR
          </div>
          <h2
            id="licence-detail-title"
            className="font-serif text-xl font-bold text-[#111111] dark:text-white leading-snug break-words"
          >
            {info.name}
          </h2>
        </div>
      </div>

      {info.verified ? (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border-2 border-[#111111] dark:border-emerald-500/60 text-xs sm:text-sm space-y-2 mb-4">
          <div className="flex items-center gap-2 font-extrabold text-emerald-900 dark:text-emerald-200">
            <BadgeCheck className="w-4 h-4 shrink-0" />
            <span>Nalezeno v Rejstříku restaurátorů MK ČR</span>
          </div>
          {info.registryName && (
            <p className="text-xs font-semibold text-stone-800 dark:text-emerald-100/90 break-words">
              Jméno v rejstříku: <strong className="font-extrabold">{info.registryName}</strong>
            </p>
          )}
          {info.licenceNumber && (
            <p className="text-xs font-semibold text-stone-800 dark:text-emerald-100/90 break-words">
              Číslo povolení: <strong className="font-extrabold">{info.licenceNumber}</strong>
            </p>
          )}
          {info.scope && info.scope.length > 0 && (
            <div className="pt-1">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 mb-1">
                Rozsah povolení
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-xs font-medium text-stone-800 dark:text-emerald-100/90 break-words">
                {info.scope.map((sc) => (
                  <li key={sc}>{sc}</li>
                ))}
              </ul>
            </div>
          )}
          {checkedDate && (
            <p className="text-[11px] font-bold text-stone-600 dark:text-emerald-300/80 pt-1">
              Naposledy ověřeno: {checkedDate}
            </p>
          )}
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-stone-100 dark:bg-[#252834] border-2 border-[#111111] dark:border-stone-500 text-xs sm:text-sm space-y-2 mb-4">
          <div className="flex items-start gap-2 font-extrabold text-[#111111] dark:text-stone-100">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-stone-600 dark:text-stone-300" />
            <span>Nepodařilo se automaticky ověřit v rejstříku MK ČR</span>
          </div>
          <p className="text-xs font-medium text-stone-700 dark:text-stone-300 leading-relaxed">
            {unverifiedReasonText(info.checkReason)}
          </p>
          {info.licenceNumber && (
            <p className="text-xs font-semibold text-stone-800 dark:text-stone-200 break-words">
              Uvedené číslo: <strong className="font-extrabold">{info.licenceNumber}</strong>
            </p>
          )}
          {checkedDate && (
            <p className="text-[11px] font-bold text-stone-600 dark:text-stone-400">
              Naposledy zkontrolováno: {checkedDate}
            </p>
          )}
        </div>
      )}

      <div className="space-y-2 mb-4">
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${secondaryBtn} w-full`}
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          <span>{verifiedUrl ? 'Otevřít záznam v rejstříku MK ČR' : 'Ověřit ručně v rejstříku MK ČR'}</span>
        </a>
        <p className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">
          Údaje si můžeš kdykoli ověřit přímo ve veřejném Rejstříku restaurátorů Ministerstva kultury ČR.
        </p>
      </div>

      <div className="pt-4 border-t-2 border-[#111111]/15 dark:border-stone-700">
        {sent ? (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border-2 border-[#111111] dark:border-emerald-500/60 flex items-start gap-2.5 text-xs font-bold text-emerald-950 dark:text-emerald-100">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>Děkujeme, hlášení jsme odeslali správci. Podíváme se na to.</span>
          </div>
        ) : !isLoggedIn ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
              Vidíš v ověření chybu? Přihlas se a dej nám vědět.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogin();
              }}
              className={secondaryBtn}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Přihlásit se a nahlásit problém</span>
            </button>
          </div>
        ) : !reportOpen ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
              Něco nesedí nebo potřebuje opravit?
            </span>
            <button type="button" onClick={() => setReportOpen(true)} className={secondaryBtn}>
              <Flag className="w-3.5 h-3.5 shrink-0" />
              <span>Nahlásit správci</span>
            </button>
          </div>
        ) : (
          <form onSubmit={submitReport} className="space-y-3">
            <div>
              <label htmlFor="licence-report-note" className={labelCls}>
                Popiš problém pro správce
              </label>
              <textarea
                id="licence-report-note"
                rows={3}
                maxLength={MAX_NOTE}
                placeholder="Např. jiný tvar jména v rejstříku, překlep v čísle povolení, duplicitní profil…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={textareaCls}
              />
              <div className="mt-1 flex items-center justify-between gap-2">
                <FieldError message={fieldErrors.note} />
                <span className="ml-auto text-[11px] font-bold text-stone-600 dark:text-stone-400">
                  {noteLen}/{MAX_NOTE}
                </span>
              </div>
            </div>
            {error && <ErrorBox message={error} />}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReportOpen(false);
                  setError('');
                  setFieldErrors({});
                }}
                className={secondaryBtn}
              >
                Zrušit
              </button>
              <button type="submit" disabled={sending || noteLen < 5} className={primaryBtn}>
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span>{sending ? 'Odesílám…' : 'Odeslat správci'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </ModalShell>
  );
};
