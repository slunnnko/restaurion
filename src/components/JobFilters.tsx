'use client';

import React, { useMemo, useState } from 'react';
import { FilterState } from '@/types';
import type { PublicJob } from '@/types/api';
import {
  Search,
  MapPin,
  RotateCcw,
  UserRound,
  ChevronDown,
  Wrench,
  Bookmark,
  BookmarkCheck,
  X,
} from 'lucide-react';
import { CRAFT_CATEGORIES, jobMatchesCraft } from '@/lib/crafts';
import { REGIONS } from '@/lib/regions';
import { badgeIconCls, btnIconCls } from './ui';
import {
  isEmptyFilterPref,
  sameFilterPref,
  StoredJobFilterPref,
  tokensToPref,
} from '@/lib/defaultFilters';
import {
  buildSuggestions,
  FilterToken,
  KIND_LABEL,
  sameToken,
  Suggestion,
  tokenLabel,
  TokenKind,
} from '@/lib/jobSearch';

interface JobFiltersProps {
  filters: FilterState;
  /** Zakázky aktuální záložky; z nich se skládají návrhy (města, kraje, zadavatelé, obory) a počty. */
  jobs: PublicJob[];
  onChange: (filters: FilterState) => void;
  onReset: () => void;
  activeCount: number;
  /** D62 feature switch: samostatné panely pro Obory a Kraje, ukládání výchozí preference, bez „Moje inzeráty“. */
  splitMode?: boolean;
  savedDefault?: StoredJobFilterPref;
  onSaveDefault?: () => void;
  onApplyDefault?: () => void;
  onClearDefault?: () => void;
  profileDefault?: StoredJobFilterPref;
  onApplyProfile?: () => void;
}

const TokenIcon: React.FC<{ kind: TokenKind }> = ({ kind }) => {
  if (kind === 'region' || kind === 'city') return <MapPin className={badgeIconCls} />;
  if (kind === 'poster') return <UserRound className={badgeIconCls} />;
  return null;
};

export const JobFilters: React.FC<JobFiltersProps> = ({
  filters,
  jobs,
  onChange,
  onReset,
  activeCount,
  splitMode = false,
  savedDefault,
  onSaveDefault,
  onApplyDefault,
  onClearDefault,
  profileDefault,
  onApplyProfile,
}) => {
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [openSection, setOpenSection] = useState<'crafts' | 'regions' | null>(null);

  const cardShadow = 'shadow-[5px_5px_0px_#111111] dark:shadow-[5px_5px_0px_#000000]';
  const pillShadow = 'shadow-[2px_2px_0px_#111111] dark:shadow-[2px_2px_0px_#000000]';
  const inputBorder = 'dark:border-stone-500';

  const query = filters.searchQuery.trim();
  const suggestions = useMemo(
    () => (splitMode ? [] : buildSuggestions(jobs, filters.searchQuery, filters.tokens)),
    [splitMode, jobs, filters.searchQuery, filters.tokens]
  );

  // Počty zakázek v aktuální záložce pro rozdělený filtr Obory / Kraje (vždy zobrazujeme i 0, aby šlo uložit výchozí filtr).
  const craftCounts = useMemo(() => {
    const out = new Map<string, number>();
    if (!splitMode) return out;
    for (const cat of CRAFT_CATEGORIES) {
      out.set(cat.id, jobs.filter((j) => jobMatchesCraft(j.crafts, cat.id)).length);
    }
    return out;
  }, [splitMode, jobs]);

  const regionCounts = useMemo(() => {
    const out = new Map<string, number>();
    if (!splitMode) return out;
    for (const r of REGIONS) out.set(r, 0);
    for (const job of jobs) {
      if (out.has(job.region)) out.set(job.region, (out.get(job.region) ?? 0) + 1);
    }
    return out;
  }, [splitMode, jobs]);

  const addToken = (token: FilterToken) => {
    if (filters.tokens.some((t) => sameToken(t, token))) return;
    onChange({ ...filters, tokens: [...filters.tokens, { kind: token.kind, value: token.value }], searchQuery: '' });
    setActiveIdx(0);
  };

  const removeToken = (token: FilterToken) => {
    onChange({
      ...filters,
      tokens: filters.tokens.filter((t) => !sameToken(t, token)),
      mineOnly: splitMode ? false : filters.mineOnly,
    });
  };

  const toggleToken = (kind: 'craft' | 'region', value: string) => {
    const exists = filters.tokens.some((t) => t.kind === kind && t.value === value);
    const nextTokens = exists
      ? filters.tokens.filter((t) => !(t.kind === kind && t.value === value))
      : [...filters.tokens, { kind, value }];
    onChange({ ...filters, tokens: nextTokens, mineOnly: false });
  };

  const clearKind = (kind: 'craft' | 'region') => {
    onChange({ ...filters, tokens: filters.tokens.filter((t) => t.kind !== kind), mineOnly: false });
  };

  if (splitMode) {
    const currentPref = tokensToPref(filters.tokens);
    const selectedCraftCount = currentPref.crafts.length;
    const selectedRegionCount = currentPref.regions.length;
    const hasSavedDefault = savedDefault !== undefined && !isEmptyFilterPref(savedDefault);
    const matchesSavedDefault =
      hasSavedDefault && !isEmptyFilterPref(currentPref) && sameFilterPref(currentPref, savedDefault);
    const hasProfileDefault = profileDefault !== undefined && !isEmptyFilterPref(profileDefault);
    const showProfileShortcut =
      hasProfileDefault &&
      Boolean(onApplyProfile) &&
      !sameFilterPref(currentPref, profileDefault) &&
      (openSection !== null || isEmptyFilterPref(currentPref));

    const showFooter =
      filters.tokens.length > 0 || activeCount > 0 || hasSavedDefault || showProfileShortcut;

    return (
      <div
        onKeyDown={(e) => {
          if (e.key === 'Escape' && openSection !== null) setOpenSection(null);
        }}
        className={`bg-white dark:bg-[#1C1E26] border-2 border-[#111111] dark:border-stone-500 rounded-2xl p-3.5 sm:p-5 ${cardShadow} mb-5 sm:mb-6 transition-colors`}
      >
        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
          {/* Fulltextové vyhledávání */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#111111] dark:text-stone-300 pointer-events-none" />
            <input
              type="text"
              aria-label="Hledat zakázky"
              placeholder="Hledat zakázku, město nebo zadavatele…"
              value={filters.searchQuery}
              onChange={(e) => onChange({ ...filters, searchQuery: e.target.value, mineOnly: false })}
              className={`w-full h-11 pl-10 pr-3.5 rounded-xl border-2 border-[#111111] ${inputBorder} bg-[#FFFDF7] dark:bg-[#121318] text-sm focus:outline-hidden focus:bg-[#FEF08A]/30 dark:focus:border-[#FEF08A] transition-all placeholder:text-stone-500 dark:placeholder:text-stone-400 text-[#111111] dark:text-white font-semibold`}
            />
          </div>

          {/* Samostatné přepínače filtru pro Obory a Kraje */}
          <div className="flex gap-2.5 shrink-0">
            <button
              type="button"
              aria-expanded={openSection === 'crafts'}
              aria-controls="job-filter-crafts"
              onClick={() => setOpenSection((prev) => (prev === 'crafts' ? null : 'crafts'))}
              className={`flex-1 sm:flex-initial h-11 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border-2 border-[#111111] ${inputBorder} text-xs sm:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                openSection === 'crafts' || selectedCraftCount > 0
                  ? `bg-[#FEF08A] text-[#111111] ${pillShadow}`
                  : 'bg-[#FFFDF7] dark:bg-[#121318] text-[#111111] dark:text-white hover:bg-stone-100 dark:hover:bg-[#262933]'
              }`}
            >
              <Wrench className="w-4 h-4 shrink-0" />
              <span>Obory{selectedCraftCount > 0 ? ` (${selectedCraftCount})` : ''}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${openSection === 'crafts' ? 'rotate-180' : ''}`}
              />
            </button>

            <button
              type="button"
              aria-expanded={openSection === 'regions'}
              aria-controls="job-filter-regions"
              onClick={() => setOpenSection((prev) => (prev === 'regions' ? null : 'regions'))}
              className={`flex-1 sm:flex-initial h-11 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border-2 border-[#111111] ${inputBorder} text-xs sm:text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                openSection === 'regions' || selectedRegionCount > 0
                  ? `bg-[#FEF08A] text-[#111111] ${pillShadow}`
                  : 'bg-[#FFFDF7] dark:bg-[#121318] text-[#111111] dark:text-white hover:bg-stone-100 dark:hover:bg-[#262933]'
              }`}
            >
              <MapPin className="w-4 h-4 shrink-0" />
              <span>Kraje{selectedRegionCount > 0 ? ` (${selectedRegionCount})` : ''}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${openSection === 'regions' ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Panel Obory */}
        {openSection === 'crafts' && (
          <div
            id="job-filter-crafts"
            className="mt-3 pt-3 border-t-2 border-[#111111]/15 dark:border-stone-700 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wide text-stone-600 dark:text-stone-400">
                Obory (můžeš vybrat více)
              </span>
              <div className="flex items-center gap-1.5">
                {selectedCraftCount > 0 && (
                  <button
                    type="button"
                    onClick={() => clearKind('craft')}
                    className="py-1 px-1.5 text-xs font-extrabold underline text-stone-700 dark:text-stone-300 hover:text-[#111111] dark:hover:text-white cursor-pointer"
                  >
                    Všechny obory
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpenSection(null)}
                  className="py-1 px-1.5 text-xs font-extrabold text-stone-600 dark:text-stone-400 hover:text-[#111111] dark:hover:text-white cursor-pointer"
                >
                  Zavřít
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {CRAFT_CATEGORIES.map((cat) => {
                const selected = currentPref.crafts.includes(cat.id);
                const count = craftCounts.get(cat.id) ?? 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleToken('craft', cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#111111] ${inputBorder} text-xs font-extrabold transition-all cursor-pointer ${
                      selected
                        ? `bg-[#FEF08A] text-[#111111] ${pillShadow}`
                        : 'bg-[#FFFDF7] dark:bg-[#121318] text-[#111111] dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-[#262933]'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`text-[11px] font-bold ${
                        selected
                          ? 'text-stone-700'
                          : count > 0
                            ? 'text-stone-500 dark:text-stone-400'
                            : 'text-stone-400 dark:text-stone-500'
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Panel Kraje */}
        {openSection === 'regions' && (
          <div
            id="job-filter-regions"
            className="mt-3 pt-3 border-t-2 border-[#111111]/15 dark:border-stone-700 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wide text-stone-600 dark:text-stone-400">
                Kraje (můžeš vybrat více)
              </span>
              <div className="flex items-center gap-1.5">
                {selectedRegionCount > 0 && (
                  <button
                    type="button"
                    onClick={() => clearKind('region')}
                    className="py-1 px-1.5 text-xs font-extrabold underline text-stone-700 dark:text-stone-300 hover:text-[#111111] dark:hover:text-white cursor-pointer"
                  >
                    Všechny kraje
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpenSection(null)}
                  className="py-1 px-1.5 text-xs font-extrabold text-stone-600 dark:text-stone-400 hover:text-[#111111] dark:hover:text-white cursor-pointer"
                >
                  Zavřít
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {REGIONS.map((region) => {
                const selected = currentPref.regions.includes(region);
                const count = regionCounts.get(region) ?? 0;
                return (
                  <button
                    key={region}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleToken('region', region)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#111111] ${inputBorder} text-xs font-extrabold transition-all cursor-pointer ${
                      selected
                        ? `bg-[#FEF08A] text-[#111111] ${pillShadow}`
                        : 'bg-[#FFFDF7] dark:bg-[#121318] text-[#111111] dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-[#262933]'
                    }`}
                  >
                    <span>{region}</span>
                    <span
                      className={`text-[11px] font-bold ${
                        selected
                          ? 'text-stone-700'
                          : count > 0
                            ? 'text-stone-500 dark:text-stone-400'
                            : 'text-stone-400 dark:text-stone-500'
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Aktivní štítky + výchozí preference + Reset */}
        {showFooter && (
          <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t-2 border-[#111111]/15 dark:border-stone-700">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              {filters.tokens.map((token) => (
                <span
                  key={`${token.kind}:${token.value}`}
                  className="inline-flex items-center gap-1.5 bg-[#FEF08A] text-[#111111] border-2 border-[#111111] rounded-lg px-2.5 py-1 text-xs font-extrabold"
                >
                  <TokenIcon kind={token.kind} />
                  {tokenLabel(token)}
                  <button
                    type="button"
                    onClick={() => removeToken(token)}
                    aria-label={`Zrušit filtr ${tokenLabel(token)}`}
                    className="leading-none cursor-pointer hover:text-rose-700"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 ml-auto">
              {showProfileShortcut && onApplyProfile && (
                <button
                  type="button"
                  onClick={onApplyProfile}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 border-[#111111] ${inputBorder} bg-[#FFFDF7] dark:bg-[#121318] hover:bg-stone-100 dark:hover:bg-[#262933] text-xs font-extrabold text-[#111111] dark:text-stone-200 ${pillShadow} transition-all cursor-pointer`}
                  title="Předvyplnit obory a kraje z mého profilu"
                >
                  <UserRound className={btnIconCls} />
                  <span>Podle mého profilu</span>
                </button>
              )}

              {matchesSavedDefault ? (
                <>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 border-[#111111] dark:border-emerald-500/60 bg-emerald-100 dark:bg-emerald-950/80 text-xs font-extrabold text-emerald-950 dark:text-emerald-200">
                    <BookmarkCheck className={btnIconCls} />
                    <span>Výchozí filtr</span>
                  </span>
                  {onClearDefault && (
                    <button
                      type="button"
                      onClick={onClearDefault}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 border-[#111111] ${inputBorder} bg-[#FFFDF7] dark:bg-[#121318] hover:bg-stone-100 dark:hover:bg-[#262933] text-xs font-extrabold text-stone-700 dark:text-stone-300 ${pillShadow} transition-all cursor-pointer`}
                      title="Smazat uložený výchozí filtr"
                    >
                      <X className={btnIconCls} />
                      <span>Zrušit výchozí</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  {!isEmptyFilterPref(currentPref) && onSaveDefault && (
                    <button
                      type="button"
                      onClick={onSaveDefault}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 border-[#111111] bg-[#FEF08A] hover:bg-[#FDE047] text-xs font-extrabold text-[#111111] ${pillShadow} transition-all cursor-pointer`}
                      title="Uložit vybrané obory a kraje jako výchozí filtr pro příště"
                    >
                      <Bookmark className={btnIconCls} />
                      <span>Uložit jako výchozí</span>
                    </button>
                  )}
                  {hasSavedDefault && onApplyDefault && (
                    <button
                      type="button"
                      onClick={onApplyDefault}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 border-[#111111] ${inputBorder} bg-[#FFFDF7] dark:bg-[#121318] hover:bg-[#FEF08A]/50 dark:hover:bg-[#262933] text-xs font-extrabold text-[#111111] dark:text-stone-200 ${pillShadow} transition-all cursor-pointer`}
                    >
                      <BookmarkCheck className={btnIconCls} />
                      <span>Použít výchozí</span>
                    </button>
                  )}
                  {hasSavedDefault && onClearDefault && (
                    <button
                      type="button"
                      onClick={onClearDefault}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 border-[#111111] ${inputBorder} bg-[#FFFDF7] dark:bg-[#121318] hover:bg-stone-100 dark:hover:bg-[#262933] text-xs font-extrabold text-stone-700 dark:text-stone-300 ${pillShadow} transition-all cursor-pointer`}
                      title="Smazat uložený výchozí filtr"
                    >
                      <X className={btnIconCls} />
                      <span>Zrušit výchozí</span>
                    </button>
                  )}
                </>
              )}

              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={onReset}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 border-[#111111] bg-rose-100 hover:bg-rose-200 text-xs font-extrabold text-[#111111] ${pillShadow} transition-all cursor-pointer`}
                  title="Zobrazit všechny inzeráty"
                >
                  <RotateCcw className={btnIconCls} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  const isMineActive = filters.mineOnly;

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsSuggestOpen(false);
    } else if (e.key === 'ArrowDown' && suggestions.length > 0) {
      e.preventDefault();
      setIsSuggestOpen(true);
      setActiveIdx((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp' && suggestions.length > 0) {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter' && query && isSuggestOpen && suggestions.length > 0) {
      e.preventDefault();
      addToken(suggestions[Math.min(activeIdx, suggestions.length - 1)]);
    } else if (e.key === 'Backspace' && !filters.searchQuery && filters.tokens.length > 0) {
      removeToken(filters.tokens[filters.tokens.length - 1]);
    }
  };

  // Návrhy po druzích; pořadí v poli `suggestions` už je seřazené podle druhu.
  const groups: { kind: TokenKind; items: { s: Suggestion; idx: number }[] }[] = [];
  suggestions.forEach((s, idx) => {
    const last = groups[groups.length - 1];
    if (last && last.kind === s.kind) last.items.push({ s, idx });
    else groups.push({ kind: s.kind, items: [{ s, idx }] });
  });

  return (
    <div
      className={`bg-white dark:bg-[#1C1E26] border-2 border-[#111111] dark:border-stone-500 rounded-2xl p-3.5 sm:p-5 ${cardShadow} mb-5 sm:mb-6 transition-colors`}
    >
      <div className="flex gap-2.5 sm:gap-3">
        {/* Vyhledávání + návrhy z existujících zakázek */}
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#111111] dark:text-stone-300 pointer-events-none" />
          <input
            type="text"
            role="combobox"
            aria-expanded={isSuggestOpen && suggestions.length > 0}
            aria-autocomplete="list"
            aria-controls="job-suggestions"
            placeholder="Hledat zakázku, město, kraj, obor nebo zadavatele…"
            value={filters.searchQuery}
            onChange={(e) => {
              onChange({ ...filters, searchQuery: e.target.value });
              setActiveIdx(0);
              setIsSuggestOpen(true);
            }}
            onFocus={() => setIsSuggestOpen(true)}
            onBlur={() => setIsSuggestOpen(false)}
            onKeyDown={onKeyDown}
            className={`w-full h-11 pl-10 pr-3.5 rounded-xl border-2 border-[#111111] ${inputBorder} bg-[#FFFDF7] dark:bg-[#121318] text-sm focus:outline-hidden focus:bg-[#FEF08A]/30 dark:focus:border-[#FEF08A] transition-all placeholder:text-stone-500 dark:placeholder:text-stone-400 text-[#111111] dark:text-white font-semibold`}
          />

          {isSuggestOpen && suggestions.length > 0 && (
            <div
              id="job-suggestions"
              role="listbox"
              className="absolute left-0 right-0 top-full mt-1.5 z-20 max-h-80 overflow-y-auto bg-white dark:bg-[#1C1E26] border-2 border-[#111111] dark:border-stone-400 rounded-xl shadow-[3px_3px_0px_#111111] dark:shadow-[3px_3px_0px_#000000] p-1.5"
            >
              {groups.map((group) => (
                <div key={group.kind}>
                  <div className="px-3 pt-1.5 pb-1 text-[11px] font-extrabold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                    {KIND_LABEL[group.kind]}
                  </div>
                  {group.items.map(({ s, idx }) => (
                    <button
                      key={`${s.kind}:${s.value}`}
                      type="button"
                      role="option"
                      aria-selected={idx === activeIdx}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => addToken(s)}
                      className={`flex w-full items-center justify-between gap-3 text-left px-3 py-2 rounded-lg text-sm font-bold text-[#111111] dark:text-white cursor-pointer ${
                        idx === activeIdx ? 'bg-[#FEF08A] dark:bg-[#323644]' : 'hover:bg-[#FEF08A]/60 dark:hover:bg-[#323644]'
                      }`}
                    >
                      <span className="truncate">{s.label}</span>
                      <span className="text-xs font-extrabold text-stone-500 dark:text-stone-400 shrink-0">{s.count}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          aria-pressed={isMineActive}
          onClick={() => onChange({ ...filters, mineOnly: !isMineActive })}
          className={`h-11 shrink-0 inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 rounded-xl border-2 border-[#111111] ${inputBorder} text-xs font-extrabold transition-all cursor-pointer ${
            isMineActive
              ? `bg-[#FEF08A] text-[#111111] ${pillShadow}`
              : 'bg-[#FFFDF7] dark:bg-[#121318] text-[#111111] dark:text-white'
          }`}
        >
          <UserRound className="w-4 h-4 shrink-0" />
          <span className="sm:hidden">Moje</span>
          <span className="hidden sm:inline">Moje inzeráty</span>
        </button>
      </div>

      {(filters.tokens.length > 0 || activeCount > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t-2 border-[#111111]/15 dark:border-stone-700">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {filters.tokens.map((token) => (
              <span
                key={`${token.kind}:${token.value}`}
                className="inline-flex items-center gap-1.5 bg-[#FEF08A] text-[#111111] border-2 border-[#111111] rounded-lg px-2.5 py-1 text-xs font-extrabold"
              >
                <TokenIcon kind={token.kind} />
                {tokenLabel(token)}
                <button
                  type="button"
                  onClick={() => removeToken(token)}
                  aria-label={`Zrušit filtr ${tokenLabel(token)}`}
                  className="leading-none cursor-pointer hover:text-rose-700"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 border-[#111111] bg-rose-100 hover:bg-rose-200 text-xs font-extrabold text-[#111111] ${pillShadow} transition-all cursor-pointer`}
              title="Obnovit filtry"
            >
              <RotateCcw className={btnIconCls} />
              <span>Reset</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
