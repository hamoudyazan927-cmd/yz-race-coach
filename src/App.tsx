import { MotionConfig, motion } from 'framer-motion';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useStore } from './state/store';
import { go, useRoute } from './state/router';
import { Icon, type IconName } from './ui/icons';
import { Button } from './ui/kit';
import { Onboarding } from './screens/Onboarding';
import { Dashboard } from './screens/Dashboard';
import { Plan } from './screens/Plan';
import { Workout } from './screens/Workout';
import { Tracker } from './screens/Tracker';
import { RaceDay } from './screens/RaceDay';
import { Library } from './screens/Library';
import { CheckInScreen } from './screens/CheckIn';
import { SettingsScreen } from './screens/Settings';
const Analytics = lazy(() => import('./screens/Analytics'));

const TABS: [string, string, IconName][] = [['', 'الرئيسية', 'home'], ['plan', 'الخطة', 'plan'], ['track', 'المسجّل', 'track'], ['stats', 'التحليل', 'stats'], ['race', 'السباق', 'flag']];

export function App() {
  const { profile } = useStore();
  const route = useRoute(), page = route[0] ?? '', arg = route[1];
  const [update, setUpdate] = useState<(() => void) | null>(null);
  useEffect(() => { const f = (e: Event) => setUpdate(() => (e as CustomEvent<() => void>).detail); window.addEventListener('app-update', f); return () => window.removeEventListener('app-update', f); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [page, arg]);

  if (!profile) return <MotionConfig reducedMotion="user"><Onboarding /></MotionConfig>;
  const screen = page === 'plan' ? <Plan day={arg} /> : page === 'track' ? <Tracker /> : page === 'race' ? <RaceDay /> : page === 'library' ? <Library id={arg} /> : page === 'checkin' ? <CheckInScreen next={arg} />
    : page === 'settings' ? <SettingsScreen /> : page === 'workout' ? <Workout kind={arg ?? 'today'} /> : page === 'stats' ? <Suspense fallback={null}><Analytics /></Suspense> : <Dashboard />;
  return (
    <MotionConfig reducedMotion="user">
      <div key={page + (arg ?? '')}>{screen}</div>
      {update && page !== 'workout' && page !== 'track' && <div className="fixed inset-x-4 bottom-28 z-30 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink p-3 ps-4 text-bg"><span className="grow">يوجد تحديث للتطبيق.</span><Button onClick={update}>حدّث</Button></div>}
      {page !== 'workout' && (
        <nav aria-label="التنقل الرئيسي" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]">
          <ul className="mx-auto flex max-w-xl">{TABS.map(([p, label, icon]) => { const on = page === p; return (
            <li key={p} className="grow basis-0"><button type="button" onClick={() => go(p)} aria-current={on ? 'page' : undefined} className={`relative flex min-h-16 w-full flex-col items-center justify-center gap-0.5 text-xs ${on ? 'font-semibold text-accent' : 'text-mute'}`}>
              {on && <motion.span layoutId="tab" className="absolute top-0 h-1 w-10 rounded-b-full bg-accent" />}<Icon name={icon} />{label}</button></li>); })}</ul>
        </nav>)}
    </MotionConfig>
  );
}
