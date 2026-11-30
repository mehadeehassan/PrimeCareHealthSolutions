import type { ImageAsset } from '@/lib/types';

export const BRAND_LOGOS = {
  primary: {
    src: 'https://res.cloudinary.com/dlfdkalpp/image/upload/v1795981706/primecare/brand/primecare-primary-logo.png',
    width: 4500,
    height: 1431,
  },
  compact: {
    src: 'https://res.cloudinary.com/dlfdkalpp/image/upload/v1795981708/primecare/brand/primecare-compact-logo.png',
    width: 3029,
    height: 2814,
  },
} as const;

const LEGACY_BRAND_PATHS = ['/PNG/1-01.png', '/primecare/site/logo.png'];

export function siteBrandLogoSource(logo: ImageAsset | null | undefined): string {
  const source = logo?.url?.trim();
  if (!source || LEGACY_BRAND_PATHS.some((path) => source.endsWith(path))) {
    return BRAND_LOGOS.primary.src;
  }
  return source;
}
