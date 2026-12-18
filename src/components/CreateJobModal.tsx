'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MvpJobType, MvpMonumentStatus, OwnProfile, PublicJob, RewardType } from '@/types/api';
import { api, ApiError } from '@/lib/api';
import { CRAFT_CATEGORIES, toCraftIds } from '@/lib/crafts';
import { REGIONS } from '@/lib/regions';
import { plural, pluralCraftsmen, todayIso } from '@/lib/format';
import { deleteJobPhoto, downscaleImage, setJobPhotoCaption, uploadJobPhoto } from '@/lib/image';
import {
  ModalShell,
  ErrorBox,
  FieldError,
  SelectBox,
  Pill,
  inputCls,
  DateInput,
  textareaCls,
  labelCls,
  primaryBtn,
  secondaryBtn,
  removeIconBtnSm,
  btnIconCls,
  typeTileCls,
  typeTileIconCls,
} from './ui';
import { INVITE_RESPOND_DAYS } from '@/lib/matching';
import { MAX_DESCRIPTION, MAX_JOB_PHOTOS, MAX_PHOTO_CAPTION } from '@/lib/limits';
import { defaultConfidential, MAX_PRIVATE_DETAILS, redactJob } from '@/lib/confidential';
import { jobPhotoList, LEGACY_PHOTO_ID } from '@/lib/photos';
import { LISTING_NAME_ERROR, listingNameColumns } from '@/lib/names';
import { HammerLogo } from './HammerLogo';
import { Turnstile, TURNSTILE_SITE_KEY } from './Turnstile';
import { JobCard } from './JobCard';
import { ShieldCheck, CheckCircle2, UserCheck, Trash2, Mail, KeyRound, User, Lock, Eye } from 'lucide-react';

interface CreateJobModalProps {
  onClose: () => void;
  /** Po úspěšném vytvoření (nástěnka se znovu načte). */
  onCreated: () => void;
  /** API vrátilo 400 profile=name: otevřít profil. */
  onNeedProfile: () => void;
  /** Předvybraný typ (např. na záložce Nabízím se). */
  initialType?: MvpJobType;
  /** Režim úprav: předvyplní pole, typ inzerátu je neměnný, odesílá PATCH jen se změněnými poli. */
  editJob?: PublicJob;
  /** Po úspěšném uložení úprav (seznam i nástěnka se znovu načtou). */
  onSaved?: () => void;
  /** D40: poptávka jen pro autora této nabídky (přímý inzerát mimo nástěnku); předvyplní obory, termín a kraj z nabídky. */
  directOffer?: PublicJob;
  /** D67: nepřihlášený návštěvník; poslední krok chce jméno a e-mail, kód se zadá tady a účet se založí tiše. */
  anonymous?: boolean;
  /** D67: kód ověřen, relace je vytvořená (rodič nastaví uživatele, inzerát se teprve ukládá). */
  onSignedIn?: (user: OwnProfile) => void;
  /** Otevře VOP (věta o souhlasu u tlačítka). */
  onOpenVop?: () => void;
}

const JOB_TYPES: { id: MvpJobType; label: string; hint: string }[] = [
  { id: 'subcontract_needed', label: 'Hledám subdodavatele', hint: 'Potřebuji výpomoc nebo subdodávku' },
  { id: 'guarantor_needed', label: 'Hledám zaštítění licencí MK ČR', hint: 'Potřebuji restaurátora s licencí' },
  { id: 'craftsman_available', label: 'Nabízím se', hint: 'Mám volno a nabízím své služby' },
];

const REWARD_TYPES: { id: RewardType; label: string }[] = [
  { id: 'negotiable', label: 'Dohodou' },
  { id: 'hourly', label: 'Hodinová sazba' },
  { id: 'piecework', label: 'Úkolově' },
  { id: 'fixed', label: 'Za celou práci' },
];

const TYPE_STYLE: Record<MvpJobType, { icon: React.ComponentType<{ className?: string }>; tile: string }> = {
  subcontract_needed: { icon: HammerLogo, tile: 'bg-emerald-600 text-white' },
  guarantor_needed: { icon: ShieldCheck, tile: 'bg-[#F59E0B] text-[#111111]' },
  craftsman_available: { icon: UserCheck, tile: 'bg-[#2563EB] text-white' },
};

export const CreateJobModal: React.FC<CreateJobModalProps> = ({
  onClose,
  onCreated,
  onNeedProfile,
  initialType,
  editJob,
  onSaved,
  directOffer,
  anonymous = false,
  onSignedIn,
  onOpenVop,
}) => {
  const today = todayIso();
  const isEdit = Boolean(editJob);
  const prefill = editJob ?? directOffer;
  const [jobType, setJobType] = useState<MvpJobType>(editJob?.jobType ?? (directOffer ? 'subcontract_needed' : (initialType ?? 'subcontract_needed')));
  const [title, setTitle] = useState(editJob?.title ?? '');
  const [description, setDescription] = useState(editJob?.description ?? '');
  // D68: null = the user has not touched the switch, so it follows the job type (on for jobs, off for offers).
  const [confidentialChoice, setConfidentialChoice] = useState<boolean | null>(editJob ? editJob.confidential === true : null);
  const [privateDetails, setPrivateDetails] = useState(editJob?.privateDetails ?? '');
  const [showPreview, setShowPreview] = useState(false);
  // D74: offers ("Nabízím se") are never confidential.
  const confidential = jobType !== 'craftsman_available' && (confidentialChoice ?? defaultConfidential(jobType));
  const [crafts, setCrafts] = useState<string[]>(prefill ? toCraftIds(prefill.crafts) : []);
  const [region, setRegion] = useState(prefill?.region ?? REGIONS[0]);
  const [city, setCity] = useState(prefill?.city ?? '');
  const [dateFrom, setDateFrom] = useState(editJob ? editJob.dateFrom : directOffer ? (directOffer.dateFrom < today ? today : directOffer.dateFrom) : '');
  const [dateTo, setDateTo] = useState(prefill?.dateTo ?? '');
  const [monumentStatus, setMonumentStatus] = useState<MvpMonumentStatus>(editJob?.monumentStatus ?? 'cultural_monument');
  const [monumentName, setMonumentName] = useState(editJob?.monumentName ?? '');
  // Legacy row: free-text budgetNote, no structured reward. Nothing is selected until the user picks a type.
  const legacyNote =
    editJob && !editJob.reward && editJob.budgetNote.trim() !== '' && !['Dle dohody', 'Dohodou'].includes(editJob.budgetNote.trim())
      ? editJob.budgetNote
      : null;
  const [rewardType, setRewardType] = useState<RewardType | null>(legacyNote ? null : (editJob?.reward?.type ?? 'negotiable'));
  const [rewardAmount, setRewardAmount] = useState(editJob?.reward?.amount !== undefined ? String(editJob.reward.amount) : '');
  const [rewardScope, setRewardScope] = useState(editJob?.reward?.scope ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notified, setNotified] = useState<number | null>(null);
  // D67: contact step for an anonymous visitor; the draft stays in this component only.
  const needsContact = anonymous && !isEdit && !directOffer;
  const [phase, setPhase] = useState<'form' | 'code'>('form');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [code, setCode] = useState('');
  const [testCode, setTestCode] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [turnstileBroken, setTurnstileBroken] = useState(false);
  // Photos (D45, up to 6): `newPhotos` are downscaled blobs waiting for upload; `removedIds` marks existing photos for deletion (edit).
  const existingPhotos = editJob ? jobPhotoList(editJob) : [];
  const [newPhotos, setNewPhotos] = useState<{ key: string; blob: Blob; preview: string; caption: string }[]>([]);
  // D47: edited captions of existing photos by photo id (only ids whose text differs from the saved one are PATCHed).
  const [captionEdits, setCaptionEdits] = useState<Record<string, string>>({});
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [photoError, setPhotoError] = useState('');
  const [photoWarning, setPhotoWarning] = useState('');
  const previewsRef = useRef<string[]>([]);
  useEffect(
    () => () => {
      previewsRef.current.forEach((u) => URL.revokeObjectURL(u));
    },
    [],
  );
  const keptPhotos = existingPhotos.filter((p) => !removedIds.includes(p.id));
  const photoSlots = MAX_JOB_PHOTOS - keptPhotos.length - newPhotos.length;

  const pickPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setPhotoError('');
    const accepted: { key: string; blob: Blob; preview: string; caption: string }[] = [];
    let failed = 0;
    let over = 0;
    let firstError = '';
    // Only files that downscaled successfully use up a free slot.
    for (const file of files) {
      if (accepted.length >= photoSlots) {
        over++;
        continue;
      }
      try {
        const blob = await downscaleImage(file);
        const preview = URL.createObjectURL(blob);
        previewsRef.current.push(preview);
        accepted.push({ key: preview, blob, preview, caption: '' });
      } catch (err) {
        failed++;
        firstError ||= err instanceof Error ? err.message : '';
      }
    }
    if (failed > 0 || over > 0) {
      if (failed === 1 && accepted.length === 0 && over === 0 && firstError) {
        setPhotoError(firstError);
      } else {
        const parts: string[] = [];
        if (accepted.length > 0) parts.push(`${accepted.length} ${plural(accepted.length, 'fotka přidána', 'fotky přidány', 'fotek přidáno')}`);
        if (failed > 0) parts.push(`${failed} se nepodařilo načíst`);
        if (over > 0) parts.push(`${over} se nevešlo, limit je ${MAX_JOB_PHOTOS}`);
        setPhotoError(`${parts.join(', ')}.`);
      }
    }
    if (accepted.length > 0) setNewPhotos((cur) => [...cur, ...accepted]);
  };

  const removeNewPhoto = (key: string) => {
    setNewPhotos((cur) => cur.filter((p) => p.key !== key));
    URL.revokeObjectURL(key);
    previewsRef.current = previewsRef.current.filter((u) => u !== key);
    setPhotoError('');
  };

  const removeExistingPhoto = (id: string) => {
    setRemovedIds((cur) => [...cur, id]);
    setPhotoError('');
  };

  const captionOf = (p: { id: string; caption?: string }) => captionEdits[p.id] ?? p.caption ?? '';
  const changedCaptions = keptPhotos.filter((p) => p.id !== LEGACY_PHOTO_ID && captionOf(p).trim() !== (p.caption ?? ''));
  const photosChanged = newPhotos.length > 0 || removedIds.length > 0 || changedCaptions.length > 0;

  /** Non-blocking: the listing is already saved when this fails. Deletes first (frees slots), then uploads one by one. */
  const syncPhotos = async (jobId: string): Promise<string> => {
    try {
      for (const id of removedIds) await deleteJobPhoto(jobId, id);
      let captionFailed = false;
      for (const p of changedCaptions) {
        try {
          await setJobPhotoCaption(jobId, p.id, captionOf(p));
        } catch {
          captionFailed = true;
        }
      }
      for (const p of newPhotos) {
        const { photoId } = await uploadJobPhoto(jobId, p.blob);
        // Uploaded: drop it from the pending list now, so a retry never uploads it twice.
        setNewPhotos((cur) => cur.filter((x) => x.key !== p.key));
        const caption = p.caption.trim();
        if (caption && photoId) {
          try {
            await setJobPhotoCaption(jobId, photoId, caption);
          } catch {
            captionFailed = true;
          }
        }
      }
      return captionFailed ? 'Inzerát je uložený, popisek některé fotky se nepodařilo uložit.' : '';
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) return err.message;
      return 'Inzerát je uložený, fotku se nepodařilo nahrát.';
    }
  };
  const isOffer = jobType === 'craftsman_available';

  /** Reward part of the request body; negotiable sends the type only. */
  const rewardBody = (): Record<string, unknown> =>
    rewardType === null
      ? {}
      : rewardType === 'negotiable'
      ? { rewardType }
      : {
          rewardType,
          rewardAmount: rewardAmount.trim() === '' ? undefined : Number(rewardAmount),
          // D56: new rewards are in Kč; an edited legacy EUR reward keeps its currency (no silent 450 € → 450 Kč).
          rewardCurrency: editJob?.reward?.currency ?? 'CZK',
          rewardScope: rewardScope.trim(),
        };

  const toggleCraft = (id: string) =>
    setCrafts((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));

  /** D68: what others will see: the form state as a full PublicJob, run through the same redactJob as the server. */
  const previewJob = (): PublicJob => {
    const from = dateFrom || today;
    const full: PublicJob = {
      id: 'preview',
      title: title.trim() || 'Název inzerátu',
      description: description.trim(),
      jobType,
      monumentStatus,
      ...(monumentName.trim() && !isOffer ? { monumentName: monumentName.trim() } : {}),
      photos: [...existingPhotos.filter((p) => !removedIds.includes(p.id)), ...newPhotos.map((p) => ({ id: p.key, url: p.preview }))],
      crafts,
      region,
      city: city.trim(),
      dateFrom: from,
      dateTo: dateTo || from,
      budgetNote: '',
      ...(rewardType !== null
        ? {
            reward: {
              type: rewardType,
              ...(rewardType !== 'negotiable' && rewardAmount.trim() !== '' ? { amount: Number(rewardAmount), currency: 'CZK' as const, scope: rewardScope.trim() } : {}),
            },
          }
        : {}),
      status: 'active',
      visibility: 'public',
      createdAt: today,
      poster: { id: 'preview', name: 'Ty', group: 'unlicensed' },
      interestedCount: 0,
      confidential: true,
      ...(privateDetails.trim() ? { privateDetails: privateDetails.trim() } : {}),
    };
    return redactJob(full);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setFieldErrors({});
    setBusy(true);
    try {
      if (editJob) {
        const origCrafts = toCraftIds(editJob.crafts);
        const body: Record<string, unknown> = {};
        if (title.trim() !== editJob.title) body.title = title.trim();
        if (description.trim() !== (editJob.description ?? '').trim()) body.description = description.trim();
        if (crafts.length !== origCrafts.length || crafts.some((c) => !origCrafts.includes(c))) body.crafts = crafts;
        if (region !== editJob.region) body.region = region;
        if (city.trim() !== editJob.city) body.city = city.trim();
        if (dateFrom && dateFrom !== editJob.dateFrom) body.dateFrom = dateFrom;
        if (dateTo && dateTo !== editJob.dateTo) body.dateTo = dateTo;
        const orig = editJob.reward;
        const rewardChanged =
          rewardType !== null &&
          (legacyNote !== null ||
          rewardType !== (orig?.type ?? 'negotiable') ||
          (rewardType !== 'negotiable' &&
            (Number(rewardAmount) !== orig?.amount ||
              rewardScope.trim() !== (orig?.scope ?? ''))));
        if (confidential !== (editJob.confidential === true)) body.confidential = confidential;
        if (privateDetails.trim() !== (editJob.privateDetails ?? '').trim()) body.privateDetails = privateDetails.trim();
        if (rewardChanged) Object.assign(body, rewardBody());
        if (Object.keys(body).length > 0) {
          await api<{ job: PublicJob }>(`/api/jobs/${encodeURIComponent(editJob.id)}`, { method: 'PATCH', body });
        }
        const warning = photosChanged ? await syncPhotos(editJob.id) : '';
        if (Object.keys(body).length > 0 || photosChanged) onSaved?.();
        if (warning) {
          setPhotoWarning(warning);
          setNotified(-1);
          return;
        }
        onClose();
        return;
      }
      if (needsContact) await sendListingCode();
      else await createJob();
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  /** Body of a new listing (POST /api/jobs). */
  const newJobBody = (): Record<string, unknown> => ({
    title: title.trim(),
    description: description.trim(),
    jobType,
    ...(isOffer ? {} : { monumentStatus, monumentName: monumentName.trim() || undefined }),
    crafts,
    region,
    city: city.trim(),
    dateFrom,
    dateTo,
    ...rewardBody(),
    confidential,
    ...(privateDetails.trim() ? { privateDetails: privateDetails.trim() } : {}),
    ...(directOffer ? { directOfferId: directOffer.id } : {}),
  });

  const createJob = async () => {
    const data = await api<{ job: PublicJob; notified: number }>('/api/jobs', { method: 'POST', body: newJobBody() });
    if (newPhotos.length > 0) setPhotoWarning(await syncPhotos(data.job.id));
    setNotified(data.notified);
    onCreated();
  };

  const showError = (err: unknown) => {
    if (err instanceof ApiError && err.fieldErrors?.profile === 'name') {
      onNeedProfile();
      return;
    }
    if (err instanceof ApiError) {
      setError(err.fieldErrors && Object.keys(err.fieldErrors).length > 0 ? 'Zkontroluj zvýrazněná pole.' : err.message);
      setFieldErrors(err.fieldErrors ?? {});
    } else {
      setError('Inzerát se nepodařilo uložit.');
    }
  };

  /** D67 step 1: check the draft on the server, then send the code (Turnstile token is single-use). */
  const sendListingCode = async () => {
    if (!listingNameColumns(contactName)) {
      setError('Zkontroluj zvýrazněná pole.');
      setFieldErrors({ name: LISTING_NAME_ERROR });
      return;
    }
    await api('/api/jobs', { method: 'POST', body: { ...newJobBody(), validateOnly: true } });
    try {
      const res = await api<{ ok: true; testCode?: string }>('/api/auth/request-code', {
        method: 'POST',
        body: { email: contactEmail.trim(), purpose: 'listing', ...(turnstileToken ? { turnstileToken } : {}) },
      });
      setTestCode(res.testCode ?? '');
      setCode(res.testCode ?? '');
      setPhase('code');
    } finally {
      // Single-use: drop it now; a remounted widget (back from the code step) issues a new one.
      setTurnstileToken('');
      setTurnstileReset((n) => n + 1);
    }
  };

  /** D67 step 2: the code creates the account silently, then the draft is posted. */
  const confirmListingCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setFieldErrors({});
    setBusy(true);
    let signedIn = false;
    try {
      const data = await api<{ user: OwnProfile }>('/api/auth/verify-code', {
        method: 'POST',
        body: { email: contactEmail.trim(), code: code.trim(), consent: true, source: 'listing', name: contactName.trim() },
      });
      signedIn = true;
      onSignedIn?.(data.user);
      await createJob();
    } catch (err) {
      // After sign-in the visitor is a user: back to the form (without the contact step) to fix the listing.
      if (signedIn || (err instanceof ApiError && err.fieldErrors?.name)) setPhase('form');
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  if (notified !== null) {
    return (
      <ModalShell onClose={onClose}>
        <div className="py-8 text-center">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-800 border-2 border-[#111111] shadow-[3px_3px_0px_#111111] rounded-2xl flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 className="font-serif text-xl font-bold text-[#111111] dark:text-white mb-1">
            {isEdit ? (photoWarning ? 'Změny jsou uložené, fotka ne.' : 'Změny jsou uložené.') : directOffer ? `Poptávka je odeslaná: ${directOffer.poster.name}.` : isOffer ? 'Nabídka je venku.' : `Inzerát je venku. Upozornili jsme ${pluralCraftsmen(notified)}.`}
          </h3>
          {phase === 'code' && contactEmail.trim() && (
            <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">
              Odpovědi ti pošleme na {contactEmail.trim()}. Kontakty a Adresář nastavíš v Můj profil.
            </p>
          )}
          {photoWarning && (
            <div className="mt-3 text-left">
              <ErrorBox message={photoWarning} />
            </div>
          )}
          <div className="mt-5">
            <button type="button" onClick={onClose} className={primaryBtn}>
              Zavřít
            </button>
          </div>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell onClose={onClose} maxWidth="max-w-2xl" labelledBy="create-title">
      <div className="mb-4 pr-10">
        <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#FEF08A] border border-[#111111] text-xs font-extrabold uppercase tracking-wider text-[#111111] mb-1.5">
          {isEdit ? 'Úprava' : directOffer ? 'Poptat spolupráci' : 'Nový inzerát'}
        </span>
        <h2 id="create-title" className="font-serif text-xl sm:text-2xl font-bold text-[#111111] dark:text-white">
          {isEdit ? 'Upravit inzerát' : directOffer ? `Poptávka pro ${directOffer.poster.name}` : isOffer ? 'Přidat nabídku' : 'Přidat zakázku'}
        </h2>
      </div>

      {directOffer && (
        <div className="mb-4 p-3 rounded-xl bg-[#FEF08A]/70 dark:bg-[#FEF08A]/15 border-2 border-[#111111] dark:border-[#FEF08A]/50 text-xs font-extrabold text-[#111111] dark:text-[#FEF08A]">
          Poptávka se pošle jen {directOffer.poster.name} a na nástěnce nebude. Na potvrzení má {INVITE_RESPOND_DAYS} dny.
        </div>
      )}

      {phase === 'code' ? (
        <form onSubmit={confirmListingCode} className="space-y-4">
          <p className="text-sm font-semibold text-[#111111] dark:text-stone-200">
            Poslali jsme kód na <span className="font-extrabold">{contactEmail.trim()}</span>. Zadej ho a inzerát se zveřejní.
          </p>
          {testCode && (
            <div role="status" className="p-3 rounded-xl bg-[#FEF08A] border-2 border-[#111111] text-xs font-extrabold text-[#111111]">
              Testovací režim: tvůj kód je {testCode}
            </div>
          )}
          <div>
            <label htmlFor="listing-code" className={labelCls}>
              6místný kód z e-mailu
            </label>
            <div className="relative">
              <KeyRound className={`${btnIconCls} absolute left-3.5 top-1/2 -translate-y-1/2 text-[#111111] dark:text-stone-300 pointer-events-none`} />
              <input
                id="listing-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoFocus
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className={`${inputCls} pl-10 tracking-[0.4em]`}
              />
            </div>
            <FieldError message={fieldErrors.code} />
          </div>
          {error && <ErrorBox message={error} />}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setPhase('form');
                setCode('');
                setTestCode('');
                setError('');
                setFieldErrors({});
              }}
              className="text-xs font-extrabold underline underline-offset-2 text-[#111111] dark:text-stone-200 cursor-pointer"
            >
              Zpět k inzerátu
            </button>
            <button type="submit" disabled={busy || code.length !== 6} className={primaryBtn}>
              {busy ? 'Zveřejňuji…' : 'Zveřejnit inzerát'}
            </button>
          </div>
        </form>
      ) : (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <span className={labelCls}>Typ inzerátu</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {JOB_TYPES.filter((t) => (!isEdit || t.id === jobType) && !(directOffer && t.id === 'craftsman_available')).map((t) => {
              const selected = jobType === t.id;
              const { icon: Icon, tile } = TYPE_STYLE[t.id];
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={selected}
                  disabled={isEdit}
                  onClick={() => setJobType(t.id)}
                  className={`flex items-center gap-3 p-3 text-left rounded-xl border-2 border-[#111111] dark:border-stone-500 transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#FEF08A] dark:bg-[#FEF08A]/20 shadow-[3px_3px_0px_#111111] dark:shadow-[3px_3px_0px_#000000]'
                      : 'bg-[#FFFDF7] dark:bg-[#121318] hover:bg-stone-100 dark:hover:bg-[#262933]'
                  }`}
                >
                  <span
                    className={`${typeTileCls} ${tile}`}
                  >
                    <Icon className={typeTileIconCls} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-extrabold text-[#111111] dark:text-white">{t.label}</span>
                    <span className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">{t.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="job-title" className={labelCls}>
            Název *
          </label>
          <input
            id="job-title"
            type="text"
            required
            maxLength={120}
            placeholder="např. Obnova štukové výzdoby fasády"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputCls}
          />
          <FieldError message={fieldErrors.title} />
        </div>

        <div>
          <label htmlFor="job-description" className={labelCls}>
            Popis práce (nepovinné)
          </label>
          <textarea
            id="job-description"
            rows={5}
            maxLength={MAX_DESCRIPTION}
            placeholder="Co je třeba udělat, o jaký objekt jde, v jakém je stavu, jaký je přístup na místo…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={textareaCls}
          />
          <div className="mt-1 flex items-center justify-between gap-2">
            <FieldError message={fieldErrors.description} />
            <span className="ml-auto text-[11px] font-bold text-stone-600 dark:text-stone-400">
              {description.length} / {MAX_DESCRIPTION}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {jobType !== 'craftsman_available' && (
          <label className="flex items-start gap-3 text-sm font-bold text-[#111111] dark:text-stone-100 cursor-pointer">
            <input
              type="checkbox"
              checked={confidential}
              onChange={(e) => setConfidentialChoice(e.target.checked)}
              className="w-5 h-5 mt-0.5 shrink-0 accent-[#111111] dark:accent-[#FEF08A] cursor-pointer"
            />
            <span className="min-w-0">
              <span className="block">Důvěrná poptávka</span>
              <span className="block text-xs font-medium text-stone-600 dark:text-stone-400 mt-0.5 leading-snug">
                Název, popis, obory, kraj a odměnu uvidí všichni, piš je proto obecně. Jméno, obec, objekt, přesný termín a fotky uvidí jen ten, koho přijmeš.
              </span>
            </span>
          </label>
          )}
          <div>
            <label htmlFor="job-private-details" className={labelCls}>
              Podrobnosti pro přijatého (nepovinné)
            </label>
            <textarea
              id="job-private-details"
              rows={3}
              maxLength={MAX_PRIVATE_DETAILS}
              value={privateDetails}
              onChange={(e) => setPrivateDetails(e.target.value)}
              className={textareaCls}
            />
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-stone-600 dark:text-stone-400">Uvidíš je jen ty a řemeslník, kterého přijmeš.</span>
              <span className="ml-auto text-[11px] font-bold text-stone-600 dark:text-stone-400">
                {privateDetails.length} / {MAX_PRIVATE_DETAILS}
              </span>
            </div>
            <FieldError message={fieldErrors.privateDetails} />
          </div>
          {confidential && (
            <div className="space-y-3">
              <button type="button" onClick={() => setShowPreview((v) => !v)} aria-expanded={showPreview} className={secondaryBtn}>
                {showPreview ? <Lock className={btnIconCls} /> : <Eye className={btnIconCls} />}
                <span>Takhle to uvidí ostatní</span>
              </button>
              {showPreview && (
                <JobCard
                  preview
                  job={previewJob()}
                  onRespond={() => {}}
                  onWithdraw={async () => {}}
                  onCloseJob={async () => {}}
                  onChanged={() => {}}
                  onEdit={() => {}}
                  onLogin={() => {}}
                  isLoggedIn={false}
                  showBusyDays={false}
                />
              )}
            </div>
          )}
        </div>

        <div>
          <span className={labelCls}>{isOffer ? 'Moje obory * (alespoň jeden)' : 'Požadované obory * (alespoň jeden)'}</span>
          <div className="flex flex-wrap gap-2">
            {CRAFT_CATEGORIES.map((c) => (
              <Pill key={c.id} checked={crafts.includes(c.id)} onChange={() => toggleCraft(c.id)}>
                {c.label}
              </Pill>
            ))}
          </div>
          <FieldError message={fieldErrors.crafts} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="job-region" className={labelCls}>
              Kraj *
            </label>
            <SelectBox id="job-region" value={region} onChange={(e) => setRegion(e.target.value)}>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </SelectBox>
            <FieldError message={fieldErrors.region} />
          </div>
          <div>
            <label htmlFor="job-city" className={labelCls}>
              Město / obec *
            </label>
            <input
              id="job-city"
              type="text"
              required
              maxLength={60}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={inputCls}
            />
            <FieldError message={fieldErrors.city} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="min-w-0">
            <label htmlFor="job-from" className={labelCls}>
              {isOffer ? 'Volno od *' : 'Termín od *'}
            </label>
            <DateInput
              id="job-from"
              required
              min={editJob && editJob.dateFrom < today ? editJob.dateFrom : today}
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                if (dateTo && e.target.value > dateTo) setDateTo(e.target.value);
              }}
            />
            <FieldError message={fieldErrors.dateFrom} />
          </div>
          <div className="min-w-0">
            <label htmlFor="job-to" className={labelCls}>
              {isOffer ? 'Volno do *' : 'Termín do *'}
            </label>
            <DateInput
              id="job-to"
              required
              min={dateFrom || today}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
            <FieldError message={fieldErrors.dateTo} />
          </div>
        </div>

        {!isOffer && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="job-monument" className={labelCls}>
              Jde o kulturní památku?
            </label>
            <SelectBox
              id="job-monument"
              value={monumentStatus}
              disabled={isEdit}
              className="disabled:opacity-60 disabled:cursor-not-allowed"
              onChange={(e) => setMonumentStatus(e.target.value as MvpMonumentStatus)}
            >
              <option value="cultural_monument">Ano – Kulturní památka (vyžaduje licenci MK)</option>
              <option value="national_monument">Ano – Národní kulturní památka</option>
              <option value="historic_unregistered">Ne – Běžný historický objekt (bez licence)</option>
              <option value="craft_work">Ne – Běžná řemeslná zakázka / replika</option>
            </SelectBox>
            <FieldError message={fieldErrors.monumentStatus} />
          </div>
          <div>
            <label htmlFor="job-monument-name" className={labelCls}>
              Název objektu (nepovinné)
            </label>
            <input
              id="job-monument-name"
              type="text"
              maxLength={120}
              placeholder="např. Zámek Lednice"
              value={monumentName}
              disabled={isEdit}
              onChange={(e) => setMonumentName(e.target.value)}
              className={`${inputCls} disabled:opacity-60 disabled:cursor-not-allowed`}
            />
            <FieldError message={fieldErrors.monumentName} />
          </div>
        </div>
        )}

        <div>
          <span className={labelCls}>{isOffer ? 'Moje sazba' : 'Odměna'}</span>
          {legacyNote && rewardType === null && (
            <p className="mb-2 text-xs font-semibold text-stone-600 dark:text-stone-300 break-words">Původní odměna: {legacyNote}</p>
          )}
          <div className="flex flex-wrap gap-2">
            {REWARD_TYPES.map((t) => (
              <Pill key={t.id} checked={rewardType === t.id} onChange={() => setRewardType(t.id)}>
                {t.label}
              </Pill>
            ))}
          </div>
          <FieldError message={fieldErrors.rewardType} />
          {rewardType !== null && rewardType !== 'negotiable' && (
            <div className="mt-3 space-y-3.5">
              <div>
                <div>
                  <label htmlFor="job-reward-amount" className={labelCls}>
                    {rewardType === 'hourly'
                      ? 'Částka za hodinu (Kč) *'
                      : rewardType === 'piecework'
                        ? 'Částka za jednotku / úkol (Kč) *'
                        : 'Částka za celou práci (Kč) *'}
                  </label>
                  <input
                    id="job-reward-amount"
                    type="number"
                    inputMode="numeric"
                    required
                    min={1}
                    max={10000000}
                    step={1}
                    value={rewardAmount}
                    onChange={(e) => setRewardAmount(e.target.value)}
                    className={inputCls}
                  />
                  <FieldError message={fieldErrors.rewardAmount} />
                </div>
              </div>
              <div>
                <label htmlFor="job-reward-scope" className={labelCls}>
                  {rewardType === 'piecework'
                    ? 'Za co se platí (jednotka, rozsah) *'
                    : rewardType === 'fixed'
                      ? 'Co se za odměnu očekává *'
                      : 'Co se za odměnu očekává (nepovinné)'}
                </label>
                <textarea
                  id="job-reward-scope"
                  rows={4}
                  required={rewardType === 'fixed' || rewardType === 'piecework'}
                  minLength={rewardType === 'fixed' || rewardType === 'piecework' ? 20 : undefined}
                  maxLength={1000}
                  placeholder={rewardType === 'piecework' ? 'např. za 1 m² zlacení, materiál ano/ne' : 'rozsah, množství, výstup, materiál ano/ne'}
                  value={rewardScope}
                  onChange={(e) => setRewardScope(e.target.value)}
                  className={textareaCls}
                />
                <p className="mt-1 text-[11px] font-semibold text-stone-600 dark:text-stone-400">Každou položku napiš na nový řádek.</p>
                <FieldError message={fieldErrors.rewardScope} />
              </div>
            </div>
          )}
        </div>

        <div>
          <span className={labelCls}>Fotky (nepovinné, nejvýše {MAX_JOB_PHOTOS})</span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {keptPhotos.map((p) => (
              <div key={p.id} className="relative min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="Fotka inzerátu" className="w-full aspect-[3/2] object-cover rounded-xl border-2 border-[#111111] dark:border-stone-500" />
                <button
                  type="button"
                  onClick={() => removeExistingPhoto(p.id)}
                  aria-label="Odebrat fotku"
                  className={`absolute top-1.5 right-1.5 ${removeIconBtnSm}`}
                >
                  <Trash2 className={btnIconCls} />
                </button>
                {p.id !== LEGACY_PHOTO_ID && (
                  <input
                    type="text"
                    value={captionOf(p)}
                    onChange={(e) => setCaptionEdits((cur) => ({ ...cur, [p.id]: e.target.value }))}
                    maxLength={MAX_PHOTO_CAPTION}
                    placeholder="Popisek (nepovinné)"
                    aria-label="Popisek fotky"
                    className="mt-1.5 w-full h-8 px-2 rounded-lg border-2 border-[#111111] dark:border-stone-500 bg-white dark:bg-[#252834] text-xs font-semibold text-[#111111] dark:text-white"
                  />
                )}
              </div>
            ))}
            {newPhotos.map((p) => (
              <div key={p.key} className="relative min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt="Náhled fotky" className="w-full aspect-[3/2] object-cover rounded-xl border-2 border-[#111111] dark:border-stone-500" />
                <button
                  type="button"
                  onClick={() => removeNewPhoto(p.key)}
                  aria-label="Odebrat fotku"
                  className={`absolute top-1.5 right-1.5 ${removeIconBtnSm}`}
                >
                  <Trash2 className={btnIconCls} />
                </button>
                <input
                  type="text"
                  value={p.caption}
                  onChange={(e) => setNewPhotos((cur) => cur.map((x) => (x.key === p.key ? { ...x, caption: e.target.value } : x)))}
                  maxLength={MAX_PHOTO_CAPTION}
                  placeholder="Popisek (nepovinné)"
                  aria-label="Popisek fotky"
                  className="mt-1.5 w-full h-8 px-2 rounded-lg border-2 border-[#111111] dark:border-stone-500 bg-white dark:bg-[#252834] text-xs font-semibold text-[#111111] dark:text-white"
                />
              </div>
            ))}
          </div>
          {photoSlots > 0 && (
            <label className={`${secondaryBtn} cursor-pointer ${keptPhotos.length + newPhotos.length > 0 ? 'mt-3' : ''}`}>
              {keptPhotos.length + newPhotos.length > 0 ? 'Přidat další' : 'Vybrat fotky'}
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={pickPhotos} className="sr-only" />
            </label>
          )}
          <p className="mt-1 text-[11px] font-semibold text-stone-600 dark:text-stone-400">
            JPEG, PNG nebo WebP. Fotky se před nahráním zmenší. První fotka je na kartě.
          </p>
          {photoError && <p className="mt-1 text-xs font-bold text-red-700 dark:text-red-400">{photoError}</p>}
        </div>

        {needsContact && (
          <div className="space-y-3 p-4 rounded-xl border-2 border-[#111111] dark:border-stone-500 bg-white/60 dark:bg-white/5">
            <div>
              <label htmlFor="listing-name" className={labelCls}>
                Jméno nebo firma
              </label>
              <div className="relative">
                <User className={`${btnIconCls} absolute left-3.5 top-1/2 -translate-y-1/2 text-[#111111] dark:text-stone-300 pointer-events-none`} />
                <input
                  id="listing-name"
                  type="text"
                  required
                  minLength={3}
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Jan Novák nebo Ateliér Novák s.r.o."
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className={`${inputCls} pl-10`}
                />
              </div>
              <FieldError message={fieldErrors.name} />
            </div>
            <div>
              <label htmlFor="listing-email" className={labelCls}>
                Kam ti pošleme odpovědi?
              </label>
              <div className="relative">
                <Mail className={`${btnIconCls} absolute left-3.5 top-1/2 -translate-y-1/2 text-[#111111] dark:text-stone-300 pointer-events-none`} />
                <input
                  id="listing-email"
                  type="email"
                  required
                  maxLength={200}
                  autoComplete="email"
                  placeholder="jmeno@domena.cz"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className={`${inputCls} pl-10`}
                />
              </div>
              <FieldError message={fieldErrors.email} />
              <p className="mt-1 text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                Pošleme ti kód pro potvrzení. Heslo nepotřebuješ; v Adresáři nebudeš, dokud to nezapneš v profilu.
              </p>
            </div>
            <Turnstile onToken={setTurnstileToken} resetKey={turnstileReset} onLoadError={() => setTurnstileBroken(true)} />
            {turnstileBroken && (
              <p className="text-xs font-bold text-red-700 dark:text-red-400">
                Ověření proti robotům se nenačetlo. Vypni blokování obsahu pro tuto stránku a zkus to znovu.
              </p>
            )}
            <FieldError message={fieldErrors.turnstile} />
          </div>
        )}

        {error && <ErrorBox message={error} />}

        {needsContact && (
          <p className="text-xs font-semibold text-stone-700 dark:text-stone-300 text-right">
            Zveřejněním souhlasíš s{' '}
            <button type="button" onClick={onOpenVop} className="underline underline-offset-2 font-extrabold cursor-pointer">
              VOP
            </button>{' '}
            a se zpracováním osobních údajů.
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtn}>
            Zrušit
          </button>
          <button
            type="submit"
            disabled={busy || (needsContact && Boolean(TURNSTILE_SITE_KEY) && !turnstileToken && !turnstileBroken)}
            className={primaryBtn}
          >
            {busy ? (needsContact ? 'Odesílám kód…' : 'Ukládám…') : isEdit ? 'Uložit změny' : directOffer ? 'Poslat poptávku' : 'Zveřejnit inzerát'}
          </button>
        </div>
      </form>
      )}
    </ModalShell>
  );
};
