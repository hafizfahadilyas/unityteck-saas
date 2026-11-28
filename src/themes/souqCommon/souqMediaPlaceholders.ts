/**
 * Default media for theme-souq-common-* until merchant uploads (ثيمات المتجر · docs/37).
 * No external CDN / stock URLs on provision path.
 */
export const SOUQ_PLACEHOLDER_HERO = '/images/souq-placeholder-hero.svg?v=3';
export const SOUQ_PLACEHOLDER_HERO_ALT = '/images/souq-placeholder-media.svg?v=3';
export const SOUQ_PLACEHOLDER_MEDIA = '/images/souq-placeholder-media.svg?v=3';
export const SOUQ_PLACEHOLDER_PRODUCT = '/images/souq-placeholder-product.svg?v=3';
export const SOUQ_PLACEHOLDER_CATEGORY = '/images/souq-placeholder-category.svg?v=3';
export const SOUQ_PLACEHOLDER_VIDEO = '/images/souq-placeholder-video.svg?v=3';
export const SOUQ_PLACEHOLDER_BANNER = '/images/souq-placeholder-banner.svg?v=3';
export const SOUQ_PLACEHOLDER_BLOG = '/images/souq-placeholder-blog.svg?v=3';
export const SOUQ_PLACEHOLDER_BRAND = '/images/souq-placeholder-brand.svg?v=3';

export function isSouqPlaceholderUrl(url?: string | null): boolean {
  if (!url) return true;
  return /\/images\/souq-placeholder-/i.test(url);
}
