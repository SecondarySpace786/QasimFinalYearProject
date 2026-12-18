export const COLOR_PRESETS = [
  { name: 'Navy & Emerald', primary: '#0B1F3A', secondary: '#0E7C66' },
  { name: 'Maroon & Gold', primary: '#5C1A2B', secondary: '#9A7430' },
  { name: 'Royal & Teal', primary: '#1E3A8A', secondary: '#0F766E' },
  { name: 'Forest & Gold', primary: '#1F4D3A', secondary: '#8A6A22' },
  { name: 'Slate & Crimson', primary: '#1E293B', secondary: '#B91C1C' },
  { name: 'Indigo & Amber', primary: '#312E81', secondary: '#B45309' },
]

function luminance(hex) {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two hex colours. */
export function contrastRatio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100
}

export const isHex = (v = '') => /^#[0-9a-f]{6}$/i.test(v)
