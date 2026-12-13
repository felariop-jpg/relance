import { useEffect, useRef, useState } from 'react';
import { artUrl } from './mock';

/**
 * The letter drawn in characters, alive: a soft glow image underneath, and the
 * characters drawn on top in the page. They decode into place, the letter types
 * itself out, and the field keeps shimmering. Pauses off screen; with reduced
 * motion everything is drawn once, finished. If the data can't load, the old
 * still image is shown instead.
 */

/** [column, row, character, colour, tone]. Tones: 0 field, 1 envelope lines, 2 letter text, 3 highlighted text, 4 clusters. */
type Cell = [number, number, string, string, number];
type Grid = { w: number; h: number; cw: number; ch: number; cells: Cell[] };

/** The character data ships with the website's code (no network call), one small chunk per picture. */
const GRIDS = {
  hero: () => import('./art/hero-grid.json'),
  cta: () => import('./art/cta-grid.json'),
};
const loadGrid = (name: keyof typeof GRIDS) => GRIDS[name]().then((m) => m.default as unknown as Grid);

const FONT = '"Geist Mono Variable", ui-monospace, monospace';
const POOL: Record<number, string> = { 0: '.:+xX*S8@#0', 1: 'X#@8', 4: '@#S08X%&' };
const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
/** Characters of about the same weight, so the shimmer never makes the art denser. */
const LOOKALIKES = ['.,:', '+x*', 'Xx+*', 'S80#@%&'];
const lookalike = (ch: string) => {
  const group = LOOKALIKES.find((g) => g.includes(ch));
  return group ? pick(group) : ch;
};

type Props = {
  name: 'hero' | 'cta';
  /** Background position, in percent, as the still image used. */
  position: [number, number];
  /** Wait until the art scrolls into view before the intro plays. */
  startWhenVisible?: boolean;
  /** Drift gently with the mouse. */
  parallax?: boolean;
  /** Still image to show if the live art can't load. */
  fallback: string;
};

export function LiveArt({ name, position, startWhenVisible = false, parallax = false, fallback }: Props) {
  const [px, py] = position;
  const box = useRef<HTMLDivElement>(null);
  const drift = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLCanvasElement>(null);
  const caret = useRef<HTMLSpanElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = box.current;
    const fc = field.current;
    const tc = text.current;
    const cr = caret.current;
    if (!el || !fc || !tc || !cr) return;
    const f = fc.getContext('2d');
    const tx = tc.getContext('2d');
    if (!f || !tx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let grid: Grid | null = null;
    let disposed = false;
    let raf = 0;
    let visible = false;
    let started = false;
    let t0 = 0; // ms, when the intro started
    let last = 0;

    // Per-cell state
    let shown: string[] = []; // character on screen ('' = nothing yet)
    let revealAt: number[] = []; // seconds after start
    let flare: number[] = []; // seconds until a flare fades
    let settled: boolean[] = []; // the intro has put the real character in place
    let revertAt: number[] = []; // seconds; when a shimmered character goes back (0 = not shimmering)
    const shimmering = new Set<number>();
    let textOrder: number[] = []; // indexes of letter cells, in typing order
    let typeAt: number[] = []; // seconds, per textOrder entry
    let typed = 0;
    let shimmerPool: number[] = [];
    let textCenter = 0; // x of the letter's words, in picture pixels

    // Geometry (device pixels)
    let dpr = 1;
    let s = 1;
    let ox = 0;
    let oy = 0;
    let cssW = 0;
    let cssH = 0;

    const size = () => {
      if (!grid) return;
      cssW = el.clientWidth;
      cssH = el.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (cssW * cssH * dpr * dpr > 7_000_000) dpr = Math.sqrt(7_000_000 / (cssW * cssH));
      for (const c of [fc, tc]) {
        c.width = Math.round(cssW * dpr);
        c.height = Math.round(cssH * dpr);
      }
      s = Math.max(cssW / grid.w, cssH / grid.h);
      ox = (cssW - grid.w * s) * (px / 100);
      oy = (cssH - grid.h * s) * (py / 100);
      // On a phone the picture is cropped hard: centre the letter so its words aren't cut off.
      if (cssW < 640 && textCenter > 0) ox = Math.min(0, Math.max(cssW - grid.w * s, cssW / 2 - textCenter * s));
      // ...and lift it, so the letter's last lines clear the headline at the bottom
      // (the gap this leaves sits under the dark gradient).
      if (cssW < 640 && textCenter > 0) oy -= cssH * 0.14;
      if (glow.current) glow.current.style.backgroundPosition = `${ox}px ${oy}px`;
      redrawAll();
    };

    const at = (i: number) => {
      const [c, r] = grid!.cells[i];
      return [((c * grid!.cw + 1) * s + ox) * dpr, ((r * grid!.ch + 2) * s + oy) * dpr] as const;
    };
    const fontFor = (tone: number) => `${tone === 0 || tone === 1 ? 400 : 700} ${28 * s * dpr}px ${FONT}`;

    const drawField = (i: number, ch: string, bright = 0) => {
      const [x, y] = at(i);
      const w = grid!.cw * s * dpr;
      const h = grid!.ch * s * dpr;
      f.clearRect(x - 1, y - 1, w + 2, h + 2);
      if (!ch) return;
      const tone = grid!.cells[i][4];
      f.font = fontFor(tone);
      f.textBaseline = 'top';
      f.fillStyle = grid!.cells[i][3];
      f.globalAlpha = 1;
      f.fillText(ch, x, y);
      if (bright > 0) {
        f.globalAlpha = Math.min(1, bright);
        f.fillStyle = '#fff3e8';
        f.fillText(ch, x, y);
        f.globalAlpha = 1;
      }
    };

    const drawText = (i: number) => {
      const [x, y] = at(i);
      const cell = grid!.cells[i];
      tx.font = fontFor(cell[4]);
      tx.textBaseline = 'top';
      tx.fillStyle = cell[3];
      tx.shadowColor = cell[4] === 3 ? 'rgba(255,107,69,0.9)' : 'rgba(255,236,220,0.75)';
      tx.shadowBlur = 12 * s * dpr;
      tx.fillText(cell[2], x, y);
      tx.shadowBlur = 0;
    };

    const placeCaret = () => {
      if (!grid) return;
      const done = typed >= textOrder.length;
      const ref = textOrder[Math.min(typed, textOrder.length - 1)];
      if (ref === undefined || reduced || !started) {
        cr.style.opacity = '0';
        return;
      }
      const [c, r] = grid.cells[ref];
      const col = done ? c + 1 : c;
      cr.style.opacity = '1';
      cr.style.left = `${(col * grid.cw + 2) * s + ox}px`;
      cr.style.top = `${(r * grid.ch + 6) * s + oy}px`;
      cr.style.width = `${grid.cw * s * 0.78}px`;
      cr.style.height = `${grid.ch * s * 0.72}px`;
    };

    const redrawAll = () => {
      if (!grid) return;
      f.clearRect(0, 0, fc.width, fc.height);
      tx.clearRect(0, 0, tc.width, tc.height);
      grid.cells.forEach((cell, i) => {
        if (cell[4] === 2 || cell[4] === 3) return;
        if (shown[i]) drawField(i, shown[i]);
      });
      for (let k = 0; k < typed; k++) drawText(textOrder[k]);
      placeCaret();
    };

    const finishAll = () => {
      if (!grid) return;
      grid.cells.forEach((cell, i) => {
        shown[i] = cell[4] === 2 || cell[4] === 3 ? '' : cell[2];
        settled[i] = true;
      });
      typed = textOrder.length;
      redrawAll();
    };

    const frame = (now: number) => {
      if (!grid || disposed) return;
      raf = 0;
      const t = (now - t0) / 1000;
      const dt = Math.min(0.1, (now - last) / 1000 || 0);
      last = now;
      // Intro: each field character flickers once, then settles.
      grid.cells.forEach((cell, i) => {
        const tone = cell[4];
        if (tone === 2 || tone === 3) return;
        const r = revealAt[i];
        if (t < r) return;
        if (t < r + 0.14) {
          if (!shown[i] || Math.random() < 0.5) {
            shown[i] = pick(POOL[tone] ?? POOL[0]);
            drawField(i, shown[i], 0.35);
          }
        } else if (!settled[i]) {
          settled[i] = true;
          shown[i] = cell[2];
          drawField(i, shown[i]);
        }
      });
      // The letter types itself out.
      while (typed < textOrder.length && t >= typeAt[typed]) {
        drawText(textOrder[typed]);
        typed++;
      }
      placeCaret();
      // After the intro: a slow shimmer, and the odd spark flaring up.
      for (const i of shimmering) {
        if (t < revertAt[i]) continue;
        shimmering.delete(i);
        revertAt[i] = 0;
        shown[i] = grid.cells[i][2];
        drawField(i, shown[i]);
      }
      if (t > 1.8 && shimmerPool.length) {
        let n = dt * 34;
        while (n > 0) {
          if (Math.random() < n) {
            const i = shimmerPool[Math.floor(Math.random() * shimmerPool.length)];
            if (settled[i] && !revertAt[i]) {
              const ch = lookalike(grid.cells[i][2]);
              if (ch !== grid.cells[i][2]) {
                shown[i] = ch;
                revertAt[i] = t + 0.25 + Math.random() * 0.6;
                shimmering.add(i);
                drawField(i, ch);
              }
            }
          }
          n -= 1;
        }
        if (Math.random() < dt * 1.6) {
          const i = shimmerPool[Math.floor(Math.random() * shimmerPool.length)];
          if (settled[i]) flare[i] = 0.6;
        }
      }
      for (let i = 0; i < flare.length; i++) {
        if (!flare[i]) continue;
        flare[i] = Math.max(0, flare[i] - dt);
        drawField(i, shown[i] || grid.cells[i][2], flare[i] * 1.2);
      }
      if (visible) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (started || !grid) return;
      started = true;
      if (reduced) {
        finishAll();
        return;
      }
      t0 = performance.now();
      last = t0;
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (!grid) return;
        if (visible && !started && (startWhenVisible ? entry.intersectionRatio > 0.25 : true)) start();
        if (visible && started && !reduced && !raf) {
          last = performance.now();
          raf = requestAnimationFrame(frame);
        }
      },
      { threshold: [0, 0.25] },
    );

    const ro = new ResizeObserver(() => size());

    Promise.all([
      loadGrid(name),
      document.fonts.load(`400 28px ${FONT}`),
      document.fonts.load(`700 28px ${FONT}`),
    ])
      .then(([g]) => {
        if (disposed) return;
        grid = g;
        const n = g.cells.length;
        shown = new Array<string>(n).fill('');
        flare = new Array<number>(n).fill(0);
        settled = new Array<boolean>(n).fill(false);
        revertAt = new Array<number>(n).fill(0);
        revealAt = g.cells.map(() => 0.1 + Math.pow(Math.random(), 0.8) * 1.2);
        textOrder = g.cells
          .map((cell, i) => [cell, i] as const)
          .filter(([cell]) => cell[4] === 2 || cell[4] === 3)
          .sort((a, b) => a[0][1] - b[0][1] || a[0][0] - b[0][0])
          .map(([, i]) => i);
        let clock = 1.2;
        let prevRow = -1;
        typeAt = textOrder.map((i) => {
          const row = g.cells[i][1];
          if (prevRow !== -1 && row !== prevRow) clock += 0.22;
          prevRow = row;
          clock += 1 / 34 + Math.random() * 0.012;
          return clock;
        });
        const textCols = textOrder.map((i) => g.cells[i][0]);
        if (textCols.length) textCenter = ((Math.min(...textCols) + Math.max(...textCols) + 1) / 2) * g.cw;
        shimmerPool = g.cells.map((cell, i) => [cell[4], i] as const).filter(([tone]) => tone === 0 || tone === 4).map(([, i]) => i);
        ro.observe(el);
        io.observe(el);
        size();
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });

    // Gentle drift with the mouse, on devices that have one.
    const fine = parallax && !reduced && window.matchMedia('(pointer: fine)').matches;
    const onMove = (e: PointerEvent) => {
      const d = drift.current;
      if (!d) return;
      const x = (e.clientX / window.innerWidth - 0.5) * -14;
      const y = (e.clientY / window.innerHeight - 0.5) * -10;
      d.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };
    if (fine) window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      if (fine) window.removeEventListener('pointermove', onMove);
    };
  }, [name, px, py, startWhenVisible, parallax]);

  if (failed) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover"
        style={{ backgroundImage: `url(${artUrl(fallback)})`, backgroundPosition: `${px}% ${py}%` }}
      />
    );
  }
  return (
    <div ref={box} aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <div ref={drift} className="absolute -inset-4 transition-transform duration-[1.6s] ease-out">
        <div className="absolute inset-4">
          <div
            ref={glow}
            className="absolute inset-0 bg-cover"
            style={{ backgroundImage: `url(${artUrl(`${name}-glow.jpg`)})`, backgroundPosition: `${px}% ${py}%` }}
          />
          <canvas ref={field} className="absolute inset-0 h-full w-full mix-blend-screen" />
          <canvas ref={text} className="absolute inset-0 h-full w-full mix-blend-screen" />
          <span ref={caret} className="caret absolute bg-[#fff3e8] opacity-0 shadow-[0_0_14px_rgba(255,236,220,0.8)]" />
        </div>
      </div>
    </div>
  );
}
