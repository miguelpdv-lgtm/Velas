"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { findProduct, type Collection, type Product } from "@/lib/collections";
import { preorderPrice } from "@/lib/pricing";
import { setScrollLock } from "@/lib/scrollLock";

const STORAGE_KEY = "luminni.bag.v1";
const MAX_PER_ITEM = 6;

export type BagLine = { slug: string; qty: number };

export type ResolvedLine = {
  slug: string;
  qty: number;
  product: Product;
  collection: Collection;
  lineTotal: number;
};

type BagValue = {
  lines: ResolvedLine[];
  count: number;
  subtotal: number;
  /** False until localStorage has been read, so SSR and client agree. */
  ready: boolean;
  isOpen: boolean;
  celebration: { slug: string; token: number } | null;
  add: (slug: string, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
  dismissCelebration: () => void;
  open: () => void;
  close: () => void;
};

const BagContext = createContext<BagValue | null>(null);

export function BagProvider({ children }: { children: ReactNode }) {
  const [raw, setRaw] = useState<BagLine[]>([]);
  const [ready, setReady] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [celebration, setCelebration] = useState<{
    slug: string;
    token: number;
  } | null>(null);

  // Hydrate from storage after mount — never during render.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setRaw(
            parsed
              .filter(
                (l): l is BagLine =>
                  !!l &&
                  typeof (l as BagLine).slug === "string" &&
                  Number.isFinite((l as BagLine).qty),
              )
              .filter((l) => !!findProduct(l.slug)),
          );
        }
      }
    } catch {
      /* storage unavailable — the bag just starts empty */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(raw));
    } catch {
      /* quota or private mode — non fatal */
    }
  }, [raw, ready]);

  // Lock the page behind the drawer.
  useEffect(() => {
    setScrollLock("bag", isOpen);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const add = useCallback((slug: string, qty = 1) => {
    if (!findProduct(slug)) return;
    setRaw((current) => {
      const existing = current.find((l) => l.slug === slug);
      if (!existing) {
        return [...current, { slug, qty: clamp(qty) }];
      }
      return current.map((l) =>
        l.slug === slug ? { ...l, qty: clamp(l.qty + qty) } : l,
      );
    });
    setCelebration({ slug, token: Date.now() });
    setIsOpen(true);
  }, []);

  const setQty = useCallback((slug: string, qty: number) => {
    setRaw((current) =>
      qty <= 0
        ? current.filter((l) => l.slug !== slug)
        : current.map((l) => (l.slug === slug ? { ...l, qty: clamp(qty) } : l)),
    );
  }, []);

  const remove = useCallback((slug: string) => {
    setRaw((current) => current.filter((l) => l.slug !== slug));
  }, []);

  const clear = useCallback(() => setRaw([]), []);
  const dismissCelebration = useCallback(() => setCelebration(null), []);

  const lines = useMemo<ResolvedLine[]>(
    () =>
      raw.flatMap((line) => {
        const found = findProduct(line.slug);
        if (!found) return [];
        return [
          {
            slug: line.slug,
            qty: line.qty,
            product: found.product,
            collection: found.collection,
            lineTotal: preorderPrice(found.product.priceCOP) * line.qty,
          },
        ];
      }),
    [raw],
  );

  const value = useMemo<BagValue>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal: lines.reduce((n, l) => n + l.lineTotal, 0),
      ready,
      isOpen,
      celebration,
      add,
      setQty,
      remove,
      clear,
      dismissCelebration,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
    }),
    [
      lines,
      ready,
      isOpen,
      celebration,
      add,
      setQty,
      remove,
      clear,
      dismissCelebration,
    ],
  );

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag(): BagValue {
  const ctx = useContext(BagContext);
  if (!ctx) throw new Error("useBag must be used inside <BagProvider>");
  return ctx;
}

function clamp(qty: number) {
  return Math.max(1, Math.min(MAX_PER_ITEM, Math.round(qty)));
}
