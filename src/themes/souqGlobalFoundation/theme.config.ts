import React from 'react';
import type { ThemeManifest } from '../types';

const SouqGlobalFoundationView = React.lazy(() =>
  import('./SouqGlobalFoundationView').then((m) => ({
    default: m.SouqGlobalFoundationView,
  })),
);

/**
 * Isolated clean-slate foundation theme for `store-souq-default` (souq-default.mieraf-ksa.com) ONLY.
 * Installs Global Colors + Global Fonts without legacy retail/floral sections or mock catalog data.
 */
export const souqGlobalFoundationThemeConfig: ThemeManifest = {
  id: 'theme-souq-global-foundation',
  slug: 'souqGlobalFoundation',
  name: 'Global Color & Fonts Foundation',
  nameAr: 'أساس الألوان والخطوط الشاملة',
  version: '1.0.0',
  description: 'Clean-start global color palette and typography foundation.',
  descriptionAr: 'بداية نظيفة بنظام الألوان والخطوط الشاملة للمتجر.',
  author: 'Souq Platform',
  category: 'general',
  previewImage: '/images/souq-placeholder-hero.svg',
  tags: ['souq-default', 'global-colors', 'global-fonts', 'foundation'],
  defaultColors: {
    primary: '#0f766e',
    secondary: '#115e59',
    accent: '#d97706',
    surface: '#ffffff',
    background: '#ffffff',
    text: '#0f172a',
  },
  homeStyles: [
    {
      id: 'global-foundation',
      name: 'Global Foundation',
      nameAr: 'الأساس الشامل',
      description: 'Clean global colors and typography canvas.',
    },
  ],
  supportedSections: [],
  systemPages: [
    { id: 'home', slug: 'home', title: 'Home', titleAr: 'الرئيسية', isSystem: true },
  ],
  ViewComponent: SouqGlobalFoundationView,
};
