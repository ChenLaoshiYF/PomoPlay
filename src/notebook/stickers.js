const objects = [
  `<path d="M35 21l-9 -10Q13 9 11 23l11 7M64 21l10 -10q14 -2 16 12L78 31" fill="#fa745b"/>
 <path d="M29 53l-6 9m46-9 6 9" stroke-width="5"/><circle cx="49" cy="35" r="27" fill="#fb785a"/>
 <circle cx="49" cy="35" r="21" fill="#fff8df"/><path d="M49 19v16l11 5" fill="none" stroke-width="3.2"/><circle cx="49" cy="35" r="2" fill="#754431"/>
 <path d="M32 34h2m31 0h2M49 50v2M85 5l5 -4m1 11 6 -1" fill="none"/>`,
  `<path d="M10 23Q35 14 50 25Q68 16 90 24v35Q68 52 50 62Q33 54 10 59z" fill="#8bb2d7"/>
 <path d="M14 17Q36 11 50 23Q65 11 86 17v37Q64 48 50 58Q32 47 14 54z" fill="#fffdf0"/>
 <path d="M50 23v35M23 28l16 1m-16 6 15 2m-15 6 9 1M60 32l14 -3m-13 11 16 -4" fill="none"/>
 <path d="M70 16l-1 14 5 -4 5 2V15z" fill="#fb8266"/><path d="M52 14l-3 -8m9 7 4 -6" fill="none"/>`,
  `<g transform="rotate(-11,50,34)"><rect x="14" y="15" width="70" height="44" rx="5" fill="#ffd16f"/><path d="M15 55l31 -25h7l30 25M17 17l30 25q3 2 6 -1l28 -24" fill="#ffeead"/>
 <path d="M50 37q-11 -11 -12 -1q-2 7 12 13q15 -8 10 -14q-6 -7 -10 2" fill="#ff8060"/></g>
 <path d="M8 35H1m6 9h-3m85-27 7-3m-6 10h8" fill="none"/>`,
  `<ellipse cx="50" cy="55" rx="38" ry="7" fill="#c1ddcc"/><path d="M64 30q33 -10 20 9q-3 7 -16 6" fill="#fdf2cd"/>
 <path d="M22 24H72Q71 60 47 55Q23 57 22 24Z" fill="#93c9a8"/>
 <ellipse cx="47" cy="24" rx="25" ry="5" fill="#fffae1"/><ellipse cx="47" cy="25" rx="20" ry="3.2" fill="#9e6841" stroke="none"/>
 <path d="M36 15q7 -4 2 -12m14 13q-8 -6 2 -12M37 36v2m20 -2v2m-14 3q4 5 8 0" fill="none"/>`,
]
export const sticker = (q) =>
  `<svg class="sticker" viewBox="0 0 102 69" aria-hidden="true"><ellipse cx="50" cy="62" rx="39" ry="4" fill="currentColor" opacity=".1"/><g stroke="#57382e" stroke-linecap="round" stroke-width="2.3" stroke-linejoin="round">${objects[q]}</g></svg>`
