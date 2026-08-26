"use client";

import {
  createElement,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";

const MOBILE_QUERY = "(max-width: 760px)";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function matches(query: string) {
  return typeof window !== "undefined" && window.matchMedia(query).matches;
}

/**
 * Scroll reveal. Fades and lifts an element once, the first time it enters the
 * viewport. `mask` switches to a typography reveal, where the text slides up
 * from behind a clipped edge.
 *
 * Delays are honoured on desktop only — on mobile the CSS zeroes them out so
 * content never waits to become readable.
 */
export function Reveal({
  as = "div",
  delay = 0,
  mask = false,
  className,
  children,
  amount = 0.15,
  style,
}: {
  as?: ElementType;
  delay?: number;
  mask?: boolean;
  className?: string;
  children: ReactNode;
  amount?: number;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (matches(REDUCED_QUERY)) {
      setShown(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: amount, rootMargin: "0px 0px -8% 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [amount]);

  return createElement(
    as,
    {
      ref,
      className: [mask ? "reveal-mask" : "reveal", className]
        .filter(Boolean)
        .join(" "),
      "data-shown": shown,
      style: delay
        ? ({ ...style, "--reveal-delay": `${delay}ms` } as CSSProperties)
        : style,
    },
    mask ? <span>{children}</span> : children,
  );
}

/**
 * Very small vertical parallax. Disabled below 760px and under reduced-motion:
 * phones get a static composition and a shorter main thread.
 */
export function Parallax({
  speed = 0.12,
  className,
  children,
}: {
  speed?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (matches(MOBILE_QUERY) || matches(REDUCED_QUERY)) return;

    let frame = 0;
    let active = true;

    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
    });
    observer.observe(node);

    const update = () => {
      frame = 0;
      if (!active) return;
      const rect = node.getBoundingClientRect();
      const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * speed;
      node.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [speed]);

  return (
    <div ref={ref} className={className} style={{ willChange: "transform" }}>
      {children}
    </div>
  );
}

/** True once the page has scrolled past `offset`. Drives the nav treatment. */
export function useScrolledPast(offset: number) {
  const [past, setPast] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setPast(window.scrollY > offset);
    };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [offset]);

  return past;
}
