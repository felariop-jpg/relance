import { useEffect, useRef } from 'react';

/**
 * A number that counts up to its value when it first shows, and glides from the
 * old value to the new one when it changes. React renders the real value; the
 * animation only rewrites that same text node frame by frame, so tests, screen
 * readers and reduced motion all get the plain number.
 */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(0);

  useEffect(() => {
    const node = ref.current?.firstChild;
    const target = value;
    const start = from.current;
    from.current = target;
    const motion = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    if (!node || !motion || start === target || !Number.isFinite(target)) return;
    let raf = 0;
    const began = performance.now();
    const length = Math.min(900, 300 + Math.abs(target - start) * 40);
    const step = (now: number) => {
      const p = Math.min(1, (now - began) / length);
      const eased = 1 - Math.pow(1 - p, 3);
      node.nodeValue = String(Math.round(start + (target - start) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      node.nodeValue = String(target);
    };
  }, [value]);

  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  );
}
