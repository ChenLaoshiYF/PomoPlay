import { shoePair } from './shoes.js'
const hats = [
  '',
  '<path d="M-34 -29q-5 -44 28 -41q31 -4 37 37l-12 8z" fill="#c15839"/><path d="M-44 -24q38 -26 90 -11l-4 11q-43 -9 -80 11z" fill="#dd7948"/><circle cx="-5" cy="-74" r="9" fill="#fef0c0"/>',
  '<path d="M-6 -43q-29 -37 -40 -18q-14 29 17 31l26 -4q29 15 40 7q16 -14 6 -31q-10 -19 -49 15" fill="#f493ac"/><circle cx="-2" cy="-40" r="11" fill="#fde6ce"/>',
  '<path d="M-38 -54q36 -16 76 2l-5 25q-39 -7 -66 0z" fill="#246b5c"/><ellipse cy="-30" rx="54" ry="10" fill="#569e82"/><path d="M-34 -42q33 -9 69 0" stroke="#fff1cf" stroke-width="6"/>',
  '<path d="M-28 -27l-9 -37 24 15 12 -26 14 25 25 -14 -8 37z" fill="#ffcc5a"/><circle cy="-46" r="6" fill="#ffeabb"/>',
  '<path d="M-29 -28q-3 -36 -21 -42q-11 48 5 68M27 -29q3 -35 19 -43q16 53 4 65" fill="#fff0d3"/><path d="M-33 -28q-5 -23 -13 -30m78 30q8 -28 11 -30" stroke="#ffb8a0" stroke-width="6"/>',
]
export function garden(stage = 0, hat = 0, shoes = 0) {
  const plant = Array.from({ length: stage + 1 }, (_, i) => {
    const y = 116 - 18 * i,
      x = 38 + (i % 2) * 10,
      dir = i % 2 ? 1 : -1
    return `<g transform="translate(${x},${y}) scale(${dir} 1)"><path d="M0 4q12 -22 32 -16q-9 22 -32 16" fill="#5d9974"/><path d="M2 3l17 -10" stroke="#41684c"/>${stage > 1 ? '<circle cx="5" cy="-7" r="' + (stage === 2 ? 5 : 9) + '" fill="' + ['', '', '#ffc944', '#9eb852', '#f25d42'][stage] + '"/>' : ''}</g>`
  }).join('')
  return `<svg viewBox="0 0 266 188" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
 <ellipse cx="131" cy="164" rx="120" ry="13" fill="#502607" opacity=".1"/>
 <g stroke="#563c2e" stroke-width="2.1">
 <path d="M44 132q-9 -40 0 -${16 + 18 * stage}" stroke="#447357" stroke-width="5" fill="none"/>${plant}
 <path d="M20 125h46l-8 35H27z" fill="#c87b51"/><rect x="16" y="120" width="54" height="11" rx="4" fill="#f7a867"/>
 <g class="littleFriend" transform="translate(150 94)">
 ${buddy(hat, shoes)}
 </g></g>
 <g fill="#e68939"><path d="M85 11l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM229 107l2 8 8 2-8 2-2 8-3-8-8-2 8-2z"/></g>
 </svg>`
}

export function buddy(hat, shoes) {
  return `<path d="M-20 32l-3 26m43 -26l5 26" stroke-width="4"/>
 ${shoePair(shoes)}
 <path d="M-46 2q-15 19 -26 11t-7 -17m122 10q29 6 35 -22" fill="none" stroke-width="4"/>
 <path d="M-51 -4Q-48 -49 -3 -37Q45 -48 50 -4Q56 39 5 41Q-51 45 -51 -4" class="tomatoHull" fill="#f86548"/>
 <path d="M-47 -12Q-43 -38 -9 -34Q37 -42 44 -8Q28 19 -12 16Q-48 14 -47 -12" class="tomatoLight" fill="#ff8664" stroke="none"/>
 <path d="M-37 -17Q-35 -22 -28 -24" stroke="#ffb698" stroke-width="6"/>
 <path d="M-5 -38Q-10 -53 -26 -53q7 12 14 15q-18 -1 -22 10q16 -6 25 0l7 10 7 -12 26 2q-7 -11 -22 -10q14 -9 10 -17q-16 4 -22 17" fill="#5b9b5c"/>
 ${hats[hat] || ''}
 <g class="eyeFrame"><g fill="#37231c" class="blinking"><ellipse cx="-19" cy="1" rx="3.5" ry="5"/><ellipse cx="18" cy="1" rx="3.5" ry="5"/></g></g>
 <path d="M-5 7q5 8 11 0" stroke-width="3" fill="none"/>
 <path d="M-32 8h9m48 0h9" stroke="#d83e27" stroke-width="5"/>
 <path d="M69 -19q-7 -15 4 -15q4 -12 10 1q15 0 5 12l-9 9z" fill="#fff5d3"/>`
}
