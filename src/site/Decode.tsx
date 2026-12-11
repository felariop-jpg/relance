import { useEffect, useRef, useState } from 'react';

const GLYPHS = '#@%&8S0X*+';

/**
 * Text that decodes into place when it scrolls into view: each character cycles
 * through glyphs, then settles, left to right. Screen readers get the real text
 * at once; with reduced motion it is simply shown.
 */
export function Decode({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(text);
      return;
    }
    let raf = 0;
    const scramble = () => text.replace(/\S/g, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]);
    setShown(scramble());
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const run = (now: number) => {
          const t = (now - start) / 1000;
          const settled = Math.floor((t - 0.25) / 0.12);
          if (settled >= text.length) {
            setShown(text);
            return;
          }
          setShown(
            [...text]
              .map((ch, i) => (i < settled || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
              .join(''),
          );
          raf = requestAnimationFrame(run);
        };
        raf = requestAnimationFrame(run);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [text]);

  return (
    <span ref={ref} className="relative inline-block">
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
