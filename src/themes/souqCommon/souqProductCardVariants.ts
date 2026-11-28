/** Three product card presets cycled in Souq home sliders (PDF ref). */
export const SOUQ_PRODUCT_CARD_CYCLE = ['royal-luxury', 'minimal', 'classic'] as const;
export type SouqProductCardVariant = (typeof SOUQ_PRODUCT_CARD_CYCLE)[number];

export function souqCardVariantForIndex(idx: number): SouqProductCardVariant {
  return SOUQ_PRODUCT_CARD_CYCLE[idx % SOUQ_PRODUCT_CARD_CYCLE.length];
}