const P: Record<string, string> = {
  universe: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM3.5 16.5c-1.6-2.4 1-6 5.5-8.600s9.9-3.3 11.5-.9-1 6-5.5 8.6-9.9 3.3-11.5.9Z',
  lab: 'M9 3h6M10 3v6l-5.2 9A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-3L14 9V3M7.5 15h9', journey: 'M5 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM19 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM7 18h8a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h8',
  graph: 'M6 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM9 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 6.500l8 1.200M16.8 9.6 10.2 16.500M6.5 8l2 8', progress: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l5 5', settings: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', tutor: 'M4 5h16v11H10l-5 4v-4H4ZM8 9h8M8 12h5',
  close: 'M6 6l12 12M18 6 6 18', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', play: 'M7 5v14l12-7Z', pause: 'M8 5v14M16 5v14', reset: 'M4 12a8 8 0 1 0 2.5-5.800M4 4v5h5', check: 'M5 12.500l4.5 4.500L19 7.5', pin: 'M9 4h6l-1 6 3 3H7l3-3ZM12 13v7',
  send: 'M4 12l16-8-6 16-3-7Z', table: 'M4 5h16v14H4ZM4 10h16M10 5v14', up: 'M12 19V6M6 12l6-6 6 6', down: 'M12 5v13M6 12l6 6 6-6',
}
export const Icon = ({ n, s = 20 }: { n: keyof typeof P | string; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d={P[n]} /></svg>
)
