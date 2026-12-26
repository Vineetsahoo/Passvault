import { useEffect, useRef, useState } from 'react';

/** Reads a QR code from the camera or from a picture. Nothing leaves the device. */
export default function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [note, setNote] = useState('Starting the camera…');
  const found = useRef(onCode);
  found.current = onCode;

  useEffect(() => {
    let stream: MediaStream | undefined, timer = 0, stopped = false;
    const canvas = document.createElement('canvas');
    (async () => {
      try {
        const { default: read } = await import('jsqr');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        const el = video.current!;
        el.srcObject = stream;
        await el.play();
        setNote('Hold the QR code inside the frame.');
        const context = canvas.getContext('2d', { willReadFrequently: true })!;
        timer = window.setInterval(() => {
          if (!el.videoWidth) return;
          const scale = Math.min(1, 640 / el.videoWidth);
          canvas.width = el.videoWidth * scale; canvas.height = el.videoHeight * scale;
          context.drawImage(el, 0, 0, canvas.width, canvas.height);
          const hit = read(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
          if (hit?.data) { clearInterval(timer); found.current(hit.data); }
        }, 200);
      } catch { if (!stopped) setNote('The camera is not available. Choose a picture of the code instead, or allow camera access for this site.'); }
    })();
    return () => { stopped = true; clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  const fromFile = async (file?: File) => {
    if (!file) return;
    try {
      const { default: read } = await import('jsqr');
      const bitmap = await createImageBitmap(file), scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
      const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width * scale, height: bitmap.height * scale });
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const hit = read(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
      if (hit?.data) onCode(hit.data); else setNote('No QR code found in that picture. Try one that is sharper and closer.');
    } catch { setNote('That file could not be opened as a picture.'); }
  };
  return (
    <div className="border-2 border-rule p-3">
      <video ref={video} playsInline muted className="aspect-video w-full bg-ink object-cover" />
      <p role="status" className="my-3 text-sm">{note}</p>
      <label className="btn btn-line btn-small cursor-pointer focus-within:outline focus-within:outline-2">Choose a picture<input type="file" accept="image/*" className="sr-only" onChange={(e) => fromFile(e.target.files?.[0])} /></label>
    </div>
  );
}
