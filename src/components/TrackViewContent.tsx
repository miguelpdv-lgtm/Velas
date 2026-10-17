"use client";

import { useEffect } from "react";
import { trackViewContent } from "@/lib/tiktok";

/** Cuenta la vista de una vela en el TikTok Pixel. No pinta nada. */
export function TrackViewContent({ slug, name, price }: { slug: string; name: string; price: number }) {
  useEffect(() => {
    trackViewContent({ slug, name, unit: price });
  }, [slug, name, price]);
  return null;
}
