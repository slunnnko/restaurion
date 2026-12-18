'use client';

import React from 'react';
import { PublicJob } from '@/types/api';
import {
  ContactBox,
  ContactButton,
  ErrorBox,
  ModalShell,
  NoDealButton,
  dangerBtn,
  secondaryBtn,
  badgeCls,
} from './ui';
import { engagementBadge } from './engagementStatus';

interface MyInterestModalProps {
  job: PublicJob;
  busy: boolean;
  error?: string;
  onContact: () => void;
  onNoDeal: () => void;
  onWithdraw: () => void;
  onClose: () => void;
}

/** Detail vlastního zájmu o zakázku: stav, kontakt na zadavatele a akce (Kontakt navázán / Zrušit zájem / Odstoupit). */
export const MyInterestModal: React.FC<MyInterestModalProps> = ({
  job,
  busy,
  error,
  onContact,
  onNoDeal,
  onWithdraw,
  onClose,
}) => {
  const eng = job.myEngagement;
  if (!eng) return null;

  const isOffer = job.jobType === 'craftsman_available';
  const isInvite = eng.initiatedBy === 'poster' && eng.status === 'pending';
  const contacted = eng.status === 'pending' && !!eng.contactedAt;
  const badge = engagementBadge({
    status: eng.status,
    contactedAt: eng.contactedAt,
    initiatedBy: eng.initiatedBy,
    unconfirmed: eng.unconfirmed,
  });

  return (
    <ModalShell onClose={onClose} maxWidth="max-w-lg" labelledBy="my-interest-title">
      <div className="mb-4 pr-10">
        <span
          className={`${badgeCls} border-[#111111] dark:border-stone-400 mb-2 ${badge.cls}`}
        >
          {badge.label}
        </span>
        <h2 id="my-interest-title" className="font-serif text-xl font-bold text-[#111111] dark:text-white break-words">
          {job.title}
        </h2>
        <p className="text-xs font-medium text-stone-700 dark:text-stone-300 mt-1">
          {isOffer ? 'Nabízí' : 'Zadavatel'}:{' '}
          <strong className="font-extrabold text-[#111111] dark:text-white">{job.poster.name}</strong>
          {(job.redacted ? job.region : job.city) ? ` (${job.redacted ? job.region : job.city})` : ''}
        </p>
      </div>

      <div className="space-y-3.5">
        {eng.status === 'accepted' ? (
          <p className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
            Zadavatel tě přijal na tuto zakázku. Domluvte se prosím napřímo:
          </p>
        ) : contacted ? (
          <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
            Navázání kontaktu je potvrzené. Pokud se nedomluvíte, můžeš jednání ukončit.
          </p>
        ) : isInvite ? (
          <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
            {eng.unconfirmed
              ? 'Lhůta pro potvrzení pozvánky vypršela. Můžeš se zadavateli rovnou ozvat:'
              : 'Zadavatel tě pozval k této zakázce. Můžeš se mu rovnou ozvat, nebo pozvánku přijmout/odmítnout na kartě:'}
          </p>
        ) : (
          <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
            {isOffer ? 'Nabízející' : 'Zadavatel'} dostal upozornění o tvém zájmu. Můžeš se mu rovnou ozvat:
          </p>
        )}

        {job.posterContact && (
          <ContactBox
            contact={job.posterContact}
            title={isOffer ? 'Kontakt na nabízejícího' : 'Kontakt na zadavatele'}
          />
        )}

        {error && <ErrorBox message={error} />}

        <div className="pt-2 border-t-2 border-[#111111]/15 dark:border-stone-700 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {!isOffer && eng.status === 'pending' && !contacted && (
              <ContactButton disabled={busy} onClick={onContact} />
            )}
            {contacted ? (
              <NoDealButton disabled={busy} onConfirm={onNoDeal} />
            ) : !isInvite ? (
              <button type="button" disabled={busy} onClick={onWithdraw} className={dangerBtn}>
                {eng.status === 'accepted' ? 'Odstoupit' : 'Zrušit zájem'}
              </button>
            ) : null}
          </div>
          <button type="button" onClick={onClose} className={secondaryBtn}>
            Zavřít
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
