'use client';

import { cn } from 'cn';
import Image from 'next/image';
import { useState, type ImgHTMLAttributes } from 'react';

const FALLBACK = '/images/placeholder.svg';

interface SmartImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  alt: string;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  fallback?: string;
}

export function SmartImage({
  src,
  alt,
  className,
  fill = false,
  width,
  height,
  sizes,
  fallback = FALLBACK,
  ...rest
}: SmartImageProps) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  const valid = typeof src === 'string' && src.trim().length > 0;
  const finalSrc = !valid || (valid && brokenSrc === src) ? fallback : src;

  return (
    <Image
      src={finalSrc}
      alt={alt}
      className={cn(className)}
      fill={fill}
      width={fill ? undefined : (width ?? 800)}
      height={fill ? undefined : (height ?? 600)}
      sizes={
        sizes ??
        (fill ? '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw' : `${width ?? 800}px`)
      }
      onError={() => setBrokenSrc(valid ? src! : fallback)}
      {...rest}
    />
  );
}
