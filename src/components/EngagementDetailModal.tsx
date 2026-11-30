'use client';

import React, { useState } from 'react';
import { ContactInfo, EngagementForPoster, EngagementStatus, PublicJob } from '@/types/api';
import { api, ApiError } from '@/lib/api';
import {
  ModalShell,
  ErrorBox,
  FieldError,
  ContactLinks,
  ContactButton,
  NoDealButton,
  textareaCls,
  labelCls,
  primaryBtn,
  secondaryBtn,
  dangerBtn,
} from './ui';
import { iconBtn } from './ActionMenu';
import { DirectoryCard } from './DirectoryCard';
import { engagementBadge } from './engagementStatus';
import { formatShortDay } from '@/lib/format';
import { ArrowLeft, UserRound } from 'lucide-react';

interface EngagementDetailModalProps {
  job: PublicJob;
  engagement: EngagementForPoster;
  onClose: () => void;
  /** Po přijetí / odmítnutí. */
  onDecided: (e: EngagementForPoster) => void;
}

export const EngagementDetailModal: React.FC<EngagementDetailModalProps> = ({ job, engagement, onClose, onDecided }) => {
  const [view, setView] = useState<'detail' | 'profile'>('detail');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [declining, setDeclining] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  const [declineFieldError, setDeclineFieldError] = useState('');
  const isOffer = job.jobType === 'craftsman_available';
  const x = engagement;
  const isInvite = x.initiatedBy === 'poster';
  const badge = engagementBadge(x);
  const contacted = x.status === 'pending' && !!x.contactedAt;
  const ended = x.status === 'declined' || x.status === 'withdrawn';
  const trimmedReason = declineReason.trim();
  const reasonLen = [...trimmedReason].length;

  const decide = async (action: 'accept' | 'decline' | 'contact' | 'no_deal' | 'reopen', reason?: string) => {
    if (action === 'reopen' && !window.confirm(`Vrátit jednání s ${x.worker.name} zpět? Dostane upozornění.`)) return;
    setBusy(true);
    setActionError('');
    setDeclineFieldError('');
    try {
      const data = await api<{ engagement: { id: string; status: EngagementStatus; contactedAt?: string; respondBy?: string }; contact?: ContactInfo }>(
        `/api/engagements/${encodeURIComponent(x.id)}`,
        { method: 'POST', body: reason ? { action, reason } : { action } }
      );
      const { endedBy: _endedBy, canReopen: _canReopen, ...rest } = x;
      void _endedBy;
      void _canReopen;
      const nowEnded = data.engagement.status === 'declined' || data.engagement.status === 'withdrawn';
      if (action === 'decline') {
        setDeclining(false);
        setDeclineReason('');
      }
      onDecided({
        ...rest,
        status: data.engagement.status,
        // D43: the viewer (poster) ended it, so he may take it back
        ...(nowEnded ? { endedBy: 'poster' as const, canReopen: true as const } : {}),
        workerContact: data.contact ?? x.workerContact,
        ...(data.engagement.contactedAt ? { contactedAt: data.engagement.contactedAt } : {}),
        ...(data.engagement.respondBy ? { respondBy: data.engagement.respondBy } : {}),
        // contact revives an unconfirmed invitation
        ...(action === 'contact' ? { unconfirmed: false } : {}),
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
        setDeclineFieldError(err.fieldErrors?.reason ?? '');
      } else {
        setActionError('Akci se nepodařilo provést.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell onClose={onClose} maxWidth="max-w-2xl" labelledBy="engagement-title">
      <div className="mb-4 pr-10">
        <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#FEF08A] border border-[#111111] text-xs font-extrabold uppercase tracking-wider text-[#111111] mb-1.5">
          Zájemce
        </span>
        <div className="flex items-center gap-2.5">
          <h2 id="engagement-title" className="font-serif text-xl font-bold text-[#111111] dark:text-white break-words min-w-0">
            {x.worker.name}
          </h2>
          <button
            type="button"
            onClick={() => setView('profile')}
            aria-label="Zobrazit profil"
            title="Profil"
            className={`${iconBtn} shrink-0 bg-[#FFFDF7] dark:bg-[#252834] text-[#111111] dark:text-white`}
          >
            <UserRound className="w-4 h-4" />
          </button>
        </div>
      </div>

      {view === 'profile' ? (
        <div className="space-y-3">
          <button type="button" onClick={() => setView('detail')} className={secondaryBtn}>
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Zpět na detail</span>
          </button>
          <DirectoryCard entry={{ ...x.worker, contact: x.workerContact }} onLogin={() => undefined} />
        </div>
      ) : (
        <div className="space-y-3">
          {actionError && <ErrorBox message={actionError} />}

          {(!isOffer || ended) && (
            <div>
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full border-2 border-[#111111] dark:border-stone-400 text-[11px] font-extrabold ${badge.cls}`}
              >
                {badge.label}
              </span>
            </div>
          )}

          {x.message && (
            <blockquote className="text-xs font-semibold text-[#111111] dark:text-stone-100 border-l-4 border-[#FEF08A] pl-3 whitespace-pre-line break-words">
              {x.message}
            </blockquote>
          )}

          {contacted && x.contactedAt && (
            <p className="text-xs font-semibold text-stone-600 dark:text-stone-400">Kontakt navázán {formatShortDay(x.contactedAt.slice(0, 10))}</p>
          )}

          {declining ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (reasonLen < 5 || reasonLen > 500 || busy) return;
                void decide('decline', trimmedReason);
              }}
              className="p-3.5 rounded-xl border-2 border-[#111111] dark:border-stone-500 bg-[#FFFDF7] dark:bg-[#15171E] space-y-2.5"
            >
              <div>
                <label htmlFor="decline-reason" className={labelCls}>
                  {isInvite ? `Zpráva pro ${x.worker.name} ke zrušení poptávky (povinné)` : `Zpráva pro ${x.worker.name} k odmítnutí (povinné)`}
                </label>
                <textarea
                  id="decline-reason"
                  rows={3}
                  maxLength={500}
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  placeholder="Např. děkuji za zájem, tentokrát jsme vybrali kolegu z okolí…"
                  className={textareaCls}
                />
                <div className="mt-1 flex items-center justify-between gap-2">
                  <FieldError message={declineFieldError || (reasonLen > 500 ? 'Nejvýše 500 znaků.' : undefined)} />
                  <span className="ml-auto text-[11px] font-bold text-stone-600 dark:text-stone-400">
                    {reasonLen}/500
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setDeclining(false);
                    setDeclineFieldError('');
                    setActionError('');
                  }}
                  className={secondaryBtn}
                >
                  Zpět
                </button>
                <button type="submit" disabled={busy || reasonLen < 5 || reasonLen > 500} className={dangerBtn}>
                  {busy ? 'Odesílám…' : isInvite ? 'Zrušit poptávku a poslat zprávu' : 'Odmítnout a poslat zprávu'}
                </button>
              </div>
            </form>
          ) : (
            <>
              {x.status === 'pending' && !isOffer && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {!contacted && <ContactButton disabled={busy} onClick={() => void decide('contact')} />}
                  {!isInvite && (
                    <button type="button" disabled={busy} onClick={() => void decide('accept')} className={primaryBtn}>
                      Přijmout
                    </button>
                  )}
                  {contacted ? (
                    <NoDealButton disabled={busy} onConfirm={() => void decide('no_deal')} />
                  ) : (
                    <button type="button" disabled={busy} onClick={() => setDeclining(true)} className={dangerBtn}>
                      {isInvite ? 'Zrušit poptávku' : 'Odmítnout'}
                    </button>
                  )}
                </div>
              )}

              {ended && x.canReopen && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" disabled={busy} onClick={() => void decide('reopen')} className={secondaryBtn}>
                    Vrátit do jednání
                  </button>
                </div>
              )}

              {x.status === 'pending' && isOffer && !isInvite && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" disabled={busy} onClick={() => setDeclining(true)} className={dangerBtn}>
                    Odmítnout
                  </button>
                </div>
              )}
            </>
          )}

          <ContactLinks contact={x.workerContact} />
        </div>
      )}
    </ModalShell>
  );
};
