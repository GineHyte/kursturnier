/** Court paint. All colours stand out on the floor (#0E5F48) and carry dark ink (#0B1F18). */
export const PALETTE = {
  gelb: { name: 'Gelb', hex: '#FFD23F' },
  orange: { name: 'Orange', hex: '#FFA24C' },
  koralle: { name: 'Koralle', hex: '#FF9686' },
  pink: { name: 'Pink', hex: '#FF9BD0' },
  flieder: { name: 'Flieder', hex: '#CDB0FF' },
  blau: { name: 'Blau', hex: '#96C8FF' },
  tuerkis: { name: 'Türkis', hex: '#5FE3E8' },
  mint: { name: 'Mint', hex: '#8FF2B8' },
  limette: { name: 'Limette', hex: '#BFEA4C' },
  sand: { name: 'Sand', hex: '#EFD09A' },
} as const

export type ColorKey = keyof typeof PALETTE
export const COLOR_KEYS = Object.keys(PALETTE) as [ColorKey, ...ColorKey[]]

export function colorHex(key: string): string {
  return (PALETTE as Record<string, { hex: string }>)[key]?.hex ?? '#F4F7F2'
}
