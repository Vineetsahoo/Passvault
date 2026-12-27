import { useEffect, useRef, useState } from 'react';
import { Glyph } from '../icons.tsx';
import type { Hit } from '../lib/reader.ts';

type Extra = MediaTrackCapabilities & { torch?: boolean; zoom?: { min: number; max: number; step: number } };
const set = (track: MediaStreamTrack | undefined, change: object) => track?.applyConstraints({ advanced: [change as MediaTrackConstraintSet] }).catch(() => {});

/**
 * Reads QR codes, barcodes, Aztec, PDF417 and Data Matrix from the camera or a picture.
 * Nothing leaves the device. With `keep`, it goes on looking after a find.
 */
export default function Scanner({ onHit, keep, tall, paused }: { onHit: (hit: Hit) => void; keep?: boolean; tall?: boolean; paused?: boolean }) {
  const video = useRef<HTMLVideoElement>(null), marks = useRef<SVGSVGElement>(null), track = useRef<MediaStreamTrack>();
  const [note, setNote] = useState('Starting the camera…'), [ready, setReady] = useState(false), [torch, setTorch] = useState<boolean | null>(null), [zoom, setZoom] = useState<{ min: number; max: number; now: number } | null>(null), [facing, setFacing] = useState<'environment' | 'user'>('environment'), [several, setSeveral] = useState(false);
  const found = useRef(onHit), hold = useRef(paused);
  found.current = onHit; hold.current = paused;

  useEffect(() => {
    let stream: MediaStream | undefined, stopped = false, last = '', lastAt = 0;
    const canvas = document.createElement('canvas'), context = canvas.getContext('2d', { willReadFrequently: true })!;
    const stop = () => { stream?.getTracks().forEach((t) => t.stop()); stream = undefined; };
    const draw = (hits: Hit[]) => {
      marks.current?.setAttribute('viewBox', `0 0 ${canvas.width} ${canvas.height}`);
      marks.current?.replaceChildren(...hits.map((h) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'polygon'); p.setAttribute('points', h.corners.map((c) => `${c.x},${c.y}`).join(' ')); return p; }));
    };
    (async () => {
      try {
        const { readImage } = await import('../lib/reader.ts');
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } } });
        if (stopped) return stop();
        const el = video.current!;
        track.current = stream.getVideoTracks()[0];
        const can = (track.current.getCapabilities?.() ?? {}) as Extra;
        setTorch(can.torch ? false : null); setZoom(can.zoom && can.zoom.max > can.zoom.min ? { min: can.zoom.min, max: Math.min(can.zoom.max, 8), now: can.zoom.min } : null);
        set(track.current, { focusMode: 'continuous' });
        el.srcObject = stream; await el.play();
        setReady(true); setNote('Point the camera at any QR code or barcode.');
        for (let round = 0; !stopped; round++) {
          await new Promise((r) => setTimeout(r, 90));
          if (stopped || hold.current || !el.videoWidth || document.hidden) continue;
          // Every third look uses the full picture, which finds small and far-away codes.
          const scale = Math.min(1, (round % 3 ? 960 : 1920) / Math.max(el.videoWidth, el.videoHeight));
          canvas.width = el.videoWidth * scale; canvas.height = el.videoHeight * scale;
          context.drawImage(el, 0, 0, canvas.width, canvas.height);
          const hits = await readImage(context.getImageData(0, 0, canvas.width, canvas.height)).catch(() => []);
          if (stopped || hold.current) continue;
          draw(hits);
          setSeveral(hits.length > 1);
          if (!hits.length) continue;
          // With several in view, the one nearest the middle is meant.
          const away = (h: Hit) => Math.hypot(h.corners.reduce((n, c) => n + c.x, 0) / 4 - canvas.width / 2, h.corners.reduce((n, c) => n + c.y, 0) / 4 - canvas.height / 2);
          const hit = hits.sort((a, b) => away(a) - away(b))[0];
          if (hit.text === last && Date.now() - lastAt < 2500) { lastAt = Date.now(); continue; }
          last = hit.text; lastAt = Date.now();
          if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(60);
          found.current(hit);
          if (!keep) { stopped = true; stop(); }
        }
      } catch (error) {
        if (stopped) return;
        const name = (error as Error).name;
        setNote(name === 'NotAllowedError' ? 'Camera access is blocked. Allow it for this site in your browser settings, or choose a picture of the code.' : name === 'NotFoundError' || !navigator.mediaDevices ? 'No camera found here. Choose a picture of the code instead.' : name === 'NotReadableError' ? 'Another app is using the camera. Close it and try again, or choose a picture.' : 'The scanner could not start. Reload the page, or choose a picture of the code.');
      }
    })();
    return () => { stopped = true; stop(); setReady(false); setTorch(null); setZoom(null); };
  }, [facing, keep]);

  const fromFile = async (file?: Blob) => {
    if (!file) return;
    setNote('Reading the picture…');
    try {
      const { readImage } = await import('../lib/reader.ts'), [hit] = await readImage(file, true);
      if (hit) { setNote('Point the camera at any QR code or barcode.'); onHit(hit); } else setNote('No code found in that picture. Try one that is sharper and closer.');
    } catch { setNote('That file could not be opened as a picture.'); }
  };
  const tool = 'grid h-12 w-12 place-items-center border-2 border-paper bg-ink text-paper hover:bg-paper hover:text-ink';
  return (
    <div className={tall ? 'relative h-full' : 'border-2 border-rule p-3'} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); fromFile(e.dataTransfer.files[0]); }}
      onPaste={(e) => fromFile([...e.clipboardData.files][0])}>
      <div className={`relative overflow-hidden bg-ink ${tall ? 'h-full' : 'aspect-video'}`}>
        <video ref={video} playsInline muted className="absolute inset-0 h-full w-full object-cover" />
        <svg ref={marks} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full fill-red/40 stroke-paper [stroke-width:6]" aria-hidden="true" />
        {ready && !paused && <div className={`pointer-events-none absolute inset-0 m-auto ${tall ? 'aspect-square w-[min(68%,24rem)] -translate-y-8' : 'aspect-square h-[78%]'}`} aria-hidden="true">
          {['left-0 top-0 border-l-[6px] border-t-[6px]', 'right-0 top-0 border-r-[6px] border-t-[6px]', 'bottom-0 left-0 border-b-[6px] border-l-[6px]', 'bottom-0 right-0 border-b-[6px] border-r-[6px]'].map((c) => <span key={c} className={`absolute h-12 w-12 border-paper ${c}`} />)}
          <span className="sweep absolute inset-x-2 h-1 bg-red" />
        </div>}
      </div>
      {!(tall && paused) && <div className={tall ? 'absolute inset-x-0 bottom-0 grid justify-items-center gap-3 bg-gradient-to-t from-ink via-ink/80 to-transparent px-5 pb-6 pt-16' : ''}>
        <p role="status" className={tall ? 'max-w-sm text-center font-semibold' : 'my-3 text-sm'}>{several ? 'More than one code here. Move the one you want to the middle.' : note}</p>
        {zoom && <label className="flex w-full max-w-xs items-center gap-3 text-sm font-semibold">Zoom<input type="range" min={zoom.min} max={zoom.max} step={0.1} value={zoom.now} onChange={(e) => { const now = Number(e.target.value); setZoom({ ...zoom, now }); set(track.current, { zoom: now }); }} className="w-full accent-red" /></label>}
        <div className="flex flex-wrap items-center gap-2">
          <label className={`btn btn-small cursor-pointer focus-within:outline focus-within:outline-2 ${tall ? 'btn-paper min-h-12' : 'btn-line'}`}>Choose a picture<input type="file" accept="image/*" className="sr-only" onChange={(e) => { fromFile(e.target.files?.[0]); e.target.value = ''; }} /></label>
          {torch !== null && <button type="button" className={tool} aria-pressed={torch} aria-label="Light" onClick={() => { setTorch(!torch); set(track.current, { torch: !torch }); }}><Glyph name={torch ? 'bulbOn' : 'bulb'} size={22} /></button>}
          {ready && <button type="button" className={tool} aria-label="Switch camera" onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')}><Glyph name="flip" size={22} /></button>}
        </div>
      </div>}
    </div>
  );
}
