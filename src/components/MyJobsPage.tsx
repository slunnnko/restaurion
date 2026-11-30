'use client';

import React, { useEffect, useState } from 'react';
import { OwnProfile } from '@/types/api';
import { api, ApiError } from '@/lib/api';
import { formatRange } from '@/lib/format';
import { BackToBoardButton, ContactBox, ErrorBox, cardCls, secondaryBtn } from './ui';
import { MyListings } from './MyListings';
import { InvitationsList } from './InvitationsList';
import { UserRound } from 'lucide-react';

interface MyJobsPageProps {
  user: OwnProfile;
  onUserChange: (user: OwnProfile) => void;
  onBack: () => void;
  onOpenProfile: () => void;
  onListingsChanged?: () => void;
}

/** D61: samostatná stránka pro Poptávky pro mě, Moje inzeráty a Moje domluvené zakázky (oddělené od nastavení profilu). */
export const MyJobsPage: React.FC<MyJobsPageProps> = ({
  user,
  onUserChange,
  onBack,
  onOpenProfile,
  onListingsChanged,
}) => {
  const [booked, setBooked] = useState(user.booked);
  const [invitationCount, setInvitationCount] = useState<number | null>(null);
  const [loadError, setLoadError] = useState('');

  const refresh = async () => {
    setLoadError('');
    try {
      const data = await api<{ profile: OwnProfile }>('/api/profile');
      setBooked(data.profile.booked);
      onUserChange(data.profile);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Zakázky se nepodařilo načíst.');
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    // jednou při otevření
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sectionTitle = 'font-serif text-lg font-bold text-[#111111] dark:text-white mb-3';

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex-1 w-full relative z-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackToBoardButton onClick={onBack} />
        <button type="button" onClick={onOpenProfile} className={secondaryBtn}>
          <UserRound className="w-4 h-4 shrink-0" />
          <span>Nastavení profilu</span>
        </button>
      </div>

      {loadError && <ErrorBox message={loadError} onRetry={() => void refresh()} />}

      {invitationCount !== 0 && (
        <section className={`${cardCls} p-5 sm:p-6`} id="poptavky-pro-me">
          <h2 className={sectionTitle}>Poptávky pro mě</h2>
          <InvitationsList onChanged={() => onListingsChanged?.()} onLoaded={setInvitationCount} />
        </section>
      )}

      <section className={`${cardCls} p-5 sm:p-6`}>
        <h2 className={sectionTitle}>Moje inzeráty</h2>
        <MyListings onChanged={() => onListingsChanged?.()} onNeedProfile={onOpenProfile} />
      </section>

      <section className={`${cardCls} p-5 sm:p-6`}>
        <h2 className={sectionTitle}>Moje domluvené zakázky</h2>
        {booked.length === 0 ? (
          <p className="text-xs font-bold text-stone-600 dark:text-stone-400">Zatím žádné domluvené zakázky.</p>
        ) : (
          <ul className="space-y-3">
            {booked.map((b) => (
              <li
                key={b.engagementId}
                className="p-3 rounded-xl border-2 border-[#111111] dark:border-stone-500 bg-[#FFFDF7] dark:bg-[#121318] space-y-2"
              >
                <div className="text-sm font-extrabold text-[#111111] dark:text-white break-words">{b.title}</div>
                <div className="text-xs font-bold text-stone-700 dark:text-stone-300">
                  {b.city} · {formatRange(b.dateFrom, b.dateTo)}
                </div>
                <ContactBox title="Zadavatel" contact={b.posterContact} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
};
