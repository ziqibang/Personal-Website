// The picture the hackcmu room starts with, and what the simulated painters add to it.
// The board is 200 by 200 cells. The sky is left empty, so there is room to paint.
const FONT = {
  H: ['# #', '# #', '###', '# #', '# #'],
  A: [' # ', '# #', '###', '# #', '# #'],
  C: ['###', '#  ', '#  ', '#  ', '###'],
  K: ['# #', '# #', '## ', '# #', '# #'],
  M: ['# #', '###', '###', '# #', '# #'],
  U: ['# #', '# #', '# #', '# #', '###'],
}

const COLORS = {
  k: '#2b2d42', w: '#fffdf5', r: '#e63946', o: '#f4a261', y: '#ffd166', g: '#2a9d8f',
  b: '#3a86ff', p: '#ff8fab', v: '#8e6bbf', n: '#8a5a3b', s: '#bde0fe',
}

// Sprites are drawn with two cells to each letter
const CAT = [
  '  k    k       ',
  '  kk  kk       ',
  '  kkkkkk       ',
  '  kykkyk       ',
  '  kkppkk       ',
  '   kkkk        ',
  '   kkkkkk      ',
  '   kkkkkkk     ',
  '   kkkkkkkk    ',
  '   kkwkkkkk  kk',
  '   kkwkkkkk   k',
  '   kk kkkkkkkkk',
]
const FLOWER = [
  '   ppp   ',
  ' ppppppp ',
  ' ppyyypp ',
  'pppyyyppp',
  ' ppyyypp ',
  ' ppppppp ',
  '   ppp   ',
  '    g    ',
  ' gg g    ',
  '  ggg gg ',
  '    ggg  ',
  '    g    ',
]
const WHALE = [
  '     s s       ',
  '      s        ',
  '      b        ',
  '   bbbbbb    bb',
  '  bbbbbbbb  bb ',
  ' bbkbbbbbbbbb  ',
  ' bbbbbbbbbbbb  ',
  ' sssbbbbbbbb   ',
  '  ssssssbbb    ',
]
const ROCKET = [
  '   r   ',
  '  rrr  ',
  '  vvv  ',
  ' vvsvv ',
  ' vsssv ',
  ' vvsvv ',
  ' vvvvv ',
  'rvvvvvr',
  'rr o rr',
  '  oyo  ',
  '   y   ',
]
const HEART = [
  ' rr rr ',
  'rwrrrrr',
  'rrrrrrr',
  ' rrrrr ',
  '  rrr  ',
  '   r   ',
]

// The cells of a sprite, back and forth across its rows the way someone would fill it in
function cells(sprite, left, top) {
  const list = []
  sprite.forEach((row, j) => {
    let letters = [...row].map((letter, i) => [letter, i])
    if (j % 2) letters = letters.reverse()
    for (const [letter, i] of letters) {
      if (letter === ' ') continue
      for (const [dx, dy] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        list.push([`${left + i * 2 + dx},${top + j * 2 + dy}`, COLORS[letter]])
      }
    }
  })
  return list
}

// Made-up people. Each works through their list one cell at a time.
export const PAINTERS = [
  { name: 'Juniper', cells: [...cells(FLOWER, 22, 62), ...cells(HEART, 62, 92)] },
  { name: 'Marlow', cells: [...cells(WHALE, 150, 48), ...cells(ROCKET, 92, 12)] },
]
const STARTED = 110 // how much of their first picture is already there

export function drawing() {
  const pixels = {}
  const put = (x, y, color) => { if (x >= 0 && y >= 0 && x < 200 && y < 200) pixels[`${x},${y}`] = color }
  const rect = (x, y, width, height, color) => {
    for (let i = 0; i < width; i++) for (let j = 0; j < height; j++) put(x + i, y + j, color)
  }
  const disc = (cx, cy, radius, color) => {
    for (let x = -radius; x <= radius; x++) {
      for (let y = -radius; y <= radius; y++) if (x * x + y * y <= radius * radius + 1) put(cx + x, cy + y, color)
    }
  }

  // Sun
  disc(27, 25, 11, COLORS.y)
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4
    for (let r = 15; r < 20; r++) rect(Math.round(26.5 + r * Math.cos(angle)), Math.round(24.5 + r * Math.sin(angle)), 2, 2, COLORS.o)
  }
  // Clouds
  for (const [x, y] of [[158, 22], [64, 44]]) {
    disc(x, y, 5, COLORS.s)
    disc(x + 8, y - 3, 7, COLORS.s)
    disc(x + 17, y, 5, COLORS.s)
    rect(x, y, 18, 6, COLORS.s)
  }

  // Fence: two rails, then eleven painted pickets
  rect(0, 138, 200, 5, COLORS.n)
  rect(0, 168, 200, 5, COLORS.n)
  const paint = ['s', 'r', 'o', 'y', 'g', 'b', 'v', 'p', 'r', 'g', 'y'].map((letter) => COLORS[letter])
  paint.forEach((color, n) => {
    const left = 8 + n * 17
    for (let y = 0; y < 60; y++) {
      const inset = Math.max(0, 6 - y)
      rect(left + inset, 124 + y, 14 - inset * 2, 1, color)
    }
    const letter = 'HACKCMU'[n - 2]
    if (letter) {
      FONT[letter].forEach((row, j) => [...row].forEach((dot, i) => {
        if (dot === '#') rect(left + 3 + i * 3, 146 + j * 3, 3, 3, color === COLORS.y ? COLORS.k : COLORS.w)
      }))
    } else if (n === 0) {
      for (let y = 136; y < 180; y += 8) rect(left, y, 14, 4, COLORS.b) // stripes
    } else if (n === 1) {
      for (const [x, y] of [[4, 138], [10, 147], [4, 156], [10, 165], [4, 174]]) disc(left + x - 1, y, 1, COLORS.w) // dots
    } else if (n === 9) {
      for (let y = 0; y < 44; y++) rect(left + Math.abs((y % 12) - 6) + 2, 134 + y, 3, 1, COLORS.y) // zigzag
    } else {
      for (let y = 0; y < 48; y += 4) rect(left + (y % 8 ? 7 : 0), 132 + y, 7, 4, COLORS.k) // checks
    }
  })

  // Grass
  for (let x = 0; x < 200; x++) {
    const top = 184 - [0, 3, 6, 2, 1, 4, 2][(x * 3 + Math.floor(x / 5)) % 7]
    rect(x, top, 1, 200 - top, x % 3 ? '#52b788' : '#40916c')
  }
  for (const [x, color] of [[14, 'r'], [47, 'y'], [83, 'p'], [119, 'w'], [152, 'y'], [186, 'p']]) {
    rect(x - 2, 190, 6, 2, COLORS[color])
    rect(x, 188, 2, 6, COLORS[color])
    rect(x, 190, 2, 2, COLORS.o)
  }

  for (const [cell, color] of cells(CAT, 122, 100)) pixels[cell] = color
  for (const painter of PAINTERS) for (const [cell, color] of painter.cells.slice(0, STARTED)) pixels[cell] = color
  return pixels
}
