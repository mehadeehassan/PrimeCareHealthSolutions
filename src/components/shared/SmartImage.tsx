"use client";

import Image from "next/image";
import { useState, type ImgHTMLAttributes } from "react";
import { cn } from "cn";

const FALLBACK = "/images/placeholder.svg";

interface SmartImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src?: string | null;
  alt: string;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  fallback?: string;
  priority?: boolean;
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
  priority = false,
  ...rest
}: SmartImageProps) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  const valid = typeof src === "string" && src.trim().length > 0;
  const finalSrc = !valid || (valid && brokenSrc === src) ? fallback : src;

  return (
    <Image
      src={finalSrc}
      alt={alt}
      className={cn(className)}
      fill={fill}
      width={fill ? undefined : (width ?? 800)}
      height={fill ? undefined : (height ?? 600)}
      sizes={sizes}
      priority={priority}
      unoptimized
      onError={() => setBrokenSrc(valid ? src! : fallback)}
      {...rest}
    />
  );
}
