const note =
  '<path d="M0 0v-13l10-3v13M0-12l10-3" fill="none"/><ellipse cx="-3" rx="3.5" ry="2.4"/><ellipse cx="7" cy="-3" rx="3.5" ry="2.4"/>'
const face = `<path fill="#ff7866" d="M-1-23C-35-34-44 18-17 26Q-2 31 14 27C46 22 36-34-1-23Z"/>
<path fill="#ff9480" stroke="none" d="M-2-21Q-26-28-29 3Q-24 23 1 23Q24 22 28 6Q27-26-2-21"/>
<path d="M-25-6Q-24-12-19-14" stroke="white" stroke-width="3"/>
<path fill="#88b875" d="M-2-24Q-8-32-19-29L-11-23L-22-18Q-13-15-5-19L-1-13L4-20Q13-14 19-19L9-24L17-29Q9-32 2-26L5-34L0-35Z"/>
<path d="M-12-1v2M9-2v2" stroke-width="3.5"/>
<path d="M-6 3q1 5 4 1q4 4 5-1" fill="none"/>
<path stroke="#e65245" stroke-width="3" d="M-19 5h5M12 4h5"/>`
export const band = `<svg viewBox="0 0 390 128" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<g stroke="#292a31" fill="#292a31" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65">
<g transform="translate(48 80) rotate(-29) scale(1.18)">${note}</g>
<g transform="translate(81 30) rotate(20) scale(.72)">${note}</g>
<g transform="translate(311 32) rotate(-22) scale(1.16)">${note}</g>
<g transform="translate(355 83) rotate(14) scale(.85)">${note}</g>
<path d="M22 24q7-1 7-10q1 9 7 10q-6 1-7 9q0-8-7-9M194 41q6-1 6-8q1 7 6 8q-5 1-6 8q0-7-6-8M324 68q4 0 4-6q1 6 5 6q-4 1-5 6q0-5-4-6" fill="#ffd278"/>
<g transform="translate(138 52) rotate(-6)">
<path fill="#fff6dc" d="M-17 18Q-39 31-33 51Q-25 62 3 60Q31 58 24 30L14 18"/>
<path fill="#ff8871" d="M-28 51Q-44 40-41 57Q-38 64-19 60M13 56Q24 41 31 53Q34 63 12 61"/>
${face}
<g transform="translate(5 41) rotate(-22)">
<path fill="#e5a559" d="M0-11C-9-10-19-24-29-12C-39 0-30 20-15 14Q-5 10 1 12Q16 6 9-6Z"/>
<path fill="#d19865" d="M4-3H37V3H4Z"/>
<path fill="#e6b987" d="M34-4H46V4H34ZM37-6v2m6-2v2M37 6V4m6 2V4"/>
<circle cx="-7" r="5"/><path d="M-20-6V5M-20 0H35" stroke-width="1.1"/>
</g>
<path fill="#ff8871" d="M-28 28q10-5 19 5q4 8-7 9q-14-3-12-14M23 37q-9-7-2-11q7-4 10 3q0 7-8 8"/>
</g>
<g transform="translate(245 55) rotate(7)">
<path fill="#f9e4a1" d="M-15 18Q-38 50-15 55Q0 63 24 48Q29 32 13 17"/>
<path fill="#ff8871" d="M-15 47q-10 0-10 11q4 9 18-3M14 47q17-2 13 8q-6 5-15-1"/>
${face}
<path fill="#a9cfbe" d="M-30 23q16-1 28 7q15-10 29-7l-2 25q-19 1-26 7q-13-6-27-6Z"/>
<path d="M-2 30l1 25M8 34l10-3M8 38l10-3M-21 32l10 3"/>
<path fill="#ff8871" d="M-24 32q8 9-7 11q-11-2-5-10q4-6 12-1M27 31q-10 7 0 12q12 0 9-9q-2-6-9-3"/>
</g>
<path d="M90 116q32 2 95 0m-77 4h20m78-3h84m-24 4h12M56 100h8m-4-4v8M301 108h8m-4-4v8" fill="none"/>
</g></svg>`
export const rings = `<svg viewBox="0 0 58 21" aria-hidden="true">${[0, 19, 38].map((x) => `<g transform="translate(${x} 0)" stroke="#26272d" stroke-width="1.6"><circle cx="12" cy="16" r="3" fill="white"/><path d="M3 9C0-1 15-2 13 16H10C12 3 5 4 6 9Z" fill="#e6e5e2"/></g>`).join('')}</svg>`
export const windowArt = `<svg viewBox="0 0 390 110" aria-hidden="true"><g stroke="#28282f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="#fff">
<path fill="#f2faff" d="M67 1h254v95H67z"/><path d="M193 1v94M67 48h256"/>
<circle fill="#ffe2a0" cx="246" cy="26" r="12"/>
<path d="M79 31h62q-1-10-13-8q-11-19-27-1q-15-3-22 9Z"/>
<path fill="#fce3cf" d="M10 0Q16 50 65 62L43 96H12L5 106H0V0M380 0Q375 50 325 62L347 96H378L385 106H390V0"/>
<path fill="none" d="M34 0q5 33 30 53M55 0q0 24 12 38M356 0q-5 33-30 53M335 0q0 24-12 38"/>
<path fill="#fde0a2" d="m43 59 17 10 5-7-19-10ZM347 59l-17 10-5-7 19-10Z"/>
<g transform="translate(151 67) rotate(-9)">${face}</g><g transform="translate(223 76) scale(.76) rotate(12)">${face}</g>
<path d="M17 95h356v7H17Z"/><path fill="#ff8c76" d="M131 97q-8-11 3-11t7 11ZM166 97q-8-11 3-11t7 11ZM209 97q-7-8 3-8t6 8ZM232 97q-7-8 3-8t6 8Z"/>
<path fill="#a4c395" d="M294 79q-25-3-23-20q21-3 23 20q1-18 21-20q-1 15-21 20Z"/><path fill="#efbd8d" d="M280 77h27l-4 18h-20Z"/>
</g></svg>`
export const study = `<svg viewBox="0 0 390 120" aria-hidden="true"><g stroke="#28282f" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" fill="white">
<path d="M1 95h388M41 108h29m159-3h52m50 6h19"/>
<path fill="#ffe5ab" d="m33 21 25-1 9 25H23ZM43 46h5v44h-5ZM30 94q15-13 31 0Z"/>
<path d="M55 46v14"/><circle cx="55" cy="61" r="2"/>
<g transform="translate(139 53) rotate(6)">${face}</g>
<path fill="#ffd993" d="M106 94q3-24 23-14l36-5q12 4 13 19Z"/>
<path fill="#dae4ed" d="M138 57h68l-13 37h-66Z"/><circle cx="166" cy="75" r="5"/>
<path fill="#ff8b74" d="M127 91q-6-11-13 0v3h13Z"/>
<path fill="#95c7ab" d="M86 75h17l-3 19H88Z"/><path d="M102 78q15-1 0 10M94 69q-6-5 0-11" fill="none"/>
<path fill="#e4ebe2" d="M238 94q-14-12 3-14h84q18 12-4 14Z"/>
<g transform="translate(278 64) rotate(12)">${face}<path d="M-17 0h10M5 0h9" stroke-width="4" stroke="#ff9480"/><path d="M-15 0q4 3 7 0M5 0q4 3 8 0"/></g>
<path fill="#b9d9ed" d="M234 95q12-22 44-14q19 10 27-5q19-5 23 19Z"/>
<path d="M312 47h9l-9 9h9m5-25h13l-13 13h13" fill="none"/>
<path fill="#f8cf96" d="M348 87h33v7h-33Z"/><path fill="#b9d9ed" d="M352 79h33v8h-33Z"/>
</g></svg>`
