import wasm from 'zxing-wasm/reader/zxing_reader.wasm?url';
import { prepareZXingModule, readBarcodes, type ReadResult } from 'zxing-wasm/reader';

/* Reads QR, Aztec, Data Matrix, PDF417 and the striped barcodes. It runs on this device, from our own files. */
prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasm : prefix + path) }, fireImmediately: true });

/** Variants are kept under the name of the family they are redrawn as. */
const FAMILY: Record<string, string> = { QRCode: 'QRCode', Aztec: 'Aztec', PDF417: 'PDF417', DataMatrix: 'DataMatrix', Code39: 'Code39', ITF: 'ITF' };

export type Hit = { text: string; format: string; corners: { x: number; y: number }[]; binary: boolean };
export async function readImage(image: ImageData | Blob, careful = false): Promise<Hit[]> {
  const found: ReadResult[] = await readBarcodes(image, { tryHarder: true, tryRotate: true, tryInvert: true, tryDownscale: true, maxNumberOfSymbols: careful ? 8 : 4 });
  return found.filter((r) => r.isValid && r.text).map((r) => ({
    text: r.text, // UPC codes come back as the full 13 digits, which is the same number as an EAN-13.
    format: r.symbology === 'EANUPC' && /^\d{13}$/.test(r.text) ? 'EAN13' : FAMILY[r.symbology] ?? r.format, binary: r.contentType === 'Binary' || r.contentType === 'UnknownECI',
    corners: [r.position.topLeft, r.position.topRight, r.position.bottomRight, r.position.bottomLeft],
  }));
}
