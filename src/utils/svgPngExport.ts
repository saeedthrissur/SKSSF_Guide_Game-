import React from 'react';

/**
 * Custom Peeled-Corner Sticker SVG Icon (NOT a circle, NOT an oval, NOT a smiley emoji!)
 * Depicts a crisp square paper sticker with its bottom-right corner peeled up.
 */
export const StickerPeelIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) =>
  React.createElement(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '2',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      className,
      'aria-hidden': 'true',
    },
    React.createElement('path', {
      d: 'M5 3h14a2 2 0 0 1 2 2v9l-7 7H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
    }),
    React.createElement('path', {
      d: 'M14 21v-5a2 2 0 0 1 2-2h5',
      fill: 'currentColor',
      fillOpacity: '0.16',
    }),
    React.createElement('path', {
      d: 'M9.5 8.5l.8 1.9 2 .2-1.5 1.3.4 2-1.7-1-1.7 1 .4-2-1.5-1.3 2-.2.8-1.9z',
      fill: 'currentColor',
      stroke: 'none',
    })
  );

/**
 * Exports any live SVG element in the DOM as a crisp PNG file directly to the user's phone/device.
 */
export async function downloadSvgElementAsPng(
  svgEl: SVGSVGElement | null,
  filenameBase: string,
  sizePx = 512
): Promise<boolean> {
  if (!svgEl || typeof document === 'undefined') return false;
  try {
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(sizePx));
    clone.setAttribute('height', String(sizePx));
    if (!clone.getAttribute('viewBox')) {
      clone.setAttribute('viewBox', '0 0 64 64');
    }
    const serialized = new XMLSerializer().serializeToString(clone);
    const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const ok = await new Promise<boolean>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = sizePx;
          canvas.height = sizePx;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(false);
            return;
          }
          ctx.clearRect(0, 0, sizePx, sizePx);
          ctx.drawImage(img, 0, 0, sizePx, sizePx);
          const pngUrl = canvas.toDataURL('image/png');
          const safeName =
            filenameBase
              .replace(/[^a-zA-Z0-9\u0D00-\u0D7F_-]+/g, '-')
              .replace(/-+/g, '-')
              .slice(0, 48) || 'SKSSF-Image';
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `${safeName}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          resolve(true);
        } catch {
          resolve(false);
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(false);
      };
      img.src = url;
    });
    return ok;
  } catch {
    return false;
  }
}
