'use client';

import React, { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronDown, Phone, Mail, Globe, AtSign, MessageCircle, Lock, Handshake, ArrowLeft, Briefcase, ShieldCheck, ShieldAlert, BadgeCheck, BadgeAlert } from 'lucide-react';
import { ContactInfo, LicenceBadgeStyle } from '@/types/api';
import { initials } from '@/lib/format';

// Sdílené třídy podle docs/UI-DESIGN.md (2px #111111 rámečky, tvrdé stíny, dark: varianty).
export const inputCls =
  'w-full h-11 px-3.5 rounded-xl border-2 border-[#111111] dark:border-stone-500 bg-[#FFFDF7] dark:bg-[#121318] text-sm font-semibold text-[#111111] dark:text-white placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:bg-[#FEF08A]/25 dark:focus:border-[#FEF08A] outline-hidden transition-all';
export const dateInputCls = `${inputCls} block w-full min-w-0 h-11 appearance-none text-left`;

/** Drops text colour classes (text-[#…], text-white, text-stone-…, dark: variants) but keeps sizes such as text-sm. */
const stripTextColour = (cls: string): string =>
  cls
    .split(/\s+/)
    .filter((c) => !/^(dark:)?text-(\[#?[0-9a-fA-F]+\]|white|black|transparent|(stone|gray|slate|zinc|neutral|red|emerald|blue|yellow)-\d+)$/.test(c))
    .join(' ');

/**
 * Date input that never looks prefilled: Safari shows an empty date as today's date in grey, so while the
 * value is empty the native text is made transparent and "Nevyplněno" is overlaid. No default value is set.
 */
export const DateInput: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { value: string }> = ({
  className,
  value,
  ...rest
}) => (
  <div className="relative w-full min-w-0">
    <input
      {...rest}
      type="date"
      value={value}
      className={value ? (className ?? dateInputCls) : `${stripTextColour(className ?? dateInputCls)} text-transparent`}
    />
    {!value && (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-stone-500 dark:text-stone-400"
      >
        Nevyplněno
      </span>
    )}
  </div>
);

export const textareaCls =
  'w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111111] dark:border-stone-500 bg-[#FFFDF7] dark:bg-[#121318] text-sm font-semibold text-[#111111] dark:text-white placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:bg-[#FEF08A]/25 dark:focus:border-[#FEF08A] outline-hidden transition-all';
export const labelCls = 'block text-xs font-extrabold text-[#111111] dark:text-stone-200 mb-1';
/**
 * Standardizované fixní rozměry ovládacích prvků (D59):
 * - Všechny jednořádkové ovládací prvky v hlavičce, inputy, selecty a akční tlačítka na kartě mají fixní výšku `h-11` (44 px).
 * - Ikona v hlavičce (`headerIconBtn`) a čtvercová ikona na kartě (`cardIconBtn`) jsou přesný čtverec `w-11 h-11` (44×44 px).
 * - Info boxy na kartě (`cardInfoBox`: Odměna, Obsazeno) sdílejí jednotný padding, rádius a velikost písma.
 */
/**
 * Jednotná škála velikostí ikon a štítků (D64):
 * - `badgeCls`: každý malý stavový čip / pilulka / štítek, který není tlačítko (`h-6`, text 11 px; barvy se přidávají u použití).
 * - `badgeIconCls`: ikona uvnitř štítku, čipu, info boxu a inline meta řádku (místo, datum, odměna), `w-3.5 h-3.5`.
 * - `btnIconCls`: ikona uvnitř každého tlačítka (`h-11`, `w-9` nástroje, položky menu), `w-4 h-4`.
 * - `typeTileCls` + `typeTileIconCls`: dlaždice typu inzerátu `w-9 h-9` s ikonou 18 px (barvy přidává místo použití).
 * - `overlineCls`: velký-písmenný malý popisek sekce (11 px); `labelCls` zůstává pro popisky formulářů.
 * Ikony `w-5 h-5` jen v hlavičce, u zavíracího X modalu, v nadpisech sekcí a v navigaci. Text `9px`/`10px` jen v číselných `UnreadBadge`.
 */
export const badgeCls =
  'inline-flex items-center gap-1 h-6 px-2 rounded-full border-2 text-[11px] font-extrabold leading-none whitespace-nowrap';
export const badgeIconCls = 'w-3.5 h-3.5 shrink-0';
export const btnIconCls = 'w-4 h-4 shrink-0';
export const typeTileCls =
  'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border-2 border-[#111111] dark:border-stone-500 shadow-[2px_2px_0px_#111111] dark:shadow-[2px_2px_0px_#000000]';
export const typeTileIconCls = 'w-[18px] h-[18px]';
export const overlineCls = 'text-[11px] font-extrabold uppercase tracking-wider text-stone-600 dark:text-stone-400';
const shadow2 = 'shadow-[2px_2px_0px_#111111] dark:shadow-[2px_2px_0px_#000000]';
const pressEffect = 'hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_#111111] transition-all';
export const headerBtn = `inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl border-2 border-[#111111] dark:border-stone-400 ${shadow2} ${pressEffect} text-xs sm:text-sm font-extrabold cursor-pointer shrink-0`;
export const headerIconBtn = `inline-flex items-center justify-center w-11 h-11 rounded-xl border-2 border-[#111111] dark:border-stone-400 ${shadow2} ${pressEffect} cursor-pointer shrink-0`;
export const cardActionBtn = `inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl text-xs sm:text-sm font-extrabold border-2 border-[#111111] dark:border-stone-400 ${shadow2} ${pressEffect} active:scale-95 cursor-pointer shrink-0 disabled:opacity-60 disabled:cursor-not-allowed`;
export const cardIconBtn = `inline-flex items-center justify-center w-11 h-11 rounded-xl border-2 border-[#111111] dark:border-stone-400 ${shadow2} ${pressEffect} cursor-pointer shrink-0 disabled:opacity-60 disabled:cursor-not-allowed`;
export const cardInfoBox = 'flex items-start gap-2 px-3 py-2 rounded-xl border-2 text-xs';

/** D68: vysvětlení u zkrácené verze důvěrné poptávky (karta i detail). */
export const ConfidentialNotice: React.FC<{ hasPrivateDetails?: boolean; className?: string }> = ({ hasPrivateDetails, className = '' }) => (
  <div className={`${cardInfoBox} bg-stone-100 dark:bg-[#252834] border-[#111111] dark:border-stone-500 ${className}`}>
    <Lock className={`${badgeIconCls} text-[#111111] dark:text-stone-300 mt-0.5`} />
    <p className="min-w-0 flex-1 leading-snug font-bold text-[#111111] dark:text-stone-100">
      Důvěrná poptávka: jméno zadavatele, obec, objekt, přesný termín a fotky uvidíš, až tě zadavatel přijme.
      {hasPrivateDetails ? ' Dostaneš i podrobnosti pro přijatého.' : ''}
    </p>
  </div>
);

/**
 * D63: jednotná malá tlačítka úprav a odstranění (karta, menu vlastníka, fotky, zájem): čtverec `w-9`, bílý, 2px rámeček, tvrdý stín.
 * Úprava = `Pencil` (najetí žlutě), odstranění = vždy `Trash2` v červené (najetí růžově).
 */
const toolBtnBase = `inline-flex items-center justify-center w-9 h-9 rounded-lg border-2 border-[#111111] dark:border-stone-400 bg-white dark:bg-[#252834] ${shadow2} ${pressEffect} cursor-pointer shrink-0 disabled:opacity-60 disabled:cursor-not-allowed`;
export const editIconBtn = `${toolBtnBase} text-[#111111] dark:text-white hover:bg-[#FEF08A] dark:hover:bg-[#FEF08A] dark:hover:text-[#111111]`;
const removeColours = 'text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60';
export const removeIconBtn = `${toolBtnBase} ${removeColours}`;
/** Menší varianta (`w-7`) pro roh náhledu fotky ve formuláři. */
export const removeIconBtnSm = `${toolBtnBase.replace('w-9 h-9', 'w-7 h-7')} ${removeColours}`;
/** Odstranění jako pravý segment split bloku (`Zájem odeslán | koš`): bez vlastního rámečku a stínu. */
export const removeSegmentCls =
  'inline-flex items-center justify-center w-9 border-l-2 border-[#111111] dark:border-stone-400 bg-white dark:bg-[#252834] text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors cursor-pointer disabled:opacity-60';
/**
 * D63: akce vlastníka na kartě jsou vidět jen při najetí myší, fokusu nebo s otevřeným menu; na dotykových zařízeních (bez hover) vždy.
 * Rodič MUSÍ mít třídu `group`, jinak zůstane prvek na desktopu neviditelný.
 */
export const hoverRevealCls = 'transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-within:opacity-100 has-[[aria-expanded=true]]:opacity-100';

/** Tlačítka v modálech a formulářích mají jednotnou velikost (D36, D59): min. 44 px (`min-h-11`), `px-4 py-2`, `text-xs sm:text-sm`. */
export const primaryBtn =
  'inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold text-[#111111] bg-[#FEF08A] hover:bg-[#FDE047] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] dark:shadow-[3px_3px_0px_#000000] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#111111] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed';
export const secondaryBtn =
  'inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold text-[#111111] dark:text-stone-100 bg-white dark:bg-[#252834] border-2 border-[#111111] dark:border-stone-400 shadow-[2px_2px_0px_#111111] dark:shadow-[2px_2px_0px_#000000] hover:bg-stone-100 dark:hover:bg-[#323644] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed';
/** D53: zpět na nástěnku (profil D39, Adresář D50): `secondaryBtn` s šipkou a kufříkem, od `sm` i s textem. */
export const BackToBoardButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button type="button" onClick={onClick} aria-label="Zpět na nástěnku" title="Zpět na nástěnku" className={secondaryBtn}>
    <ArrowLeft className="w-5 h-5" />
    <Briefcase className="w-5 h-5" />
    <span className="hidden sm:inline">Nástěnka</span>
  </button>
);
export const dangerBtn =
  'inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold text-[#111111] dark:text-white bg-rose-100 dark:bg-rose-950 hover:bg-rose-200 dark:hover:bg-rose-900 border-2 border-[#111111] dark:border-rose-400/70 shadow-[2px_2px_0px_#111111] dark:shadow-[2px_2px_0px_#000000] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed';
/** D41: „Kontakt navázán“ – jedno kliknutí, bez potvrzování. */
export const ContactButton: React.FC<{ onClick: () => void; disabled?: boolean; small?: boolean }> = ({ onClick, disabled, small }) => (
  <button type="button" disabled={disabled} onClick={onClick} className={`${secondaryBtn} ${small ? '!min-h-8 !px-2.5 !py-1' : ''}`}>
    <Handshake className={btnIconCls} />
    <span>Kontakt navázán</span>
  </button>
);

/** D41: „Nedohodli jsme se“ s krátkým potvrzením přímo v místě (bez window.confirm). */
export const NoDealButton: React.FC<{ onConfirm: () => void; disabled?: boolean; small?: boolean }> = ({ onConfirm, disabled, small }) => {
  const [asking, setAsking] = useState(false);
  const size = small ? '!min-h-8 !px-2.5 !py-1' : '';
  if (!asking) {
    return (
      <button type="button" disabled={disabled} onClick={() => setAsking(true)} className={`${dangerBtn} ${size}`}>
        Nedohodli jsme se
      </button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="text-xs font-extrabold text-[#111111] dark:text-stone-100">Opravdu ukončit?</span>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
        className={`${dangerBtn} ${size}`}
      >
        Ano, nedohodli jsme se
      </button>
      <button type="button" disabled={disabled} onClick={() => setAsking(false)} className={`${secondaryBtn} ${size}`}>
        Zpět
      </button>
    </span>
  );
};

export const cardCls =
  'bg-white dark:bg-[#1C1E26] rounded-2xl border-2 border-[#111111] dark:border-stone-500 shadow-[5px_5px_0px_#111111] dark:shadow-[5px_5px_0px_#000000]';

/** Chybový box s volitelným „Zkusit znovu“. */
export const ErrorBox: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div
    role="alert"
    className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-100 dark:bg-rose-950/80 border-2 border-[#111111] dark:border-rose-400/70 text-xs font-bold text-rose-950 dark:text-rose-100 shadow-[3px_3px_0px_#111111] dark:shadow-[3px_3px_0px_#000000]"
  >
    <span>{message}</span>
    {onRetry && (
      <button type="button" onClick={onRetry} className={secondaryBtn}>
        Zkusit znovu
      </button>
    )}
  </div>
);

export const FieldError: React.FC<{ message?: string }> = ({ message }) =>
  message ? <p className="mt-1 text-[11px] font-extrabold text-rose-700 dark:text-rose-300">{message}</p> : null;

/** Select s vlastní šipkou (Safari: appearance-none, h-11). */
export const SelectBox: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement> & { children: React.ReactNode }
> = ({ children, className, ...rest }) => (
  <div className="relative">
    <select
      {...rest}
      className={`w-full h-11 pl-3.5 pr-9 rounded-xl border-2 border-[#111111] dark:border-stone-500 bg-[#FFFDF7] dark:bg-[#121318] text-sm font-bold text-[#111111] dark:text-white focus:bg-[#FEF08A]/30 dark:focus:border-[#FEF08A] outline-hidden transition-all cursor-pointer appearance-none ${className ?? ''}`}
    >
      {children}
    </select>
    <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#111111] dark:text-stone-300 pointer-events-none" />
  </div>
);

/** Checkbox „pilulka“ pro obory. */
export const Pill: React.FC<{ checked: boolean; onChange: () => void; children: React.ReactNode }> = ({
  checked,
  onChange,
  children,
}) => (
  <button
    type="button"
    aria-pressed={checked}
    onClick={onChange}
    className={`px-3 py-1.5 rounded-lg border-2 border-[#111111] dark:border-stone-500 text-xs font-extrabold transition-all cursor-pointer ${
      checked
        ? 'bg-[#FEF08A] text-[#111111] shadow-[2px_2px_0px_#111111] dark:shadow-[2px_2px_0px_#000000]'
        : 'bg-[#FFFDF7] dark:bg-[#121318] text-[#111111] dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-[#262933]'
    }`}
  >
    {children}
  </button>
);

/** Společný rám modálu. Vykreslí se do <body> (portál): modál otevřený zevnitř `<main class="relative z-10">`
 * by jinak zůstal pod hlavičkou a spodní lištou. */
export const ModalShell: React.FC<{
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
  labelledBy?: string;
}> = ({ onClose, children, maxWidth = 'max-w-lg', labelledBy }) => {
  const node = (
  <div
    className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-[#111111]/60 backdrop-blur-xs overflow-y-auto"
    onMouseDown={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      className={`bg-white dark:bg-[#1C1E26] rounded-3xl ${maxWidth} w-full my-auto p-6 sm:p-8 border-2 border-[#111111] dark:border-stone-300 shadow-[8px_8px_0px_#111111] dark:shadow-[8px_8px_0px_#000000] relative transition-colors`}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Zavřít"
        className="absolute top-4 right-4 w-9 h-9 rounded-xl border-2 border-[#111111] dark:border-stone-400 bg-[#FFFDF7] dark:bg-[#252834] hover:bg-[#FEF08A] dark:hover:bg-[#FEF08A] text-[#111111] dark:text-white dark:hover:text-[#111111] flex items-center justify-center shadow-[2px_2px_0px_#111111] dark:shadow-[2px_2px_0px_#000000] transition-all cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>
      {children}
    </div>
  </div>
  );
  return typeof document === 'undefined' ? node : createPortal(node, document.body);
};

/** Pouze http(s) odkaz; jinak null (ochrana proti javascript: apod.). */
export function safeHttpUrl(url: string): string | null {
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

const contactLinkCls =
  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border-2 border-[#111111] dark:border-stone-400 bg-white dark:bg-[#252834] hover:bg-[#FEF08A] dark:hover:bg-[#323644] text-[11px] font-extrabold text-[#111111] dark:text-stone-100 shadow-[2px_2px_0px_#111111] dark:shadow-[2px_2px_0px_#000000] transition-all break-all';

/** Řádek odkazů na kontakty (jen pro přihlášené). Každý odkaz je ikona + popisek. */
export const ContactLinks: React.FC<{ contact: ContactInfo }> = ({ contact }) => {
  const website = contact.website ? safeHttpUrl(contact.website) : null;
  const [copied, setCopied] = useState(false);
  const waHandle = !!contact.whatsapp && contact.whatsapp.startsWith('@');
  const waDigits = contact.whatsapp && !waHandle ? contact.whatsapp.replace(/\D/g, '') : '';
  return (
    <div className="flex flex-wrap gap-1.5">
      {contact.phone && (
        <a href={`tel:${contact.phone.replace(/\s+/g, '')}`} className={contactLinkCls}>
          <Phone className={badgeIconCls} />
          <span>{contact.phone}</span>
        </a>
      )}
      <a href={`mailto:${contact.email}`} className={contactLinkCls}>
        <Mail className={badgeIconCls} />
        <span>{contact.email}</span>
      </a>
      {website && (
        <a href={website} target="_blank" rel="noopener noreferrer" className={contactLinkCls}>
          <Globe className={badgeIconCls} />
          <span>Web</span>
        </a>
      )}
      {contact.instagram && (
        <a
          href={`https://instagram.com/${encodeURIComponent(contact.instagram)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={contactLinkCls}
        >
          <AtSign className={badgeIconCls} />
          <span>Instagram</span>
        </a>
      )}
      {waHandle && (
        <button
          type="button"
          title="Zkopírovat uživatelské jméno"
          className={`${contactLinkCls} cursor-pointer`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(contact.whatsapp ?? '');
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              /* clipboard unavailable: ignore */
            }
          }}
        >
          <MessageCircle className={badgeIconCls} />
          <span>{copied ? 'Zkopírováno' : `WhatsApp ${contact.whatsapp}`}</span>
        </button>
      )}
      {waDigits && (
        <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noopener noreferrer" className={contactLinkCls}>
          <MessageCircle className={badgeIconCls} />
          <span>WhatsApp</span>
        </a>
      )}
    </div>
  );
};

/** Kontakty pro přihlášeného; anonym dostane tlačítko pro přihlášení. */
export const ContactsOrLogin: React.FC<{ contact?: ContactInfo; onLogin: () => void }> = ({ contact, onLogin }) =>
  contact ? (
    <ContactLinks contact={contact} />
  ) : (
    <button type="button" onClick={onLogin} className={`${contactLinkCls} cursor-pointer`}>
      <Lock className={badgeIconCls} />
      <span>Kontakty uvidíš po přihlášení</span>
    </button>
  );

export const ContactBox: React.FC<{ contact: ContactInfo; title?: string }> = ({ contact, title = 'Kontakt' }) => (
  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border-2 border-[#111111] dark:border-emerald-500/60 text-xs font-bold text-emerald-950 dark:text-emerald-100 space-y-1.5 break-words">
    <div className="text-[11px] uppercase tracking-wider font-extrabold text-emerald-800 dark:text-emerald-300">{title}</div>
    <div className="font-extrabold">{contact.name}</div>
    <ContactLinks contact={contact} />
  </div>
);

/** Číslo nepřečtených upozornění (jako na Facebooku). Rodič musí být `relative`. */
export const UnreadBadge: React.FC<{ count: number }> = ({ count }) =>
  count <= 0 ? null : (
    <span
      aria-hidden="true"
      className="absolute -top-2 -right-2 min-w-5 h-5 px-1.5 rounded-full bg-[#FF5733] text-white border-2 border-[#111111] dark:border-white text-[10px] font-extrabold flex items-center justify-center shadow-[1px_1px_0px_#111111]"
    >
      {count > 99 ? '99+' : count}
    </span>
  );

/**
 * D51: small tooltip for an icon (type tile, monument, licence mark). A button, so it opens on hover, keyboard focus
 * and tap/click (toggle); it closes on blur, Esc and an outside click. `text` is also the accessible name.
 * `align` 'end' anchors the bubble to the right edge for icons near the right side of a container.
 */
export const IconTip: React.FC<{ text: string; children: React.ReactNode; className?: string; align?: 'start' | 'end' }> = ({
  text,
  children,
  className = '',
  align = 'start',
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <span ref={ref} className={`group/tip relative inline-flex shrink-0 ${className}`}>
      <button
        type="button"
        aria-label={text}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        className="inline-flex cursor-pointer outline-hidden focus-visible:ring-2 focus-visible:ring-[#FF5733] rounded-md"
      >
        {children}
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none absolute top-full z-30 mt-1.5 w-max max-w-[16rem] whitespace-normal break-words rounded-lg border-2 border-[#111111] dark:border-stone-400 bg-[#111111] dark:bg-[#252834] px-2.5 py-1.5 text-left text-[11px] font-bold leading-snug text-white shadow-[3px_3px_0px_#111111] dark:shadow-[3px_3px_0px_#000000] group-hover/tip:block group-focus-within/tip:block ${
          align === 'end' ? 'right-0' : 'left-0'
        } ${open ? 'block' : 'hidden'}`}
      >
        {text}
      </span>
    </span>
  );
};

/** D64: style of the licence mark, provided by page.tsx from `features.licenceBadge`. */
export const LicenceBadgeStyleContext = React.createContext<LicenceBadgeStyle>('pill');

/** D64: licence mark in one of three styles (all `h-6`); `verified` = green with a check (found in the registry), otherwise grey with an exclamation mark, so the state never depends on colour alone. */
export const LicenceMark: React.FC<{ style: LicenceBadgeStyle; verified: boolean }> = ({ style, verified }) => {
  if (style === 'shield') {
    return (
      <span
        className={`inline-flex items-center justify-center w-6 h-6 rounded-md border-2 border-[#111111] dark:border-stone-500 text-white ${
          verified ? 'bg-emerald-600' : 'bg-stone-500 dark:bg-stone-600'
        }`}
      >
        {verified ? <ShieldCheck className={badgeIconCls} /> : <ShieldAlert className={badgeIconCls} />}
      </span>
    );
  }
  if (style === 'rosette') {
    return (
      <span
        className={`inline-flex items-center justify-center w-6 h-6 ${
          verified ? 'text-emerald-600 dark:text-emerald-400' : 'text-stone-500 dark:text-stone-400'
        }`}
      >
        {verified ? <BadgeCheck className="w-6 h-6 shrink-0" /> : <BadgeAlert className="w-6 h-6 shrink-0" />}
      </span>
    );
  }
  return verified ? (
    <span className={`${badgeCls} bg-emerald-100 dark:bg-emerald-950/90 text-emerald-950 dark:text-emerald-200 border-[#111111] dark:border-emerald-500/70`}>
      <ShieldCheck className={`${badgeIconCls} text-emerald-700 dark:text-emerald-400`} />
      MK ČR
    </span>
  ) : (
    <span className={`${badgeCls} bg-stone-200 dark:bg-stone-700 text-stone-800 dark:text-stone-100 border-[#111111] dark:border-stone-500`}>
      <ShieldAlert className={`${badgeIconCls} text-stone-600 dark:text-stone-300`} />
      MK ČR
    </span>
  );
};

/** D51, D63, D64: byline of a listing: initials avatar, poster name and clickable licence mark (`LicenceMark`, style from `LicenceBadgeStyleContext`). */
export const PosterByline: React.FC<{
  name: string;
  verified?: boolean;
  unverified?: boolean;
  registryName?: string;
  onLicenceClick?: () => void;
  /** Na kartě v jednom řádku vedle akčního tlačítka: nezlomí řádek a jméno zkrátí výpustkou. */
  compact?: boolean;
  className?: string;
}> = ({ name, verified = false, unverified = false, registryName, onLicenceClick, compact = false, className = '' }) => {
  const markStyle = useContext(LicenceBadgeStyleContext);
  const verifiedText = `Nalezeno v rejstříku MK ČR${registryName ? `: ${registryName}` : ''}`;
  const unverifiedText = 'Číslo povolení se nepodařilo ověřit v rejstříku MK ČR';
  const verifiedChip = <LicenceMark style={markStyle} verified />;
  const unverifiedChip = <LicenceMark style={markStyle} verified={false} />;
  const markRound = markStyle === 'shield' ? 'rounded-md' : 'rounded-full';

  return (
    <div className={`flex ${compact ? 'flex-nowrap items-center gap-2' : 'flex-wrap items-center gap-x-2.5 gap-y-1'} min-w-0 flex-1 ${className}`}>
      <span
        aria-hidden="true"
        className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-[#FEF08A] text-[#111111] border-2 border-[#111111] dark:border-stone-500 text-xs font-extrabold"
      >
        {initials(name)}
      </span>
      <span
        title={compact ? name : undefined}
        className={`text-sm sm:text-[15px] font-extrabold leading-tight text-[#111111] dark:text-white min-w-0 ${
          compact ? 'truncate' : 'break-words'
        }`}
      >
        {name}
      </span>
      {verified &&
        (onLicenceClick ? (
          <button
            type="button"
            onClick={onLicenceClick}
            title={`${verifiedText} – zobrazit detail ověření`}
            aria-label={`${verifiedText} – zobrazit detail ověření`}
            className={`inline-flex shrink-0 cursor-pointer ${markRound} hover:scale-105 hover:brightness-95 transition-transform outline-hidden focus-visible:ring-2 focus-visible:ring-[#FF5733]`}
          >
            {verifiedChip}
          </button>
        ) : (
          <IconTip align="end" text={verifiedText}>
            {verifiedChip}
          </IconTip>
        ))}
      {!verified &&
        unverified &&
        (onLicenceClick ? (
          <button
            type="button"
            onClick={onLicenceClick}
            title={`${unverifiedText} – zobrazit detail ověření`}
            aria-label={`${unverifiedText} – zobrazit detail ověření`}
            className={`inline-flex shrink-0 cursor-pointer ${markRound} hover:scale-105 hover:brightness-95 transition-transform outline-hidden focus-visible:ring-2 focus-visible:ring-[#FF5733]`}
          >
            {unverifiedChip}
          </button>
        ) : (
          <IconTip align="end" text={unverifiedText}>
            {unverifiedChip}
          </IconTip>
        ))}
    </div>
  );
};
