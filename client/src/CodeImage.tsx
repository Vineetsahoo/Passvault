import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';

/** The kinds of code PassVault can draw again after scanning them. */
export const CODE_NAMES: Record<string, string> = { QRCode: 'QR code', Code128: 'Barcode (Code 128)', EAN13: 'Barcode (EAN-13)', EAN8: 'Barcode (EAN-8)', UPCA: 'Barcode (UPC-A)', UPCE: 'Barcode (UPC-E)', Code39: 'Barcode (Code 39)', Code93: 'Barcode (Code 93)', ITF: 'Barcode (ITF)', Codabar: 'Barcode (Codabar)', PDF417: 'PDF417', Aztec: 'Aztec', DataMatrix: 'Data Matrix' };
const SQUARE = new Set(['QRCode', 'Aztec', 'DataMatrix']);
export const isWide = (format = 'QRCode') => !SQUARE.has(format);

const draw = async (code: string, format: string) => (await import('./lib/barcode.ts')).barcodeSvg(code, format);

export function CodeImage({ code, format = 'QRCode', className = '', level = 'M' }: { code: string; format?: string; className?: string; level?: 'L' | 'M' }) {
  const [src, setSrc] = useState(''), [failed, setFailed] = useState(false), qr = format === 'QRCode';
  useEffect(() => {
    if (qr) return;
    let stale = false;
    setFailed(false);
    draw(code, format).then((svg) => { if (!stale) setSrc(`data:image/svg+xml,${encodeURIComponent(svg)}`); }, () => { if (!stale) setFailed(true); });
    return () => { stale = true; };
  }, [code, format, qr]);
  if (qr || failed) return <QRCodeSVG value={code} size={512} level={level} className={className} fgColor="#100E0D" bgColor="#F1EADF" aria-hidden="true" />;
  return src ? <img src={src} alt="" className={`object-contain ${className}`} /> : <span className={className} />;
}
