const P = {
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', plan: 'M5 6h14v14H5zM5 10h14M9 4v4M15 4v4', track: 'M12 21s6-5.3 6-11a6 6 0 1 0-12 0c0 5.7 6 11 6 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  stats: 'M5 20V11M12 20V5M19 20v-6', flag: 'M6 21V4M6 5h11l-2.5 4L17 13H6', back: 'M9 5l7 7-7 7', next: 'M15 5l-7 7 7 7', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  book: 'M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8v.01', alert: 'M12 4 2.8 20h18.4zM12 10v4M12 17v.01',
  check: 'M5 12.5 10 17l9-10', pause: 'M8 5v14M16 5v14', play: 'M8 5v14l11-7z', skip: 'M6 5l10 7-10 7zM19 5v14', phone: 'M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z',
  pulse: 'M3 12h4l2.5-6 4 13 2.5-7h5', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', sound: 'M5 9v6h4l5 4V5L9 9zM17 9a4 4 0 0 1 0 6', mute: 'M5 9v6h4l5 4V5L9 9zM17 10l4 4M21 10l-4 4', plus: 'M12 5v14M5 12h14', stop: 'M6 6h12v12H6z',
};
export type IconName = keyof typeof P;
export const Icon = ({ name, className = '', size = 24 }: { name: IconName; className?: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill={name === 'play' || name === 'stop' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}><path d={P[name]} /></svg>
);
