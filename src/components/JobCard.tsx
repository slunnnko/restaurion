'use client';

import React, { useEffect, useState } from 'react';
import { PublicJob } from '@/types/api';
import { api, ApiError } from '@/lib/api';
import { CRAFT_CATEGORIES } from '@/lib/crafts';
import { jobPhotoList } from '@/lib/photos';
import { formatRange, formatShortDay, placeLabel, pluralDays, rewardDisplay } from '@/lib/format';
import { FEATURES } from '@/lib/features';
import {
  ErrorBox,
  ContactButton,
  NoDealButton,
  IconTip,
  PosterByline,
  ConfidentialNotice,
  cardActionBtn,
  cardInfoBox,
  primaryBtn,
  secondaryBtn,
  dangerBtn,
  hoverRevealCls,
  removeIconBtn,
  removeSegmentCls,
  badgeCls,
  badgeIconCls,
  btnIconCls,
  typeTileCls,
  typeTileIconCls,
  overlineCls,
} from './ui';
import { engagementBadge } from './engagementStatus';
import { ActionMenu, MenuAction } from './ActionMenu';
import { WithdrawModal } from './WithdrawModal';
import { CloseJobModal } from './CloseJobModal';
import { JobDetailModal } from './JobDetailModal';
import { DeleteJobModal } from './DeleteJobModal';
import { LicenceDetailModal } from './LicenceDetailModal';
import { MyInterestModal } from './MyInterestModal';
import {
  MapPin,
  Calendar,
  CalendarOff,
  Coins,
  ShieldCheck,
  Church,
  ArrowRight,
  UserCheck,
  Users,
  Pencil,
  Trash2,
  Images,
  Check,
  Handshake,
  Phone,
  Lock,
} from 'lucide-react';
import { HammerLogo } from './HammerLogo';

interface JobCardProps {
  job: PublicJob;
  highlighted?: boolean;
  onRespond: (job: PublicJob) => void;
  onWithdraw: (job: PublicJob, reason?: string) => Promise<void>;
  onCloseJob: (job: PublicJob, reason?: string) => Promise<void>;
  /** Po přijetí / odmítnutí zájemce, aby si nástěnka obnovila data. */
  onChanged: () => void;
  onEdit: (job: PublicJob) => void;
  onLogin: () => void;
  /** Přihlášený uživatel (kvůli hlášení v detailu licence). */
  isLoggedIn?: boolean;
  /** Jméno přihlášeného (ponecháno pro zpětnou kompatibilitu). */
  viewerName?: string;
  /** Správce (ADMIN_EMAILS) smí smazat jakýkoli inzerát. */
  isAdmin?: boolean;
  /** D46: správce zadává důvod, který dostane autor. Při chybě vyhodí výjimku (modal ji ukáže). */
  onDeleteJob?: (job: PublicJob, reason: string) => Promise<void>;
  /** D44: otevře detail inzerátu hned po zobrazení karty (odkaz `?job=<id>`). */
  autoOpenDetail?: boolean;
  /** D58/D62: runtime feature switch pro pruh obsazených dnů. */
  showBusyDays?: boolean;
  /** D68: náhled „Takhle to uvidí ostatní“ ve formuláři: jen na čtení, bez akcí, tlačítek a detailu. */
  preview?: boolean;
}


// subcontract_needed: smaragdová + kladívko; guarantor_needed: jantarová + štít (D63); craftsman_available: modrá + človíček (závazný design contract)
const TYPE_INFO = {
  subcontract_needed: {
    label: 'Hledám subdodavatele',
    tileClass: `bg-emerald-600 text-white`,
    topStripClass: 'bg-emerald-500',
    icon: HammerLogo,
  },
  guarantor_needed: {
    label: 'Hledám zaštítění licencí MK ČR',
    tileClass: `bg-[#F59E0B] text-[#111111]`,
    topStripClass: 'bg-[#F59E0B]',
    icon: ShieldCheck,
  },
  craftsman_available: {
    label: 'Nabízím se',
    tileClass: `bg-[#2563EB] text-white`,
    topStripClass: 'bg-[#2563EB]',
    icon: UserCheck,
  },
} as const;

export const JobCard: React.FC<JobCardProps> = ({
  job,
  highlighted = false,
  onRespond,
  onWithdraw,
  onCloseJob,
  onChanged,
  onEdit,
  onLogin,
  isLoggedIn,
  viewerName = '',
  isAdmin = false,
  onDeleteJob,
  autoOpenDetail = false,
  showBusyDays = FEATURES.busyDaysWarning,
  preview = false,
}) => {
  const redacted = job.redacted === true;
  const [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState<{ index: number } | null>(autoOpenDetail ? { index: 0 } : null);
  // D44: the deep link can turn the prop on after the card is already mounted.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (autoOpenDetail) setDetail((cur) => cur ?? { index: 0 });
  }, [autoOpenDetail]);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [interestOpen, setInterestOpen] = useState(false);
  const [licenceOpen, setLicenceOpen] = useState(false);
  const loggedIn = isLoggedIn ?? Boolean(viewerName || job.posterContact || job.isMine);

  const isCulturalMonument =
    job.monumentStatus === 'cultural_monument' || job.monumentStatus === 'national_monument';
  const info = TYPE_INFO[job.jobType] ?? TYPE_INFO.subcontract_needed;
  const BadgeIcon = info.icon;
  const eng = job.myEngagement;
  const engStatus = eng?.status;
  const isOffer = job.jobType === 'craftsman_available';
  const reward = rewardDisplay(job);
  // D38: karta, o kterou mám zájem (čekající / přijatý), je zvýrazněná; odmítnutý a odstoupený zájem ne.
  // D40: pozvánka od zadavatele (initiatedBy 'poster'); po lhůtě je „Nepotvrzeno“ a nepočítá se jako zájem.
  const isInvitedToMe = !job.isMine && !isOffer && eng?.initiatedBy === 'poster' && engStatus === 'pending';
  const inviteExpired = isInvitedToMe && eng?.unconfirmed === true;
  const contacted = engStatus === 'pending' && !!eng?.contactedAt;
  // D41: contact was established and then ended ("Nedohodli jsme se") by either side.
  const noDeal = !job.isMine && !isOffer && !!eng?.contactedAt && (engStatus === 'declined' || engStatus === 'withdrawn');
  // D43: an ended engagement stays visible as a muted chip in the "Tvůj zájem" section; the ending side may take it back.
  const endedEng = !job.isMine && !isOffer && eng && (eng.status === 'declined' || eng.status === 'withdrawn') ? eng : null;
  const photoCount = jobPhotoList(job).length;
  const invites = job.myInvites ?? [];
  const inviteState: 'pending' | 'accepted' | null = !isOffer
    ? null
    : invites.some((i) => i.status === 'pending' && !i.unconfirmed)
      ? 'pending'
      : invites.some((i) => i.status === 'accepted')
        ? 'accepted'
        : null;
  const legacyInterest =
    !job.isMine && (engStatus === 'pending' || engStatus === 'accepted') && !inviteExpired ? engStatus : null;
  const myInterest = isOffer && !job.isMine ? (legacyInterest ?? inviteState) : legacyInterest;
  const [actionError, setActionError] = useState('');

  const run = async <T,>(fn: () => Promise<T>): Promise<T> => {
    setBusy(true);
    try {
      return await fn();
    } finally {
      setBusy(false);
    }
  };

  const decideInvite = (action: 'accept' | 'decline' | 'contact' | 'no_deal' | 'reopen'): Promise<boolean> =>
    run(async () => {
      if (action === 'decline' && !window.confirm(`Opravdu odmítnout pozvánku na „${job.title}“? Zadavatel dostane upozornění.`)) return false;
      if (action === 'reopen' && !window.confirm(`Vrátit jednání o „${job.title}“ zpět? Zadavatel dostane upozornění.`)) return false;
      setActionError('');
      try {
        await api(`/api/engagements/${encodeURIComponent(eng?.id ?? '')}`, { method: 'POST', body: { action } });
        onChanged();
        return true;
      } catch (err) {
        setActionError(err instanceof ApiError ? err.message : 'Akci se nepodařilo provést.');
        return false;
      }
    });

  // D44: primary action derived once; the card button and the detail modal both use it (null = none).
  const primaryLabel =
    preview ||
    job.isMine || engStatus === 'declined' || isInvitedToMe
      ? null
      : isOffer
        ? 'Poptat spolupráci'
        : engStatus === 'pending' || engStatus === 'accepted'
          ? null
          : 'Mám zájem';

  const primaryButton = primaryLabel ? (
    <button
      type="button"
      onClick={() => onRespond(job)}
      className={`${cardActionBtn} whitespace-nowrap text-[#111111] bg-[#FEF08A] hover:bg-[#FDE047] border-[#111111] dark:border-[#111111]`}
    >
      <span>{primaryLabel}</span>
      <ArrowRight className={btnIconCls} />
    </button>
  ) : null;

  const handleClose = () => {
    setCloseOpen(true);
  };

  const handleDelete = () => {
    if (!onDeleteJob) return;
    setDeleteOpen(true);
  };

  const canDelete = isAdmin && Boolean(onDeleteJob);
  // D37, D63: akce vlastníka / správce jsou jedna tužka (ActionMenu) vpravo nahoře, vidět jen při najetí; jedna akce se spustí rovnou.
  const actions: MenuAction[] = [];
  if (!preview && job.isMine && job.status === 'active') {
    actions.push({ key: 'edit', label: 'Upravit', icon: Pencil, onSelect: () => onEdit(job), disabled: busy });
    actions.push({ key: 'close', label: 'Ukončit', icon: Trash2, danger: true, onSelect: handleClose, disabled: busy });
  }
  if (!preview && canDelete) {
    actions.push({ key: 'delete', label: 'Smazat', icon: Trash2, danger: true, onSelect: handleDelete, disabled: busy });
  }
  // D68: skrytý zadavatel nemá profil (poster.id je ''), značka licence proto nic neotevírá.
  const hasLicenceBadge = !redacted && (job.poster.licenceVerified === true || job.poster.licenceUnverified === true);
  const openLicenceDetail = () => setLicenceOpen(true);

  // D43: ukončený zájem jako kompaktní šedý štítek s možností „Vrátit“ (bez samostatné sekce „Tvůj zájem“).
  const endedInline = endedEng ? (
    <div className="inline-flex items-center gap-1.5 shrink-0">
      <span
        className={`inline-flex items-center h-9 px-2.5 rounded-xl border-2 border-[#111111] dark:border-stone-500 text-xs font-extrabold opacity-75 whitespace-nowrap ${
          engagementBadge(endedEng).cls
        }`}
      >
        {engagementBadge(endedEng).label}
      </span>
      {endedEng.canReopen && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void decideInvite('reopen')}
          className={`${secondaryBtn} !min-h-9 !h-9 !px-2.5 !py-0 whitespace-nowrap`}
        >
          Vrátit
        </button>
      )}
    </div>
  ) : null;

  // F3/D60: jméno zadavatele dole vlevo na jednom řádku vedle akce vpravo (compact zamezí zalamování akčního tlačítka).
  const byline = (
    <PosterByline
      name={job.poster.name}
      verified={job.poster.licenceVerified === true}
      unverified={job.poster.licenceUnverified === true}
      registryName={job.poster.licenceRegistryName}
      onLicenceClick={hasLicenceBadge ? openLicenceDetail : undefined}
      compact
    />
  );

  const openInterestModal = () => {
    setActionError('');
    setInterestOpen(true);
  };

  // D60: vlastník inzerátu má zájemce schované do detailu; na kartě jen kompaktní jednořádkové tlačítko „Zájemci (N)“.
  const ownerInterestedButton = job.isMine ? (
    <button
      type="button"
      onClick={() => setDetail({ index: 0 })}
      className={`${cardActionBtn} !px-3 whitespace-nowrap ${
        job.interestedCount > 0
          ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#111111] border-[#111111] dark:border-[#111111]'
          : 'bg-white dark:bg-[#252834] hover:bg-stone-100 dark:hover:bg-[#323644] text-[#111111] dark:text-stone-100'
      }`}
    >
      <Users className="w-4 h-4 shrink-0" />
      <span>Zájemci ({job.interestedCount})</span>
    </button>
  ) : null;

  // Aktivní zájem nahrazuje tlačítko „Mám zájem“ přímo na jeho místě v jediném sjednoceném h-11 bloku (nikdy neskočí na druhý řádek).
  const isActiveJobInterest = !job.isMine && !isOffer && !isInvitedToMe && (engStatus === 'pending' || engStatus === 'accepted');
  const interestControl = isActiveJobInterest ? (
    <div className="inline-flex items-stretch h-11 rounded-xl border-2 border-[#111111] dark:border-stone-400 shadow-[2px_2px_0px_#111111] dark:shadow-[2px_2px_0px_#000000] overflow-hidden shrink-0">
      <button
        type="button"
        onClick={openInterestModal}
        title="Zobrazit kontakt zadavatele a možnosti zájmu"
        className={`inline-flex items-center justify-center gap-1 px-2.5 text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer ${
          engStatus === 'accepted'
            ? 'bg-emerald-100 dark:bg-emerald-950 hover:bg-emerald-200 dark:hover:bg-emerald-900 text-emerald-950 dark:text-emerald-200'
            : contacted
              ? 'bg-sky-100 dark:bg-sky-950 hover:bg-sky-200 dark:hover:bg-sky-900 text-sky-950 dark:text-sky-200'
              : 'bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/80 text-emerald-950 dark:text-emerald-200'
        }`}
      >
        {contacted ? <Handshake className={btnIconCls} /> : <Check className={btnIconCls} />}
        <span>{engStatus === 'accepted' ? 'Přijato' : contacted ? 'V kontaktu' : 'Zájem odeslán'}</span>
      </button>
      {!contacted && (
        <button
          type="button"
          disabled={busy}
          onClick={() => setWithdrawOpen(true)}
          aria-label={engStatus === 'accepted' ? 'Odstoupit' : 'Zrušit zájem'}
          title={engStatus === 'accepted' ? 'Odstoupit' : 'Zrušit zájem'}
          className={removeSegmentCls}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  ) : null;

  const bottomRightSlot = preview
    ? null
    : ownerInterestedButton ??
      primaryButton ??
      interestControl ??
      (!job.isMine && !isOffer && engStatus === 'declined' ? endedInline : null);

  const labelFor = (id: string) => CRAFT_CATEGORIES.find((c) => c.id === id)?.label ?? id;

  return (
    <article
      id={preview ? undefined : `job-${job.id}`}
      inert={preview}
      className={`relative rounded-2xl transition-all duration-150 flex flex-col justify-between group bg-white dark:bg-[#1C1E26] border-2 border-[#111111] dark:border-stone-500 shadow-[5px_5px_0px_#111111] dark:shadow-[5px_5px_0px_#000000] ${
        highlighted
          ? 'ring-4 ring-[#FF5733] ring-offset-2 ring-offset-[#FAF6EB] dark:ring-offset-[#121318]'
          : myInterest === 'pending'
            ? 'ring-4 ring-[#FEF08A]/80'
            : myInterest === 'accepted'
              ? 'ring-4 ring-emerald-500/70'
              : ''
      }`}
    >
      {actions.length > 0 && (
        <div className={`absolute top-3 right-3 z-10 ${hoverRevealCls}`}>
          <ActionMenu triggerIcon={Pencil} triggerLabel="Upravit inzerát" actions={actions} />
        </div>
      )}
      <div>
        {!job.imageUrl && (
          <div className={`h-2.5 w-full rounded-t-[14px] border-b-2 border-[#111111] dark:border-stone-500 ${info.topStripClass}`} />
        )}
        {job.imageUrl && (
          <button
            type="button"
            onClick={() => setDetail({ index: 0 })}
            aria-label={`Zobrazit celý inzerát: ${job.title}`}
            className="relative block w-full cursor-pointer"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={job.imageUrl}
              alt={job.title}
              loading="lazy"
              className="aspect-[16/9] w-full object-cover rounded-t-[14px] border-b-2 border-[#111111] dark:border-stone-500 bg-stone-200 dark:bg-[#252834]"
            />
            {photoCount > 1 && (
              <span className={`${badgeCls} absolute bottom-2.5 right-2.5 border-[#111111] bg-[#FFFDF7] text-[#111111] shadow-[2px_2px_0px_#111111]`}>
                <Images className={badgeIconCls} />+{photoCount - 1}
              </span>
            )}
          </button>
        )}

        <div className="p-5 pb-0 flex flex-col gap-3">
          <div className={`flex items-start gap-3 ${actions.length > 0 && !job.imageUrl ? 'pr-12' : ''}`}>
            <IconTip text={info.label} className="mt-0.5">
              <span className={`${typeTileCls} ${info.tileClass}`}>
                <BadgeIcon className={typeTileIconCls} />
              </span>
            </IconTip>
            <h3 className="font-serif font-bold text-lg text-[#111111] dark:text-white leading-snug break-words min-w-0">
              <button type="button" onClick={() => setDetail({ index: 0 })} className="text-left hover:underline cursor-pointer">
                {job.title}
              </button>
            </h3>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {job.crafts.map((craft) => (
              <span
                key={craft}
                className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#FFFDF7] dark:bg-[#262933] text-[#111111] dark:text-stone-200 border-2 border-[#111111] dark:border-stone-500"
              >
                {labelFor(craft)}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs min-w-0">
            {isCulturalMonument ? (
              <IconTip text={job.monumentStatus === 'national_monument' ? 'Národní kulturní památka' : 'Kulturní památka'}>
                <span className="w-6 h-6 rounded-md flex items-center justify-center bg-[#FEF08A] border-2 border-[#111111] dark:border-[#FEF08A]/60">
                  <Church className={`${badgeIconCls} text-[#111111]`} />
                </span>
              </IconTip>
            ) : (
              <MapPin className={`${badgeIconCls} text-[#111111] dark:text-stone-400 shrink-0`} />
            )}
            <span className="font-extrabold text-[#111111] dark:text-white break-words min-w-0">
              {redacted ? job.region : placeLabel(job.monumentName, job.city)}
            </span>
            {job.confidential && !redacted && (
              <IconTip text="Ostatní vidí zkrácenou verzi" className="ml-auto shrink-0">
                <span className={`${badgeCls} border-[#111111] dark:border-stone-400 bg-stone-100 dark:bg-[#252834] text-[#111111] dark:text-stone-100`}>
                  <Lock className={badgeIconCls} />
                  Důvěrná
                </span>
              </IconTip>
            )}
          </div>

          {redacted && <ConfidentialNotice hasPrivateDetails={job.hasPrivateDetails} />}

          {job.description?.trim() && (
            <div className="mb-4">
              <p className="text-sm text-stone-800 dark:text-stone-300 line-clamp-2 leading-relaxed font-medium">{job.description}</p>
              <button
                type="button"
                onClick={() => setDetail({ index: 0 })}
                className="mt-1 text-xs font-extrabold text-[#111111] dark:text-[#FEF08A] underline underline-offset-2 cursor-pointer"
              >
                Zobrazit celý inzerát
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="p-5 pt-3.5 rounded-b-[14px] border-t-2 border-[#111111]/15 dark:border-stone-700 bg-[#FFFDF7]/60 dark:bg-[#15171E]">
        <div className="flex items-center gap-1.5 text-xs text-stone-800 dark:text-stone-300 mb-2.5">
          <Calendar className={`${badgeIconCls} text-[#111111] dark:text-stone-400 shrink-0`} />
          <span className="font-semibold">
            {isOffer ? 'Volno' : 'Termín'}: {formatRange(job.dateFrom, job.dateTo)}
          </span>
        </div>

        {showBusyDays && !isOffer && !job.isMine && job.myBusyDays !== undefined && job.myBusyDays > 0 && (
          <div className={`${cardInfoBox} bg-[#FEF08A]/50 dark:bg-[#FEF08A]/15 border-[#111111] dark:border-[#FEF08A]/50 mb-2.5`}>
            <CalendarOff className={`${badgeIconCls} text-[#111111] dark:text-[#FEF08A] mt-0.5`} />
            <div className="min-w-0 flex-1 leading-snug">
              <span className="text-[11px] font-bold text-stone-600 dark:text-[#FEF08A]/80 mr-1.5">Obsazeno:</span>
              <span className="font-extrabold text-[#111111] dark:text-[#FEF08A] break-words">
                V tomto termínu máš {pluralDays(job.myBusyDays)} obsazeno
              </span>
            </div>
          </div>
        )}

        {/* D51: na kartě jen suma, rozsah („Co je v ceně“) je v detailu */}
        <div className={`${cardInfoBox} bg-emerald-50 dark:bg-emerald-950/60 border-[#111111] dark:border-emerald-500/50 mb-3.5`}>
          <Coins className={`${badgeIconCls} text-emerald-700 dark:text-emerald-400 mt-0.5`} />
          <div className="min-w-0 flex-1 leading-snug">
            <span className="text-[11px] font-bold text-stone-600 dark:text-emerald-300/80 mr-1.5">{isOffer ? 'Moje sazba:' : 'Odměna:'}</span>
            <span className="font-extrabold text-emerald-950 dark:text-emerald-200 break-words">
              {reward.headline}
            </span>
          </div>
        </div>

        {/* Akce nad spodním řádkem (pozvánky, nabídky, případně vrácení odstoupení; zájemci vlastního inzerátu jsou v detailu) */}
        {job.isMine ? null : isInvitedToMe ? (
          <div className="mb-3">
            <div className={`${overlineCls} mb-1.5`}>
              Pozvánka od zadavatele
            </div>
            {inviteExpired ? (
              <>
                <div className="mb-2 text-xs font-bold text-stone-600 dark:text-stone-400">
                  Nepotvrzeno – lhůta vypršela. Ozvi se zadavateli.
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ContactButton disabled={busy} onClick={() => void decideInvite('contact')} />
                  {job.posterContact && (
                    <button type="button" onClick={openInterestModal} className={secondaryBtn}>
                      <Phone className={btnIconCls} />
                      <span>Kontakt</span>
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                {contacted ? (
                  <div className="mb-2">
                    <span
                      className={`${badgeCls} border-[#111111] dark:border-stone-400 ${
                        engagementBadge({ status: 'pending', contactedAt: eng?.contactedAt }).cls
                      }`}
                    >
                      Kontakt navázán
                    </span>
                  </div>
                ) : (
                  eng?.respondBy && (
                    <div className="mb-2 text-xs font-extrabold text-[#111111] dark:text-stone-100">
                      Potvrď do {formatShortDay(eng.respondBy)}
                    </div>
                  )
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" disabled={busy} onClick={() => void decideInvite('accept')} className={primaryBtn}>
                    Přijmout
                  </button>
                  {contacted ? (
                    <NoDealButton disabled={busy} onConfirm={() => void decideInvite('no_deal')} />
                  ) : (
                    <>
                      <button type="button" disabled={busy} onClick={() => void decideInvite('decline')} className={dangerBtn}>
                        Odmítnout
                      </button>
                      <ContactButton disabled={busy} onClick={() => void decideInvite('contact')} />
                    </>
                  )}
                  {job.posterContact && (
                    <button type="button" onClick={openInterestModal} className={secondaryBtn}>
                      <Phone className={btnIconCls} />
                      <span>Kontakt</span>
                    </button>
                  )}
                </div>
              </>
            )}
            {actionError && (
              <div className="mt-2">
                <ErrorBox message={actionError} />
              </div>
            )}
          </div>
        ) : isOffer ? (
          ((engStatus === 'pending' || engStatus === 'accepted') || invites.length > 0) && (
            <div className="space-y-2 mb-3">
              {(engStatus === 'pending' || engStatus === 'accepted') && (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={openInterestModal}
                    className="inline-flex items-center gap-1.5 min-h-9 px-3 py-1 rounded-xl text-xs font-extrabold bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/80 text-emerald-950 dark:text-emerald-200 border-2 border-[#111111] dark:border-stone-400 shadow-[2px_2px_0px_#111111] dark:shadow-[2px_2px_0px_#000000] cursor-pointer"
                  >
                    <Check className={btnIconCls} />
                    <span>Zájem odeslán</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setWithdrawOpen(true)}
                    aria-label="Zrušit zájem"
                    title="Zrušit zájem"
                    className={removeIconBtn}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
              {invites.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                  {invites.map((i) => (
                    <li
                      key={i.engagementId}
                      className="inline-flex items-center gap-1.5 min-h-8 px-2.5 py-1 rounded-xl border-2 border-[#111111] dark:border-stone-500 bg-[#FFFDF7] dark:bg-[#262933] text-[11px] font-extrabold text-[#111111] dark:text-white"
                    >
                      <span className="truncate max-w-[10rem]">{i.jobTitle}</span>
                      <span
                        className={`${badgeCls} border-[#111111] dark:border-stone-400 ${
                          engagementBadge({ ...i, initiatedBy: 'poster' }).cls
                        }`}
                      >
                        {engagementBadge({ ...i, initiatedBy: 'poster' }).label}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        ) : engStatus === 'withdrawn' && endedInline ? (
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            {endedInline}
            {actionError && <ErrorBox message={actionError} />}
          </div>
        ) : null}

        {bottomRightSlot ? (
          <div className="flex items-center justify-between gap-2 mt-3">
            <div className="flex-1 min-w-0">{byline}</div>
            {bottomRightSlot}
          </div>
        ) : (
          <div className="mt-3">{byline}</div>
        )}
        {!isInvitedToMe && engStatus !== 'withdrawn' && actionError && (
          <div className="mt-2">
            <ErrorBox message={actionError} />
          </div>
        )}
        {!job.isMine && !isOffer && engStatus === 'declined' && !noDeal && eng?.initiatedBy !== 'poster' && (
          <div className="mt-2 text-xs font-bold text-stone-500 dark:text-stone-400">
            Zadavatel u tohoto inzerátu vybral jinak.
          </div>
        )}
      </div>
      {detail && (
        <JobDetailModal
          job={job}
          typeInfo={info}
          startIndex={detail.index}
          isLoggedIn={loggedIn}
          onChanged={onChanged}
          onLicenceClick={
            hasLicenceBadge
              ? () => {
                  setDetail(null);
                  setLicenceOpen(true);
                }
              : undefined
          }
          onClose={() => setDetail(null)}
          onLogin={() => {
            setDetail(null);
            onLogin();
          }}
          primaryAction={
            primaryLabel
              ? {
                  label: primaryLabel,
                  onClick: () => {
                    setDetail(null);
                    onRespond(job);
                  },
                }
              : undefined
          }
        />
      )}
      {interestOpen && eng && (
        <MyInterestModal
          job={job}
          busy={busy}
          error={actionError}
          onContact={() => void decideInvite('contact')}
          onNoDeal={() => {
            void decideInvite('no_deal').then((ok) => {
              if (ok) setInterestOpen(false);
            });
          }}
          onWithdraw={() => {
            setActionError('');
            setInterestOpen(false);
            setWithdrawOpen(true);
          }}
          onClose={() => {
            setActionError('');
            setInterestOpen(false);
          }}
        />
      )}
      {licenceOpen && hasLicenceBadge && (
        <LicenceDetailModal
          info={{
            profileId: job.poster.id,
            name: job.poster.name,
            verified: job.poster.licenceVerified === true,
            unverified: job.poster.licenceUnverified === true,
            registryName: job.poster.licenceRegistryName,
            registryUrl: job.poster.licenceRegistryUrl,
            scope: job.poster.licenceScope,
            checkReason: job.poster.licenceCheckReason,
            checkedAt: job.poster.licenceCheckedAt,
          }}
          jobId={job.id}
          isLoggedIn={loggedIn}
          onLogin={() => {
            setDetail(null);
            setLicenceOpen(false);
            onLogin();
          }}
          onClose={() => setLicenceOpen(false)}
        />
      )}
      {closeOpen && (
        <CloseJobModal
          title={job.title}
          interestedCount={job.interestedCount}
          onClose={() => setCloseOpen(false)}
          onConfirm={(reason) => onCloseJob(job, reason)}
        />
      )}
      {deleteOpen && onDeleteJob && (
        <DeleteJobModal title={job.title} onClose={() => setDeleteOpen(false)} onConfirm={(reason) => onDeleteJob(job, reason)} />
      )}
      {withdrawOpen && (
        <WithdrawModal
          isOffer={isOffer}
          onClose={() => setWithdrawOpen(false)}
          onConfirm={(reason) => onWithdraw(job, reason || undefined)}
        />
      )}
    </article>
  );
};
