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
import { unitPrice } from "@/lib/pricing";
import { setScrollLock } from "@/lib/scrollLock";
import { trackEvent } from "@/lib/analytics";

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
  /**
   * El catálogo que el layout leyó de Supabase en esta visita. Viaja por
   * aquí porque el carrito y la confirmación de pago corren en el
   * navegador y no pueden consultar la base por su cuenta.
   */
  catalog: Collection[];
  lines: ResolvedLine[];
  count: number;
  subtotal: number;
  /** False until localStorage has been read, so SSR and client agree. */
  ready: boolean;
  isOpen: boolean;
  /**
   * La última vela añadida, para la animación de BagDrawer. `origin` es la
   * foto desde donde sale volando hacia la bolsa; sin ella, la bolsa se
   * abre directo.
   */
  celebration: Celebration | null;
  add: (slug: string, qty?: number, origin?: HTMLElement | null) => void;
  /** Deja la vela en la bolsa (sin animación ni carrito) para ir directo al checkout. */
  buyNow: (slug: string, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
  dismissCelebration: () => void;
  open: () => void;
  close: () => void;
};

export type Celebration = {
  slug: string;
  token: number;
  origin: HTMLElement | null;
};

const BagContext = createContext<BagValue | null>(null);

export function BagProvider({
  catalog,
  children,
}: {
  catalog: Collection[];
  children: ReactNode;
}) {
  const [raw, setRaw] = useState<BagLine[]>([]);
  const [ready, setReady] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [celebration, setCelebration] = useState<Celebration | null>(null);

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
              .filter((l) => !!findProduct(catalog, l.slug)),
          );
        }
      }
    } catch {
      /* storage unavailable — the bag just starts empty */
    }
    setReady(true);
  }, [catalog]);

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

  const add = useCallback((slug: string, qty = 1, origin: HTMLElement | null = null) => {
    const found = findProduct(catalog, slug);
    if (!found) return;
    trackEvent("Añadir a la bolsa", { vela: found.product.name, cantidad: qty });
    setRaw((current) => {
      const existing = current.find((l) => l.slug === slug);
      if (!existing) {
        return [...current, { slug, qty: clamp(qty) }];
      }
      return current.map((l) =>
        l.slug === slug ? { ...l, qty: clamp(l.qty + qty) } : l,
      );
    });
    setCelebration({ slug, token: Date.now(), origin });
    // Con foto de origen, la abre BagDrawer cuando la foto llega a la bolsa.
    if (!origin) setIsOpen(true);
  }, [catalog]);

  const buyNow = useCallback((slug: string, qty = 1) => {
    const found = findProduct(catalog, slug);
    if (!found) return;
    trackEvent("Comprar ahora", { vela: found.product.name, cantidad: qty });
    setRaw((current) => {
      const existing = current.find((l) => l.slug === slug);
      if (!existing) return [...current, { slug, qty: clamp(qty) }];
      // Ya estaba: no se duplica, se queda con la cantidad mayor.
      return current.map((l) => (l.slug === slug ? { ...l, qty: clamp(Math.max(l.qty, qty)) } : l));
    });
    setIsOpen(false);
  }, [catalog]);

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
        const found = findProduct(catalog, line.slug);
        if (!found) return [];
        return [
          {
            slug: line.slug,
            qty: line.qty,
            product: found.product,
            collection: found.collection,
            lineTotal: unitPrice(found.product) * line.qty,
          },
        ];
      }),
    [raw, catalog],
  );

  const value = useMemo<BagValue>(
    () => ({
      catalog,
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal: lines.reduce((n, l) => n + l.lineTotal, 0),
      ready,
      isOpen,
      celebration,
      add,
      buyNow,
      setQty,
      remove,
      clear,
      dismissCelebration,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
    }),
    [
      catalog,
      lines,
      ready,
      isOpen,
      celebration,
      add,
      buyNow,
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
