import { azteccode, code128, code39, code93, datamatrix, drawingSVG, ean13, ean8, interleaved2of5, pdf417, rationalizedCodabar, upca, upce } from 'bwip-js/browser';

/* Listed one by one so only these are bundled, not the other ninety kinds. */
const DRAW: Record<string, typeof code128> = { Code128: code128, EAN13: ean13, ISBN: ean13, EAN8: ean8, UPCA: upca, UPCE: upce, Code39: code39, Code93: code93, ITF: interleaved2of5, Codabar: rationalizedCodabar, PDF417: pdf417, Aztec: azteccode, DataMatrix: datamatrix };
const BLOCKS = new Set(['Aztec', 'DataMatrix', 'PDF417']);

export function barcodeSvg(code: string, format: string): string {
  const make = (draw: typeof code128, tall: boolean) => draw({ bcid: '', text: code, scale: 3, ...(tall && { height: 14 }), ...(format === 'Code93' && { includecheck: true }), includetext: false, barcolor: '100E0D' }, drawingSVG()) as string;
  // A number that breaks the rules of its own barcode is still shown, as the kind that takes anything.
  try { return make(DRAW[format] ?? code128, !BLOCKS.has(format)); } catch { return make(code128, true); }
}
