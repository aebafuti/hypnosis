// アイコンをSVGで描き、PNGに書き出す（npm run icons）
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'

const OUT = 'public/assets/images/icons'
const STAR = 'M0 -10Q1.4 -1.4 10 0Q1.4 1.4 0 10Q-1.4 1.4 -10 0Q-1.4 -1.4 0 -10Z'
const EYE = `<path d="M1 32Q32 -5 63 32Q32 69 1 32ZM10 23L6 18M19 17L16 11M45 17L48 11M54 23L58 18"/><circle cx="32" cy="32" r="17.3"/>
      <path transform="translate(32 32)" fill="#f4dfff" stroke="none" d="${STAR}"/>`
const SPEAKER = '<path d="M8 25H18L32 13V51L18 39H8Z"/>'

const COLORS = {
  violet: ['#fae6ff', '#c39bf9'],
  pink: ['#ffd9f3', '#ff6fc9'],
  blue: ['#dbe6ff', '#6f8cff'],
}

// 座標はすべて 64×64。size は書き出す大きさ（表示の2倍）
const icons = {
  hypnosis: { color: 'violet', size: 128, body: '<path stroke-width="4.4" d="M32.69 30.67L32.88 30.60L33.09 30.55L33.31 30.53L33.54 30.53L33.78 30.57L34.02 30.63L34.26 30.72L34.50 30.85L34.73 31.00L34.95 31.19L35.16 31.40L35.36 31.65L35.53 31.92L35.68 32.22L35.81 32.54L35.90 32.89L35.97 33.25L35.99 33.63L35.99 34.03L35.94 34.43L35.85 34.84L35.72 35.25L35.55 35.65L35.34 36.05L35.09 36.44L34.79 36.82L34.45 37.17L34.08 37.50L33.66 37.80L33.21 38.07L32.73 38.31L32.21 38.50L31.67 38.65L31.10 38.76L30.52 38.82L29.92 38.82L29.31 38.77L28.69 38.67L28.08 38.51L27.46 38.29L26.86 38.02L26.27 37.69L25.71 37.30L25.17 36.85L24.66 36.36L24.18 35.81L23.75 35.21L23.37 34.57L23.03 33.88L22.75 33.16L22.53 32.40L22.37 31.62L22.28 30.81L22.26 29.99L22.31 29.15L22.43 28.31L22.62 27.47L22.89 26.63L23.23 25.81L23.65 25.02L24.14 24.24L24.70 23.51L25.33 22.81L26.03 22.16L26.78 21.56L27.60 21.03L28.47 20.55L29.39 20.15L30.35 19.82L31.34 19.57L32.37 19.40L33.42 19.32L34.49 19.32L35.56 19.42L36.64 19.61L37.70 19.89L38.76 20.26L39.79 20.73L40.78 21.28L41.74 21.93L42.65 22.66L43.51 23.47L44.30 24.36L45.03 25.32L45.68 26.35L46.24 27.45L46.72 28.60L47.11 29.79L47.39 31.03L47.58 32.30L47.65 33.59L47.62 34.90L47.48 36.21L47.23 37.52L46.87 38.82L46.40 40.09L45.82 41.33L45.13 42.53L44.33 43.68L43.43 44.77L42.44 45.79L41.36 46.73L40.19 47.59L38.95 48.35L37.63 49.02L36.25 49.57L34.82 50.02L33.34 50.34L31.83 50.55L30.30 50.63L28.75 50.58L27.19 50.40L25.65 50.09L24.12 49.65L22.62 49.09L21.17 48.39L19.76 47.57L18.42 46.63L17.15 45.57L15.96 44.40L14.87 43.13L13.88 41.76L12.99 40.30L12.23 38.77L11.59 37.16L11.08 35.49L10.71 33.78L10.48 32.02L10.39 30.25L10.45 28.45L10.67 26.66L11.03 24.88L11.54 23.12L12.20 21.40L13.01 19.72L13.95 18.11L15.04 16.57L16.25 15.12L17.60 13.76L19.05 12.51L20.62 11.37L22.29 10.37L24.04 9.50L25.88 8.77L27.78 8.19L29.73 7.77L31.72 7.51L33.74 7.41L35.78 7.48L37.81 7.72L39.84 8.13L41.83 8.71L43.78 9.46L45.67 10.37L47.49 11.44L49.23 12.66L50.87 14.03L52.41 15.54L53.82 17.19L55.10 18.95L56.23 20.82L57.21 22.79L58.03 24.85L58.69 26.98L59.16 29.17L59.46 31.41L59.57 33.67L59.50 35.95L59.23 38.23L58.78 40.49L58.14 42.72L57.31 44.90L56.30 47.01L55.11 49.05L53.75 50.99L52.23 52.82L50.55 54.53L48.73 56.11L46.77 57.53"/>' },
  chat: {
    color: 'violet',
    size: 128,
    body: `<path stroke-width="3.8" d="M21 50 9 58 12 44Q4 38 4 28C4 14 16 6 32 6S60 14 60 28S47 51 32 51Q26 51 21 50Z"/>
      <g fill="#e7cbff" stroke="none"><circle cx="20" cy="29" r="3.2"/><circle cx="32" cy="29" r="3.2"/><circle cx="44" cy="29" r="3.2"/></g>`,
  },
  silence: {
    color: 'violet',
    size: 128,
    body: `<path stroke-width="2.8" d="M24 30Q16 28 3 16C15 15 22 1 32 10C42 1 49 15 61 16Q49 28 40 30M5 16Q14 19 24 18M40 18Q49 19 59 16
      M22 62L27 41V21C27 14 36 14 36 21V39L47 37Q55 37 53 45L51 48Q54 52 49 55Q51 58 47 62M36 39L32 41M32 49Q44 44 51 48M33 56Q41 53 49 55"/>`,
  },
  observe: { color: 'violet', size: 128, body: EYE },

  drowsy: { color: 'pink', size: 112, body: '<path d="M27 10A23 23 0 1 0 55 40A20 20 0 0 1 27 10Z"/><path d="M42 9H55L42 24H55"/>' },
  confuse: {
    color: 'pink',
    size: 112,
    body: '<path d="M21 23Q21 10 32 10T43 22Q43 30 32 35V42M10 20Q4 32 10 44M54 20Q60 32 54 44"/><circle cx="32" cy="53" r="2" fill="#ff8ed4"/>',
  },
  focus: {
    color: 'pink',
    size: 112,
    body: '<circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="9"/><path d="M32 4V16M32 48V60M4 32H16M48 32H60"/><circle cx="32" cy="32" r="2" fill="#ff8ed4"/>',
  },
  haze: { color: 'pink', size: 112, body: '<path d="M6 18Q15 8 24 18T42 18T58 18M6 33Q15 23 24 33T42 33T58 33M6 48Q15 38 24 48T42 48T58 48"/>' },
  // 王冠
  conceit: { color: 'pink', size: 112, body: '<path d="M9 48L5 18L20 30L32 10L44 30L59 18L55 48ZM10 56H54"/>' },
  // 目が回る渦
  daze: {
    color: 'pink',
    size: 112,
    body: '<path d="M32 32Q35 27 39 31T37 41T24 40T21 25T37 17T50 31T43 50T21 53T8 32T21 9"/><path d="M52 6V14M48 10H56M56 50V58M52 54H60"/>',
  },
  // きらめく星。目の形は観察の強化と紛らわしいので使わない
  engross: {
    color: 'pink',
    size: 112,
    body: `<path d="M26 12Q29 35 50 38Q29 41 26 64Q23 41 2 38Q23 35 26 12Z"/><g fill="#ffb5e4" stroke="none"><path transform="translate(50 13) scale(1.2)" d="${STAR}"/><path transform="translate(54 56) scale(.8)" d="${STAR}"/></g>`,
  },
  boost: { color: 'pink', size: 112, body: EYE },

  guard: {
    color: 'blue',
    size: 112,
    body: '<path d="M32 5L54 13V31Q54 49 32 59Q10 49 10 31V13ZM32 19V35"/><circle cx="32" cy="45" r="2" fill="#8ea5ff"/>',
  },
  awake: {
    color: 'blue',
    size: 112,
    body: '<circle cx="32" cy="32" r="12"/><path d="M32 5V12M32 52V59M5 32H12M52 32H59M13 13L18 18M46 46L51 51M13 51L18 46M46 18L51 13"/>',
  },
  paranoia: {
    color: 'blue',
    size: 112,
    body: `<path d="M5 20L28 29Q27 45 16 44Q6 42 5 20ZM59 20L36 29Q37 45 48 44Q58 42 59 20Z"/>
      <g fill="#8ea5ff" stroke="none"><circle cx="18" cy="35" r="4"/><circle cx="46" cy="35" r="4"/></g>`,
  },

  // 怒りの青筋
  rebel: {
    color: 'blue',
    size: 112,
    body: '<path d="M25 6Q26 24 7 25M39 6Q38 24 57 25M25 58Q26 40 7 39M39 58Q38 40 57 39"/>',
  },

  // ふくれ面
  sulky: {
    color: 'blue',
    size: 112,
    body: '<circle cx="32" cy="32" r="27"/><path d="M15 22L26 27M49 22L38 27M25 46Q32 38 39 46"/><path d="M12 37Q17 33 20 38M52 37Q47 33 44 38"/>',
  },

  sound_on: { color: 'violet', size: 144, body: SPEAKER + '<path d="M41 24Q47 32 41 40M48 16Q60 32 48 48"/>' },
  sound_off: { color: 'violet', size: 144, body: SPEAKER + '<path d="M42 24L57 40M57 24L42 40"/>' },
  help: {
    color: 'violet',
    size: 144,
    body: '<path stroke-width="5" d="M19 21Q19 7 32 7T45 20Q45 28 38 32T32 43"/><circle cx="32" cy="55" r="3.6" fill="url(#line)" stroke="none"/>',
  },

  heart: {
    color: 'pink',
    size: 192,
    body: `<path fill="url(#line)" stroke="none" d="M32 58C10 41 4 31 4 20C4 11 11 5 18 5C25 5 30 9 32 14C34 9 39 5 46 5C53 5 60 11 60 20C60 31 54 41 32 58Z"/>
      <path stroke="#fff" stroke-opacity=".7" d="M12 22Q12 14 19 13"/>`,
  },
}

mkdirSync(OUT, { recursive: true })
for (const [name, { color, size, body }] of Object.entries(icons)) {
  const [top, bottom] = COLORS[color]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-2 -2 68 68">
    <defs><linearGradient id="line" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="64">
      <stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
    <g fill="none" stroke="url(#line)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`
  await sharp(Buffer.from(svg)).png().toFile(`${OUT}/icon_${name}.png`)
}
console.log(`${Object.keys(icons).length}個のアイコンを書き出しました`)
