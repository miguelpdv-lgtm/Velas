"use client";

import { useEffect } from "react";
import { useBag } from "@/context/BagContext";

/** The order left the browser; the bag should not survive it. */
export function ClearBagOnMount() {
  const { clear, ready } = useBag();

  useEffect(() => {
    if (ready) clear();
  }, [ready, clear]);

  return null;
}
