const glyphs = {
  plans:
    '<rect x="3" y="4.5" width="18" height="17" rx="4"/><path d="M7 2v5m10-5v5M3 10h18M8 15l2.5 2.5 5-5"/>',
  calendar: '<rect x="2.5" y="3" width="19" height="18" rx="4"/><path d="M3 9h18M9 10v11m6-11v11M3 15h18"/>',
  add: '<path stroke-width="2.7" d="M12 4.5v15M4.5 12h15"/>',
  timer: '<circle cx="12" cy="13.5" r="8.5"/><path d="M9 2h6m-3 0v3m6.2 2.3 2.1-2.1M12 9v4.5l3 1.5"/>',
  account: '<circle cx="12" cy="8" r="4.8"/><path d="M3.5 21c.8-4.5 4.1-6.4 8.5-6.4s7.7 1.9 8.5 6.4"/>',
  play: '<path fill="currentColor" stroke="none" d="M6 5.3c0-1.7 1.75-2.56 3.1-1.7l10.6 6.7c1.4.88 1.4 2.52 0 3.4L9.1 20.4C7.75 21.26 6 20.4 6 18.7Z"/>',
  pause: '<path stroke-width="4.5" d="M8 5v14M16 5v14"/>',
  reset: '<path d="M4.2 9a8.25 8.25 0 1 1 .2 6.6M4 3.8V9h5.3"/>',
  skip: '<path d="M5 5.4c0-1 1-1.4 1.9-.8l8.6 6.5a1.1 1.1 0 0 1 0 1.8l-8.6 6.5c-.9.6-1.9.2-1.9-.8ZM19.5 4.5v15"/>',
  fold: '<path d="m4 12 2-7a2 2 0 0 1 2-1.5h11a1 1 0 0 1 1 1.3L18 12m-14 0h14l3 6a1.5 1.5 0 0 1-1.4 2.2H8.4a2 2 0 0 1-1.8-1.1ZM11 17h4"/>',
}
export const glyph = (name) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]}</svg>`
