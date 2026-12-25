// The wordmark is layered from the shadow up so adjacent letters share an outline.
function letters(label, y, size, width, fill, rotations) {
  const step = width / label.length
  const row = [...label]
    .map((c, i) => {
      const x = step * i + step / 2
      return `<text x="${x}" y="${y}" text-anchor="middle" textLength="${step * (c === '!' ? 0.7 : size < 100 ? 0.95 : 1.04)}" lengthAdjust="spacingAndGlyphs" font-size="${size}" transform="rotate(${rotations[i] || 0} ${x} ${y - size * 0.36})">${c}</text>`
    })
    .join('')
  return `<g font-family="Logo"><g stroke-width="14" fill="#191426" stroke="#191426"><g transform="translate(2 9)">${row}</g>${row}</g><g stroke-width="0" fill="${fill}">${row}</g></g>`
}
export const hero = `<svg class="hero" viewBox="0 0 690 290" role="img" aria-label="Don't Tell Mom!" stroke-linejoin="round" stroke-linecap="round">
<g transform="translate(25 66) rotate(-8)" >
${letters('DON', 79, 92, 163, '#fffdf0', [-6, 0, 3])}
<path d="M164 14l16-3-7 23h-9z" fill="#fffdf0" stroke="#191426" stroke-width="10" paint-order="stroke"/>
<g transform="translate(178 0)">${letters('T', 79, 92, 51, '#fffdf0', [3])}</g>
<g transform="translate(245 -6)">${letters('TELL', 79, 92, 181, '#fffdf0', [-3, 0, 1, 6])}</g>
<g transform="translate(6 -3)">${letters('MOM', 207, 171, 368, '#ffda3c', [-4, 3, 5])}</g>
<g transform="translate(375 -5) rotate(10 22 150)">${letters('!', 207, 163, 66, '#ff82ac', [])}</g>
</g>
<g transform="translate(22 0)" stroke="#191426" stroke-width="7">
<!-- tail -->
<path fill="#9451ef" d="M555 203Q628 263 639 186L621 186 648 145 666 194 652 190Q642 285 552 221Z"/>
<g transform="rotate(10 526 142)">
<!-- little devil -->
<path fill="#7537c6" d="M472 176Q451 204 469 234Q508 265 569 229L578 178Z"/>
<path fill="#9c5aff" d="M452 98Q426 81 446 24Q466 62 502 57Q529 46 556 54Q586 55 608 16Q627 63 600 90C663 193 551 233 478 200C426 177 424 135 452 98Z"/>
<path fill="#7538da" stroke="none" d="M597 88Q617 63 607 26Q598 59 576 67ZM442 150Q499 234 593 163Q611 148 611 117C650 220 466 232 442 150"/>
<path d="M460 87Q454 83 451 70M477 81Q494 65 531 64M590 58L601 42" stroke="#cb9aff" stroke-width="8" fill="none"/>
<path d="M467 107Q480 114 489 110M532 104Q548 102 556 91" fill="none"/>
<ellipse cx="482" cy="133" rx="8" ry="17" fill="#191426" stroke="none"/>
<path d="M534 133Q545 116 561 123" fill="none" stroke-width="10"/>
<g fill="#ff84bc" stroke="none"><ellipse cx="460" cy="154" rx="13" ry="7"/><ellipse cx="577" cy="145" rx="14" ry="7"/></g>
<path d="M485 160Q519 168 557 148Q542 196 510 183Q495 177 485 160" fill="#191426" stroke-width="5"/>
<path d="M536 158l5 13 10-19Z" fill="#fff" stroke="none"/>
<!-- glove -->
<path d="M518 251Q486 239 492 221C468 215 475 194 488 192Q482 179 502 175L494 147C489 125 514 123 519 141L531 174Q554 164 559 184Q576 185 573 203Q577 227 550 246Z" fill="#fffdf2"/>
<path d="M489 192l18-3M502 175l6-1M531 174l5 12M559 184l-5 9" fill="none" stroke-width="5"/>
<path d="M506 224Q536 244 567 211Q555 242 528 243" fill="#dad5ee" stroke="none"/>
<rect fill="#fffdf2" x="498" y="236" width="62" height="23" rx="11" transform="rotate(10 529 247)"/>
</g></g>
<path d="M654 68l13-18m-5 37 21-7M30 177L9 172m20 25-18 7" stroke="#191426" stroke-width="7"/>
</svg>`
