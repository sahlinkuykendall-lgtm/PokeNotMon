// The wordmark is built from a small set of cut-corner glyphs, so it stays
// sharp from a phone to a TV and doesn't need a network font.
const letters = {
  P: 'M0 0H8L10 2V8L8 10H4V15H0ZM4 3V7H6.5V3Z',
  O: 'M2 0H8L10 2V13L8 15H2L0 13V2ZM4 3V12H6V3Z',
  K: 'M0 0H4V6H5L7 0H11L8 7L11 15H7L5 9H4V15H0Z',
  E: 'M0 0H9V3H4V6H8V9H4V12H9V15H0Z',
  N: 'M0 0H4L7 7V0H10.5V15H7L3.5 8V15H0Z',
  T: 'M0 0H10V3.5H7V15H3V3.5H0Z',
  M: 'M0 0H4L6.5 6L9 0H13V15H9.5V7L7.5 12H5.5L3.5 7V15H0Z',
};

export function wordmark() {
  let x = 5;
  const paths = [...'POKENOTMON'].map((letter, i) => {
    const tall = [0, 4, 7].includes(i);
    const path = `<path d="${letters[letter]}" transform="translate(${x} ${tall ? 6 : 8.4}) scale(1 ${tall ? 1.28 : 1})" fill="url(#${i >= 4 && i < 7 ? 'ice' : 'sun'})"/>`;
    x += ({ E: 9, K: 11, M: 13, N: 10.5 }[letter] || 10) + 1.25;
    return path;
  }).join('');
  return `<svg class="wordmark" viewBox="0 0 127 33" role="img" aria-label="PokeNotMon">
    <defs>
      <linearGradient id="sun" x2="0" y2="1"><stop stop-color="#fffbd6"/><stop offset=".46" stop-color="#ffe776"/><stop offset=".47" stop-color="#ffcf43"/><stop offset="1" stop-color="#ff9d34"/></linearGradient>
      <linearGradient id="ice" x2="0" y2="1"><stop stop-color="#eefffb"/><stop offset=".46" stop-color="#8cfff4"/><stop offset=".47" stop-color="#41e9e1"/><stop offset="1" stop-color="#39b4ff"/></linearGradient>

    </defs>
    <g fill-rule="evenodd" stroke-linejoin="round" paint-order="stroke fill" transform="translate(3 0) skewX(-6)">
      <g transform="translate(0 2.5)" stroke="#0f163d" stroke-width="5">${paths}</g>
      <g transform="translate(0 0)" stroke="#0f163d" stroke-width="5">${paths}</g>
      <g transform="translate(0 1.6)" stroke="#66325d" stroke-width="1.65">${paths}</g>
      <g transform="translate(0 0)" stroke="#241d48" stroke-width="1.45">${paths}</g>
      <g transform="translate(0 0)" stroke="#fffee0" stroke-width=".38">${paths}</g>
    </g>
    <path fill="#fffce1" d="M18 2l1.3 4L23 7l-3.7 1L18 12l-1-4-4-1 4-1zM111 21l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>
  </svg>`;
}

const glyphs = {
  play: 'M7 4l12 8-12 8z',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  settings: 'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z',
  party: 'M12 4l7 8-7 8-7-8zM5 6l-4 6 4 6m14-12 4 6-4 6',
  bag: 'M4 20V9l3-4h10l3 4v11zM9 5V2h6v3M4 12h16m-11 4h6',
  fight: 'M3 21l6-6m-5-3 8 8M7 15L18 3h3v3L10 17M4 4l4 4m8 8 5 5',
  run: 'M3 7h9M5 12h16l-6-6m6 6-6 6M3 17h6',
  card: 'M2 5h20v14H2zM6 10h3m-4 5h5m4-5h5m-5 4h3',
  save: 'M3 3h14l4 4v14H3zM8 3v6h8V3M7 21v-7h10v7',
  close: 'M5 5l14 14M5 19 19 5',
  star: 'M12 1l3 8 7 3-7 3-3 8-3-8-7-3 7-3z',
};
export const icon = (id) => `<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24" fill="${id === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[id]}"/></svg>`;
