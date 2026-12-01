'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FeatureFlags, LicenceBadgeStyle, OwnProfile } from '@/types/api';
import { api, ApiError } from '@/lib/api';
import { CRAFT_CATEGORIES } from '@/lib/crafts';
import { PROFILE_REGIONS } from '@/lib/regions';
import { unreadLabel } from '@/lib/format';
import { phoneDigits } from '@/lib/phone';
import {
  ErrorBox,
  FieldError,
  Pill,
  cardCls,
  inputCls,
  textareaCls,
  labelCls,
  primaryBtn,
  secondaryBtn,
  dangerBtn,
  headerIconBtn,
  removeIconBtn,
  btnIconCls,
  BackToBoardButton,
  LicenceMark,
} from './ui';
import { stripTitles } from '@/lib/names';
import {
  AtSign,
  BadgeCheck,
  Bell,
  Briefcase,
  ChevronDown,
  Globe,
  MessageCircle,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';

interface ProfilePageProps {
  user: OwnProfile;
  onUserChange: (user: OwnProfile) => void;
  onBack: () => void;
  onOpenMyJobs: () => void;
  onLogout: () => Promise<void>;
  /** Krátká výzva nad formulářem (např. po přihlášení bez jména a oborů). */
  hint?: string;
  /** Počet nepřečtených upozornění. */
  unreadCount: number;
  onOpenNotifications: () => void;
  /** D62: runtime feature switche (ovládací karta jen pro správce). */
  features: FeatureFlags;
  onFeaturesChange: (next: FeatureFlags) => void;
}

const LICENCE_BADGE_OPTIONS: { value: LicenceBadgeStyle; label: string }[] = [
  { value: 'pill', label: 'Štítek MK ČR' },
  { value: 'shield', label: 'Zelený štít' },
  { value: 'rosette', label: 'Rozeta' },
];

type LinkKey = 'portfolio' | 'instagram' | 'whatsapp';

const LINK_SERVICES: { key: LinkKey; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'portfolio', label: 'Web / portfolio', Icon: Globe },
  { key: 'instagram', label: 'Instagram', Icon: AtSign },
  { key: 'whatsapp', label: 'WhatsApp', Icon: MessageCircle },
];

const LINK_INPUT_ID: Record<LinkKey, string> = {
  portfolio: 'pf-portfolio',
  instagram: 'pf-instagram',
  whatsapp: 'pf-whatsapp',
};

const Toggle: React.FC<{
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}> = ({ checked, onChange, label, description, disabled = false }) => (
  <label
    className={`flex items-start gap-3 text-sm font-bold text-[#111111] dark:text-stone-100 ${
      disabled ? 'opacity-60 cursor-wait' : 'cursor-pointer'
    }`}
  >
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="w-5 h-5 mt-0.5 shrink-0 accent-[#111111] dark:accent-[#FEF08A] cursor-pointer disabled:cursor-wait"
    />
    <span className="min-w-0">
      <span className="block">{label}</span>
      {description && (
        <span className="block text-xs font-medium text-stone-600 dark:text-stone-400 mt-0.5 leading-snug">
          {description}
        </span>
      )}
    </span>
  </label>
);

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  onUserChange,
  onBack,
  onOpenMyJobs,
  onLogout,
  hint,
  unreadCount,
  onOpenNotifications,
  features,
  onFeaturesChange,
}) => {
  const [firstName, setFirstName] = useState(user.firstName ?? '');
  const [lastName, setLastName] = useState(user.lastName ?? '');
  const [companyName, setCompanyName] = useState(user.companyName ?? '');
  const [phone, setPhone] = useState(user.phone ?? '');
  const [waSame, setWaSame] = useState(
    !!user.whatsapp &&
      !user.whatsapp.startsWith('@') &&
      !!user.phone &&
      user.whatsapp.replace(/\D/g, '') === phoneDigits(user.phone)
  );
  // D55: více krajů; „Celá ČR“ je samostatná volba (uloženo jako kraje oddělené „, “).
  const [regions, setRegions] = useState<string[]>(
    (user.region || 'Celá ČR')
      .split(', ')
      .filter((r) => PROFILE_REGIONS.includes(r))
  );
  const [crafts, setCrafts] = useState<string[]>(user.crafts);
  const [experienceText, setExperienceText] = useState(user.experienceText);
  const [portfolioUrl, setPortfolioUrl] = useState(user.portfolioUrl ?? '');
  const [licenceNumber, setLicenceNumber] = useState(user.licenceNumber ?? '');
  const [acceptingJobs, setAcceptingJobs] = useState(user.acceptingJobs);
  const [emailDigest, setEmailDigest] = useState(user.emailDigest);
  const [instagram, setInstagram] = useState(user.instagram ?? '');
  const [whatsapp, setWhatsapp] = useState(user.whatsapp ?? '');
  const [directoryVisible, setDirectoryVisible] = useState(user.directoryVisible);

  // D65: odkazy se zobrazují jen vyplněné nebo přidané; ostatní nabízí volba „Přidat odkaz“.
  const [shownLinks, setShownLinks] = useState<LinkKey[]>(() => {
    const out: LinkKey[] = [];
    if (user.portfolioUrl) out.push('portfolio');
    if (user.instagram) out.push('instagram');
    if (user.whatsapp) out.push('whatsapp');
    return out;
  });
  const [linkPickerOpen, setLinkPickerOpen] = useState(false);
  const [focusLink, setFocusLink] = useState<LinkKey | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toggleBusy, setToggleBusy] = useState(false);
  const toggleLock = useRef(false);
  const [toggleError, setToggleError] = useState('');
  const [toggleSaved, setToggleSaved] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [loadError, setLoadError] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSaved, setPwSaved] = useState(false);
  const [pwFieldErrors, setPwFieldErrors] = useState<Record<string, string>>({});
  const [licBusy, setLicBusy] = useState(false);
  const [licError, setLicError] = useState('');
  const [ffBusy, setFfBusy] = useState(false);
  const [ffError, setFfError] = useState('');
  const [ffSaved, setFfSaved] = useState(false);

  useEffect(() => {
    if (!focusLink) return;
    document.getElementById(LINK_INPUT_ID[focusLink])?.focus();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFocusLink(null);
  }, [focusLink]);

  const addLink = (key: LinkKey) => {
    setShownLinks((prev) => (prev.includes(key) ? prev : [...prev, key]));
    setLinkPickerOpen(false);
    setFocusLink(key);
  };

  const removeLink = (key: LinkKey) => {
    if (key === 'portfolio') setPortfolioUrl('');
    if (key === 'instagram') setInstagram('');
    if (key === 'whatsapp') setWhatsapp('');
    setShownLinks((prev) => prev.filter((k) => k !== key));
  };

  // Přepínače v „Dalším nastavení“ se ukládají hned, každý samostatným PUT s jediným polem.
  const saveSetting = async (
    body: { directoryVisible?: boolean; acceptingJobs?: boolean; emailDigest?: boolean },
    apply: () => void,
    rollback: () => void
  ) => {
    // Synchronní zámek: druhý klik dřív, než se vykreslí `disabled`, se ignoruje a nic se nezmění.
    if (toggleLock.current) return;
    toggleLock.current = true;
    apply();
    setToggleError('');
    setToggleSaved(false);
    setToggleBusy(true);
    try {
      const data = await api<{ profile: OwnProfile }>('/api/profile', { method: 'PUT', body });
      onUserChange(data.profile);
      setToggleSaved(true);
    } catch (err) {
      rollback();
      setToggleError(err instanceof ApiError ? err.message : 'Nastavení se nepodařilo uložit.');
    } finally {
      toggleLock.current = false;
      setToggleBusy(false);
    }
  };

  const saveFeature = async <K extends keyof FeatureFlags>(key: K, value: FeatureFlags[K]) => {
    if (ffBusy) return;
    setFfError('');
    setFfSaved(false);
    setFfBusy(true);
    try {
      const data = await api<{ ok: true; features: FeatureFlags }>('/api/features', {
        method: 'PUT',
        body: { features: { [key]: value } },
      });
      onFeaturesChange(data.features);
      setFfSaved(true);
    } catch (err) {
      setFfError(err instanceof ApiError ? err.message : 'Nastavení funkcí se nepodařilo uložit.');
    } finally {
      setFfBusy(false);
    }
  };

  const recheckLicence = async () => {
    if (licBusy) return;
    setLicError('');
    setLicBusy(true);
    try {
      const data = await api<{ profile: OwnProfile }>('/api/profile/licence-check', { method: 'POST' });
      onUserChange(data.profile);
    } catch (err) {
      setLicError(err instanceof ApiError ? err.message : 'Povolení se nepodařilo ověřit.');
    } finally {
      setLicBusy(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwBusy) return;
    setPwError('');
    setPwSaved(false);
    setPwFieldErrors({});
    setPwBusy(true);
    try {
      const data = await api<{ user: OwnProfile }>('/api/auth/password', {
        method: 'POST',
        body: user.hasPassword ? { currentPassword, newPassword } : { newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setPwSaved(true);
      onUserChange(data.user);
    } catch (err) {
      if (err instanceof ApiError) {
        setPwError(err.message);
        setPwFieldErrors(err.fieldErrors ?? {});
      } else {
        setPwError('Heslo se nepodařilo uložit.');
      }
    } finally {
      setPwBusy(false);
    }
  };

  const refresh = async () => {
    setLoadError('');
    try {
      const data = await api<{ profile: OwnProfile }>('/api/profile');
      onUserChange(data.profile);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Profil se nepodařilo načíst.');
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    // jednou při otevření
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleRegion = (r: string) =>
    setRegions((prev) =>
      r === 'Celá ČR'
        ? prev.includes(r)
          ? []
          : [r]
        : prev.includes(r)
          ? prev.filter((x) => x !== r)
          : [...prev.filter((x) => x !== 'Celá ČR'), r]
    );

  const toggleCraft = (id: string) =>
    setCrafts((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaved(false);
    setSaveError('');
    setFieldErrors({});
    setSaving(true);
    try {
      const data = await api<{ profile: OwnProfile }>('/api/profile', {
        method: 'PUT',
        body: {
          firstName: stripTitles(firstName),
          lastName: stripTitles(lastName),
          companyName: companyName.trim(),
          phone: phone.trim(),
          region: regions.length === 0 ? 'Celá ČR' : PROFILE_REGIONS.filter((r) => regions.includes(r)).join(', '),
          crafts,
          experienceText: experienceText.trim(),
          portfolioUrl: portfolioUrl.trim(),
          licenceNumber: licenceNumber.trim(),
          instagram: instagram.trim(),
          whatsapp: waSame && phone.trim() ? phone.trim() : whatsapp.trim(),
        },
      });
      onUserChange(data.profile);
      setSaved(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setSaveError(err.fieldErrors && Object.keys(err.fieldErrors).length > 0 ? 'Zkontroluj zvýrazněná pole.' : err.message);
        setFieldErrors(err.fieldErrors ?? {});
      } else {
        setSaveError('Profil se nepodařilo uložit.');
      }
    } finally {
      setSaving(false);
    }
  };

  const availableLinks = LINK_SERVICES.filter(
    (s) => !shownLinks.includes(s.key) && !(s.key === 'whatsapp' && waSame && phone.trim() !== '')
  );

  const sectionTitle = 'font-serif text-lg font-bold text-[#111111] dark:text-white mb-3';

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex-1 w-full relative z-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <BackToBoardButton onClick={onBack} />
          <button type="button" onClick={onOpenMyJobs} className={secondaryBtn}>
            <Briefcase className="w-4 h-4 shrink-0" />
            <span>Moje zakázky</span>
          </button>
        </div>
        <button type="button" onClick={() => void onLogout()} className={dangerBtn}>
          Odhlásit
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenNotifications}
        className={`w-full flex items-center justify-between gap-3 p-4 rounded-2xl border-2 border-[#111111] dark:border-stone-500 text-left text-xs sm:text-sm font-extrabold text-[#111111] dark:text-white cursor-pointer transition-all hover:translate-x-[1px] hover:translate-y-[1px] ${
          unreadCount > 0
            ? 'bg-[#FFE4DE] dark:bg-[#4A180D] shadow-[3px_3px_0px_#111111] hover:shadow-[2px_2px_0px_#111111]'
            : 'bg-white dark:bg-[#1C1E26] shadow-[2px_2px_0px_#111111] hover:shadow-[1px_1px_0px_#111111]'
        }`}
      >
        <span className="flex items-center gap-3">
          <span
            className={`relative w-9 h-9 rounded-xl border-2 border-[#111111] flex items-center justify-center shrink-0 ${
              unreadCount > 0 ? 'bg-[#FF5733] text-white' : 'bg-[#FEF08A] text-[#111111]'
            }`}
          >
            <Bell className="w-4 h-4" />
          </span>
          <span>{unreadCount > 0 ? `Máš ${unreadLabel(unreadCount)}` : 'Upozornění'}</span>
          {unreadCount > 0 && (
            <span className="min-w-6 h-6 px-2 rounded-full bg-[#FF5733] text-white border-2 border-[#111111] dark:border-white text-xs font-extrabold inline-flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </span>
        <span className="underline underline-offset-4 decoration-2 shrink-0">{unreadCount > 0 ? 'Zobrazit' : 'Otevřít'}</span>
      </button>

      {hint && (
        <div role="status" className="p-4 rounded-2xl bg-white dark:bg-[#252834] border-2 border-[#111111] dark:border-stone-500 shadow-[3px_3px_0px_#111111] text-xs sm:text-sm font-extrabold text-[#111111] dark:text-white">
          {hint}
        </div>
      )}

      {loadError && <ErrorBox message={loadError} onRetry={() => void refresh()} />}

      <form onSubmit={save} className={`${cardCls} p-5 sm:p-6 space-y-4`}>
        <h2 className={sectionTitle}>Můj profil</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="pf-first-name" className={labelCls}>
              Jméno
            </label>
            <input
              id="pf-first-name"
              type="text"
              autoComplete="given-name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              onBlur={() => setFirstName((v) => stripTitles(v) || v)}
              className={inputCls}
            />
            <FieldError message={fieldErrors.firstName} />
          </div>
          <div>
            <label htmlFor="pf-last-name" className={labelCls}>
              Příjmení
            </label>
            <input
              id="pf-last-name"
              type="text"
              autoComplete="family-name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              onBlur={() => setLastName((v) => stripTitles(v) || v)}
              className={inputCls}
            />
            <FieldError message={fieldErrors.lastName} />
          </div>
          <p className="sm:col-span-2 -mt-1.5 text-xs font-medium text-stone-600 dark:text-stone-400">
            Bez titulů (Mgr., Ing. …), s rejstříkem MK ČR se porovnává jen jméno.
          </p>
          <div>
            <label htmlFor="pf-company-name" className={labelCls}>
              Název firmy (nepovinné)
            </label>
            <input
              id="pf-company-name"
              type="text"
              autoComplete="organization"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className={inputCls}
            />
            <p className="mt-1 text-xs font-medium text-stone-600 dark:text-stone-400">Vyplň jméno a příjmení, nebo název firmy. Firma se zobrazí místo jména.</p>
            <FieldError message={fieldErrors.companyName} />
          </div>
          <div>
            <label htmlFor="pf-email" className={labelCls}>
              E-mail
            </label>
            <input
              id="pf-email"
              type="email"
              value={user.email}
              readOnly
              className={`${inputCls} opacity-70 cursor-not-allowed`}
            />
          </div>
          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
            <div>
              <label htmlFor="pf-phone" className={labelCls}>
                Telefon
              </label>
              <input
                id="pf-phone"
                type="tel"
                autoComplete="tel"
                placeholder="+420 777 123 456"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputCls}
              />
              <p className="mt-1 text-xs font-medium text-stone-600 dark:text-stone-400">Bez předvolby doplníme +420.</p>
              <FieldError message={fieldErrors.phone} />
            </div>
            <div className="sm:pt-7">
              <label className="flex items-center gap-3 text-sm font-bold text-[#111111] dark:text-stone-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={waSame && phone.trim() !== ''}
                  disabled={phone.trim() === ''}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setWaSame(checked);
                    if (!checked && whatsapp && !whatsapp.startsWith('@') && whatsapp.replace(/\D/g, '') === phoneDigits(phone)) {
                      setWhatsapp('');
                    }
                  }}
                  className="w-5 h-5 shrink-0 accent-[#111111] dark:accent-[#FEF08A] cursor-pointer disabled:opacity-50"
                />
                <span>Na tomto čísle mám i WhatsApp</span>
              </label>
            </div>
          </div>
          <div className="sm:col-span-2">
            <span className={labelCls}>Region</span>
            <div className="flex flex-wrap gap-2">
              {PROFILE_REGIONS.map((r) => (
                <Pill key={r} checked={regions.includes(r)} onChange={() => toggleRegion(r)}>
                  {r}
                </Pill>
              ))}
            </div>
            <FieldError message={fieldErrors.region} />
          </div>
        </div>

        <div>
          <span className={labelCls}>Obory</span>
          <div className="flex flex-wrap gap-2">
            {CRAFT_CATEGORIES.map((c) => (
              <Pill key={c.id} checked={crafts.includes(c.id)} onChange={() => toggleCraft(c.id)}>
                {c.label}
              </Pill>
            ))}
          </div>
          <FieldError message={fieldErrors.crafts} />
        </div>

        <div>
          <label htmlFor="pf-exp" className={labelCls}>
            O mně
          </label>
          <textarea
            id="pf-exp"
            rows={4}
            placeholder="Cokoli o sobě nebo své firmě: praxe, specializace, reference, kde působíš…"
            value={experienceText}
            onChange={(e) => setExperienceText(e.target.value)}
            className={textareaCls}
          />
          <FieldError message={fieldErrors.experienceText} />
        </div>

        <div className="max-w-md">
          <div>
            <label htmlFor="pf-licence" className={labelCls}>
              Číslo povolení MK ČR
            </label>
            <input
              id="pf-licence"
              type="text"
              value={licenceNumber}
              onChange={(e) => setLicenceNumber(e.target.value)}
              className={inputCls}
            />
            <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
              Ověříme ho v Rejstříku restaurátorů MK ČR (číslo a jméno).
            </p>
            <FieldError message={fieldErrors.licenceNumber} />
            {user.licenceNumber && user.licenceCheck && (
              <div className="mt-2 text-sm font-semibold text-[#111111] dark:text-white" aria-live="polite">
                {user.licenceCheck.result === 'verified' ? (
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-extrabold">
                      <BadgeCheck className="w-4 h-4 shrink-0" />
                      Nalezeno v rejstříku MK ČR
                    </span>
                    {user.licenceCheck.registryName && (
                      <p className="text-xs font-medium text-stone-700 dark:text-stone-300 break-words">
                        Nalezeno v rejstříku MK ČR: {user.licenceCheck.registryName}
                      </p>
                    )}
                    {user.licenceCheck.registryUrl && (
                      <div>
                        <a
                          href={user.licenceCheck.registryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline font-bold text-[#111111] dark:text-white"
                        >
                          Záznam v rejstříku
                        </a>
                      </div>
                    )}
                    {user.licenceCheck.scope && user.licenceCheck.scope.length > 0 && (
                      <ul className="list-disc pl-5 text-xs font-medium text-stone-700 dark:text-stone-300 break-words">
                        {user.licenceCheck.scope.map((sc) => (
                          <li key={sc}>{sc}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <span
                    className={
                      user.licenceCheck.result === 'unavailable'
                        ? 'text-amber-800 dark:text-amber-300'
                        : 'text-red-700 dark:text-red-400 font-bold'
                    }
                  >
                    {user.licenceCheck.result === 'not_found' && 'Číslo jsme v rejstříku nenašli.'}
                    {user.licenceCheck.result === 'name_mismatch' &&
                      (!user.firstName?.trim() || !user.lastName?.trim()
                        ? 'Pro ověření vyplň jméno a příjmení restaurátora, na kterého je povolení vydané.'
                        : 'Číslo v rejstříku je, ale jméno nesouhlasí s profilem.')}
                    {user.licenceCheck.result === 'name_mismatch' && user.licenceCheck.registryName && (
                      <span className="block text-xs font-medium">
                        V rejstříku je: {user.licenceCheck.registryName}
                        {user.firstName?.trim() && user.lastName?.trim()
                          ? ` (v profilu: ${user.firstName} ${user.lastName}; pořadí jména a příjmení nerozhoduje)`
                          : ''}
                      </span>
                    )}
                    {user.licenceCheck.result === 'ambiguous' && 'Zadej celé číslo povolení (č.j.).'}
                    {user.licenceCheck.result === 'taken' &&
                      'Toto povolení už má v Restaurionu ověřený jiný profil. Pokud je to chyba, napiš nám.'}
                    {user.licenceCheck.result === 'unavailable' && 'Rejstřík teď neodpovídá, zkus to později.'}
                  </span>
                )}
              </div>
            )}
            {user.licenceNumber && user.licenceCheck?.result !== 'verified' && (
              <div className="mt-2">
                <button type="button" onClick={recheckLicence} disabled={licBusy} className={secondaryBtn}>
                  {licBusy ? 'Ověřuji…' : 'Ověřit znovu'}
                </button>
                {licError && <p className="mt-1 text-xs font-bold text-red-700 dark:text-red-400">{licError}</p>}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <span className={labelCls}>Odkazy</span>
          {shownLinks.includes('portfolio') && (
            <div>
              <label htmlFor="pf-portfolio" className={labelCls}>
                Web / portfolio
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="pf-portfolio"
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  className={inputCls}
                />
                <button type="button" onClick={() => removeLink('portfolio')} aria-label="Odebrat Web / portfolio" className={removeIconBtn}>
                  <Trash2 className={btnIconCls} />
                </button>
              </div>
              <FieldError message={fieldErrors.portfolioUrl} />
            </div>
          )}
          {shownLinks.includes('instagram') && (
            <div>
              <label htmlFor="pf-instagram" className={labelCls}>
                Instagram
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="pf-instagram"
                  type="text"
                  placeholder="uzivatel nebo odkaz"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  className={inputCls}
                />
                <button type="button" onClick={() => removeLink('instagram')} aria-label="Odebrat Instagram" className={removeIconBtn}>
                  <Trash2 className={btnIconCls} />
                </button>
              </div>
              <FieldError message={fieldErrors.instagram} />
            </div>
          )}
          {waSame && phone.trim() !== '' ? (
            <div>
              <p className="text-sm font-bold text-[#111111] dark:text-stone-100">WhatsApp: stejné číslo jako telefon</p>
              <FieldError message={fieldErrors.whatsapp} />
            </div>
          ) : (
            shownLinks.includes('whatsapp') && (
              <div>
                <label htmlFor="pf-whatsapp" className={labelCls}>
                  WhatsApp (jiné číslo nebo @uživatel)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="pf-whatsapp"
                    type="text"
                    placeholder="+420 777 123 456 nebo @uzivatel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className={inputCls}
                  />
                  <button type="button" onClick={() => removeLink('whatsapp')} aria-label="Odebrat WhatsApp" className={removeIconBtn}>
                    <Trash2 className={btnIconCls} />
                  </button>
                </div>
                <FieldError message={fieldErrors.whatsapp} />
              </div>
            )
          )}
          {availableLinks.length > 0 && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setLinkPickerOpen((v) => !v)}
                aria-expanded={linkPickerOpen}
                aria-controls="pf-link-picker"
                className={secondaryBtn}
              >
                <Plus className={btnIconCls} />
                <span>Přidat odkaz</span>
              </button>
              {linkPickerOpen && (
                <div id="pf-link-picker" className="flex flex-wrap gap-2">
                  {availableLinks.map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => addLink(key)}
                      aria-label={label}
                      title={label}
                      className={`${headerIconBtn} bg-white dark:bg-[#252834] text-[#111111] dark:text-stone-100 hover:bg-[#FEF08A] dark:hover:bg-[#FEF08A] dark:hover:text-[#111111]`}
                    >
                      <Icon className={btnIconCls} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        <p className="text-[11px] font-bold text-stone-600 dark:text-stone-400">
          E-mail, telefon a odkazy vidí každý přihlášený uživatel. Anonymní návštěvník je nevidí.
        </p>

        {saveError && <ErrorBox message={saveError} />}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button type="submit" disabled={saving} className={primaryBtn}>
            {saving ? 'Ukládám…' : 'Uložit profil'}
          </button>
          {saved && <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">Uloženo.</span>}
        </div>
      </form>

      <button
        type="button"
        onClick={() => setSettingsOpen((v) => !v)}
        aria-expanded={settingsOpen}
        aria-controls="pf-settings-panel"
        className={`${secondaryBtn} w-full`}
      >
        <SlidersHorizontal className={btnIconCls} />
        <span>Další nastavení</span>
        <ChevronDown className={`${btnIconCls} transition-transform ${settingsOpen ? 'rotate-180' : ''}`} />
      </button>

      {settingsOpen && (
      <div id="pf-settings-panel" className="space-y-6">
      <section className={`${cardCls} p-5 sm:p-6 space-y-3.5`}>
        <h2 className={sectionTitle}>Účet a viditelnost</h2>
        <div className="space-y-2.5">
          <Toggle
            checked={directoryVisible}
            disabled={toggleBusy}
            onChange={(v) => {
              void saveSetting({ directoryVisible: v }, () => setDirectoryVisible(v), () => setDirectoryVisible(!v));
            }}
            label="Zobrazit mě v Adresáři"
          />
          <Toggle
            checked={!acceptingJobs}
            disabled={toggleBusy}
            onChange={(v) => {
              void saveSetting({ acceptingJobs: !v }, () => setAcceptingJobs(!v), () => setAcceptingJobs(v));
            }}
            label="Teď nepřijímám zakázky"
          />
          <Toggle
            checked={emailDigest}
            disabled={toggleBusy}
            onChange={(v) => {
              void saveSetting({ emailDigest: v }, () => setEmailDigest(v), () => setEmailDigest(!v));
            }}
            label="Posílat denní souhrn e-mailem"
          />
        </div>
        {toggleError && <ErrorBox message={toggleError} />}
        {toggleSaved && (
          <div role="status" className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            Uloženo.
          </div>
        )}
      </section>

      <form onSubmit={savePassword} className={`${cardCls} p-5 sm:p-6 space-y-3.5`}>
        <h2 className={sectionTitle}>Heslo</h2>
        <p className="text-xs font-bold text-stone-600 dark:text-stone-400">
          {user.hasPassword
            ? 'Heslo máš nastavené. Kód z e-mailu funguje dál.'
            : 'Nastav si heslo, ať se příště přihlásíš bez kódu z e-mailu. Jde to do 30 minut po přihlášení kódem.'}
        </p>
        {user.hasPassword && (
          <div>
            <label htmlFor="pw-current" className={labelCls}>
              Současné heslo
            </label>
            <input
              id="pw-current"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputCls}
            />
            <FieldError message={pwFieldErrors.currentPassword} />
          </div>
        )}
        <div>
          <label htmlFor="pw-new" className={labelCls}>
            Nové heslo
          </label>
          <input
            id="pw-new"
            type="password"
            required
            minLength={10}
            maxLength={200}
            autoComplete="new-password"
            placeholder="Alespoň 10 znaků"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={inputCls}
          />
          <FieldError message={pwFieldErrors.newPassword} />
        </div>
        {pwError && Object.keys(pwFieldErrors).length === 0 && <ErrorBox message={pwError} />}
        {pwSaved && (
          <div role="status" className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            Heslo je uložené.
          </div>
        )}
        <button type="submit" disabled={pwBusy || newPassword.length < 10} className={primaryBtn}>
          {pwBusy ? 'Ukládám…' : user.hasPassword ? 'Změnit heslo' : 'Nastavit heslo'}
        </button>
      </form>

      {user.isAdmin && (
        <section className={`${cardCls} p-5 sm:p-6 space-y-3.5`}>
          <h2 className="font-serif text-lg font-bold text-[#111111] dark:text-white flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 shrink-0" />
            <span>Správce · Feature switche</span>
          </h2>
          <p className="text-xs font-bold text-stone-600 dark:text-stone-400">
            Přepíná funkce pro celý web. Změna se uloží hned a projeví se všem.
          </p>
          <div className="space-y-3 pt-1">
            <Toggle
              checked={features.splitJobFilters}
              disabled={ffBusy}
              onChange={(v) => void saveFeature('splitJobFilters', v)}
              label="Rozdělené filtrování zakázek (Obory a Kraje zvlášť)"
              description="Na nástěnce zobrazí samostatný výběr oborů a krajů a skryje tlačítko „Moje inzeráty“ (jsou v sekci Moje zakázky)."
            />
            <Toggle
              checked={features.busyDaysWarning}
              disabled={ffBusy}
              onChange={(v) => void saveFeature('busyDaysWarning', v)}
              label="Upozornění na obsazené dny"
              description="Zobrazí pruh „V tomto termínu máš obsazeno“ na kartě zakázky a v upozorněních."
            />
            <div>
              <div id="licence-badge-label" className={labelCls}>
                Značka licence u jména
              </div>
              <div role="radiogroup" aria-labelledby="licence-badge-label" className="flex flex-wrap gap-2">
                {LICENCE_BADGE_OPTIONS.map((opt) => {
                  const selected = features.licenceBadge === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={ffBusy}
                      onClick={() => void saveFeature('licenceBadge', opt.value)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border-2 border-[#111111] dark:border-stone-500 text-xs font-extrabold transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                        selected
                          ? 'bg-[#FEF08A] text-[#111111] shadow-[2px_2px_0px_#111111] dark:shadow-[2px_2px_0px_#000000]'
                          : 'bg-[#FFFDF7] dark:bg-[#121318] text-[#111111] dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-[#262933]'
                      }`}
                    >
                      <LicenceMark style={opt.value} verified />
                      <LicenceMark style={opt.value} verified={false} />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          {ffError && <ErrorBox message={ffError} />}
          {ffSaved && (
            <div role="status" className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
              Uloženo.
            </div>
          )}
        </section>
      )}
      </div>
      )}
    </main>
  );
};
