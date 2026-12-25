import { icon } from './art.js'

export const wordmark = `<span class="sr-only">bloop.</span>
  <svg class="wordmark" viewBox="0 0 700 222" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width="48" stroke-linecap="round">
      <path d="M25 25v83m149-83v132m348-49v89"/>
      <circle cx="71" cy="109" r="46"/>
      <circle cx="274" cy="109" r="46"/>
      <circle cx="421" cy="109" r="46"/>
      <circle cx="568" cy="109" r="46"/>
    </g>
    <circle cx="673" cy="153" r="26" fill="var(--accent)"/>
  </svg>`

export const decorations = `<div class="decor" aria-hidden="true">
  ${icon('device-gamepad-2')}${icon('dice-5')}${icon('bolt')}${icon('star')}
  <i></i><i></i><i></i><i></i><i></i><i></i>
</div>`
