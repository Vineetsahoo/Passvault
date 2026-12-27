import type { CSSProperties } from 'react';
export type FlexItem = { src: string; alt?: string; title?: string; subtitle?: string };
declare const FlexCarousel: (props: { items?: FlexItem[]; preset?: 'liquid' | 'ribbon' | 'vortex' | 'arch'; intro?: 'rise' | 'bloom' | 'spin' | 'deal' | 'none'; fit?: 'natural' | 'portrait' | 'square' | 'landscape'; cardHeight?: number; gap?: number; radius?: number; bend?: number; dispersion?: number; liquid?: number; squeeze?: number; focusOnClick?: boolean; autoplay?: boolean; interval?: number; captions?: boolean; captureWheel?: boolean; onChange?: (index: number, item: FlexItem) => void; onSelect?: (index: number, item: FlexItem) => void; className?: string; style?: CSSProperties }) => JSX.Element;
export default FlexCarousel;
