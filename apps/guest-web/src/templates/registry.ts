/**
 * Template Registry
 *
 * All available guide templates. Templates control layout + colors, not data.
 */

import type { GuideTemplateDefinition } from '@/types/template'

export const MODERN_ESSENTIAL: GuideTemplateDefinition = {
  id: 'modern-essential',
  name: 'Modern Essential',
  description: 'Hero photo, quick-info grid, clean sections. Perfect for most properties.',
  sections: [
    { type: 'hero', enabled: true },
    { type: 'quick-info', enabled: true },
    { type: 'host-contact', enabled: true },
    { type: 'check-in-steps', enabled: true },
    { type: 'parking', enabled: true },
    { type: 'house-rules', enabled: true },
    { type: 'checkout-info', enabled: true },
    { type: 'upsells', enabled: true },
  ],
  colorScheme: {
    primary: '220 65% 46%',
    accent: '28 80% 56%',
    wifiFrom: '220 65% 50%',
    wifiTo: '240 60% 55%',
    heroBg: '220 20% 20%',
    quickInfoBg: '220 30% 97%',
    sectionBg: '0 0% 100%',
  },
}

export const WARM_COZY: GuideTemplateDefinition = {
  id: 'warm-cozy',
  name: 'Warm & Cozy',
  description: 'Amber tones, rose accents, cream backgrounds. Inviting and homey.',
  sections: [
    { type: 'hero', enabled: true },
    { type: 'quick-info', enabled: true },
    { type: 'host-contact', enabled: true },
    { type: 'check-in-steps', enabled: true },
    { type: 'parking', enabled: true },
    { type: 'house-rules', enabled: true },
    { type: 'checkout-info', enabled: true },
    { type: 'upsells', enabled: true },
  ],
  colorScheme: {
    primary: '32 80% 50%',
    accent: '350 70% 55%',
    wifiFrom: '32 75% 55%',
    wifiTo: '350 65% 58%',
    heroBg: '32 30% 22%',
    quickInfoBg: '35 40% 96%',
    sectionBg: '40 30% 99%',
  },
}

export const MINIMALIST: GuideTemplateDefinition = {
  id: 'minimalist',
  name: 'Minimalist',
  description: 'Slate and emerald, subtle gradients, pure white sections. Clean and modern.',
  sections: [
    { type: 'hero', enabled: true },
    { type: 'quick-info', enabled: true },
    { type: 'host-contact', enabled: true },
    { type: 'check-in-steps', enabled: true },
    { type: 'parking', enabled: true },
    { type: 'house-rules', enabled: true },
    { type: 'checkout-info', enabled: true },
    { type: 'upsells', enabled: true },
  ],
  colorScheme: {
    primary: '215 20% 30%',
    accent: '160 60% 45%',
    wifiFrom: '215 18% 35%',
    wifiTo: '160 55% 48%',
    heroBg: '215 15% 18%',
    quickInfoBg: '210 10% 97%',
    sectionBg: '0 0% 100%',
  },
}

export const CLASSIC_CLEAN: GuideTemplateDefinition = {
  id: 'classic-clean',
  name: 'Classic',
  description: 'Neutral tones, clear hierarchy, large text. Works for any property, any guest.',
  sections: [
    { type: 'hero', enabled: true },
    { type: 'quick-info', enabled: true },
    { type: 'host-contact', enabled: true },
    { type: 'check-in-steps', enabled: true },
    { type: 'parking', enabled: true },
    { type: 'house-rules', enabled: true },
    { type: 'checkout-info', enabled: true },
    { type: 'upsells', enabled: true },
  ],
  colorScheme: {
    primary: '210 12% 32%',
    accent: '168 50% 42%',
    wifiFrom: '210 12% 36%',
    wifiTo: '168 45% 45%',
    heroBg: '210 10% 16%',
    quickInfoBg: '210 8% 96%',
    sectionBg: '210 6% 99%',
  },
}

export const GLASS_GRID: GuideTemplateDefinition = {
  id: 'glass-grid',
  name: 'Glass Grid',
  description: 'Frosted glass tiles over your property photo. Tap to explore each section.',
  layout: 'glass-grid',
  sections: [
    { type: 'check-in-steps', enabled: true },
    { type: 'checkout-info', enabled: true },
    { type: 'quick-info', enabled: true },
    { type: 'house-rules', enabled: true },
    { type: 'recommendations', enabled: true },
    { type: 'host-contact', enabled: true },
    { type: 'guestbook', enabled: true },
  ],
  colorScheme: {
    primary: '197 71% 28%',
    accent: '24 80% 55%',
    wifiFrom: '197 71% 32%',
    wifiTo: '210 60% 40%',
    heroBg: '0 0% 10%',
    quickInfoBg: '0 0% 97%',
    sectionBg: '0 0% 100%',
  },
}

export const TEMPLATE_REGISTRY: GuideTemplateDefinition[] = [
  MODERN_ESSENTIAL,
  WARM_COZY,
  MINIMALIST,
  CLASSIC_CLEAN,
  GLASS_GRID,
]

export function getTemplate(id: string): GuideTemplateDefinition {
  return TEMPLATE_REGISTRY.find(t => t.id === id) || MODERN_ESSENTIAL
}
