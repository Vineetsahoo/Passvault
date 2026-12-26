import { useEffect, useRef } from 'react';

const RAMP = ' .:-=+*#%@', CIPHER = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789+/=xk$&';
/** Red where the ground is black, paper where the ground turns red. The last stop is the pointer's. */
const STOPS = [[226, 38, 42], [255, 106, 92], [250, 186, 168], [241, 234, 223]];
const shade = (t: number) => { const p = Math.min(2.999, Math.max(0, t) * 3), i = Math.floor(p), k = p - i; return STOPS[i].map((v, c) => Math.round(v + (STOPS[i + 1][c] - v) * k)); };

/**
 * A picture redrawn in characters. Solid areas are made of cipher text that keeps changing,
 * and the pointer stirs it up. Only changed cells are repainted, and only while it is on screen.
 */
export default function Ascii({ src, className = '', cell = 11 }: { src: string; className?: string; cell?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext('2d')!, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const img = new Image(); let frame = 0, last = 0, seen = false, cols = 0, rows = 0, w = 0, h = 0, lum = new Float32Array(0), heat = new Float32Array(0), px = -1e4, py = -1e4, dead = false;
    const cw = () => cell * 0.62;
    const paint = (i: number) => {
      const x = i % cols, y = (i / cols) | 0, l = lum[i], q = heat[i];
      ctx.clearRect(x * cw(), y * cell, cw() + 0.5, cell);
      if (l < 0.05 && q < 0.15) return;
      const ch = l > 0.34 || q > 0.15 ? CIPHER[(Math.random() * CIPHER.length) | 0] : RAMP[Math.min(9, (l * 24) | 0)];
      const [r, g, b] = q > 0.35 ? STOPS[3] : shade(y / rows + (0.5 - l) * 0.3);
      ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, 0.2 + l * 1.35 + q)})`;
      ctx.fillText(ch, x * cw(), y * cell);
    };
    const build = () => {
      if (!img.complete || !img.naturalWidth) return;
      const box = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio); w = box.width; h = box.height; if (!w) return;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / cw()); rows = Math.ceil(h / cell);
      const small = Object.assign(document.createElement('canvas'), { width: cols, height: rows }), s = small.getContext('2d', { willReadFrequently: true })!;
      const k = Math.min(w / img.naturalWidth, h / img.naturalHeight), iw = (img.naturalWidth * k) / cw(), ih = (img.naturalHeight * k) / cell;
      s.drawImage(img, (cols - iw) / 2, (rows - ih) / 2, iw, ih);
      const d = s.getImageData(0, 0, cols, rows).data; lum = new Float32Array(cols * rows); heat = new Float32Array(cols * rows);
      for (let i = 0; i < lum.length; i++) lum[i] = ((d[i * 4] * 0.4 + d[i * 4 + 1] * 0.4 + d[i * 4 + 2] * 0.2) / 255) * (d[i * 4 + 3] / 255) + (d[i * 4 + 3] > 60 ? 0.07 : 0);
      ctx.font = `700 ${cell * 0.98}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`; ctx.textBaseline = 'top';
      for (let i = 0; i < lum.length; i++) paint(i);
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 45 || !cols) return;
      last = now;
      for (let n = (lum.length * 0.03) | 0; n--;) { const i = (Math.random() * lum.length) | 0; if (lum[i] > 0.05) paint(i); }
      const R = 95, x0 = Math.max(0, ((px - R) / cw()) | 0), x1 = Math.min(cols, (px + R) / cw()), y0 = Math.max(0, ((py - R) / cell) | 0), y1 = Math.min(rows, (py + R) / cell);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const d = Math.hypot(x * cw() - px, y * cell - py); if (d < R && Math.random() < 0.6) heat[y * cols + x] = Math.max(heat[y * cols + x], (1 - d / R) * 1.1); }
      for (let i = 0; i < heat.length; i++) if (heat[i] > 0) { heat[i] = heat[i] < 0.08 ? 0 : heat[i] * 0.86; paint(i); }
    };
    const move = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; };
    const away = () => { px = py = -1e4; };
    img.onload = () => { if (!dead) build(); }; img.src = src;
    const size = new ResizeObserver(build); size.observe(canvas);
    const view = new IntersectionObserver(([e]) => { if (still || e.isIntersecting === seen) return; seen = e.isIntersecting; if (seen) frame = requestAnimationFrame(tick); else cancelAnimationFrame(frame); }); view.observe(canvas);
    canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerleave', away);
    return () => { dead = true; cancelAnimationFrame(frame); size.disconnect(); view.disconnect(); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerleave', away); };
  }, [src, cell]);
  return <canvas ref={ref} aria-hidden="true" className={`block ${className}`} />;
}
