import { startTimeout } from '#internals/timing.js';
import { setOrRemoveAttribute } from '#internals/utils/dom.js';
import { documentOf } from '#internals/utils/element-window.js';
import type { QrCodeExportFormat } from '../types.js';
import { snapToPixels } from './snap.js';

type QrRasterFormat = Exclude<QrCodeExportFormat, 'svg'>;

export const MIME_TYPES: Readonly<Record<QrCodeExportFormat, string>> = {
  svg: 'image/svg+xml',
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

const XLINK_NAMESPACE = 'http://www.w3.org/1999/xlink';

/**
 * Maximum side length in pixels of an exported raster image.
 * Browsers fail to allocate or encode canvases past this bound.
 */
export const MAX_EXPORT_DIMENSION = 16384;

const EXTENSIONS: Readonly<Record<QrCodeExportFormat, RegExp>> = {
  svg: /\.svg$/i,
  png: /\.png$/i,
  jpeg: /\.jpe?g$/i,
  webp: /\.webp$/i,
};

export function isExportFormat(format: string): format is QrCodeExportFormat {
  return Object.hasOwn(MIME_TYPES, format);
}

/** Appends the extension of `format` to `fileName` unless it already ends with a matching one. */
export function ensureExtension(
  fileName: string,
  format: QrCodeExportFormat
): string {
  return EXTENSIONS[format].test(fileName) ? fileName : `${fileName}.${format}`;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result as string), {
      once: true,
    });
    reader.addEventListener('error', () => reject(reader.error), {
      once: true,
    });
    reader.readAsDataURL(blob);
  });
}

/** Fetches an image URL and returns it as a data URI, or `null` when it cannot be fetched. */
async function fetchImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    const blob = response.ok ? await response.blob() : null;
    return blob?.type.startsWith('image/') ? readBlobAsDataUrl(blob) : null;
  } catch {
    return null;
  }
}

/**
 * Copies the computed `fill` of each part and `stop-color` of each gradient stop onto the clone
 * and strips `part`, so the clone renders the same outside the shadow root. Extend this when
 * `themes/shared/qr-code.common.scss` styles more.
 */
function resolveStyles(source: SVGSVGElement, clone: SVGSVGElement): void {
  const selector = '[part], stop';
  const liveElements = source.querySelectorAll<SVGElement>(selector);
  const cloneElements = clone.querySelectorAll<SVGElement>(selector);

  for (const [index, element] of liveElements.entries()) {
    const target = cloneElements[index];
    const { fill, stopColor } = getComputedStyle(element);

    if (element.localName === 'stop') {
      target.setAttribute('stop-color', stopColor);
    } else if (fill) {
      // SVG 1.1 readers take `url(#id)` without quotes.
      target.setAttribute('fill', fill.replace(/^url\("(.*)"\)$/, 'url($1)'));
    }
    target.removeAttribute('part');
  }
}

/**
 * Inlines a non data-URI logo `href`, because an SVG loaded as an image cannot fetch
 * resources. A logo that cannot be fetched is removed with its mask, so the code has no hole.
 */
async function inlineLogo(clone: SVGSVGElement): Promise<void> {
  const image = clone.querySelector('image');
  const href = image?.getAttribute('href');

  if (!image || !href || href.startsWith('data:')) {
    return;
  }

  const dataUrl = await fetchImageAsDataUrl(href);

  if (dataUrl) {
    image.setAttribute('href', dataUrl);
  } else {
    image.remove();
    clone.querySelector('[mask]')?.removeAttribute('mask');
    for (const element of clone.querySelectorAll('mask, clipPath')) {
      element.remove();
    }
  }
}

/**
 * Copies the logo `href` to `xlink:href` for SVG 1.1 consumers (Illustrator, Office, Batik,
 * older librsvg). `setAttributeNS` makes the serializer declare `xmlns:xlink`; a plain
 * `setAttribute` leaves the prefix undeclared, which is not valid XML.
 */
function addLegacyLogoHref(clone: SVGSVGElement): void {
  const image = clone.querySelector('image');
  const href = image?.getAttribute('href');

  if (image && href) {
    image.setAttributeNS(XLINK_NAMESPACE, 'xlink:href', href);
  }
}

/**
 * Creates a self-contained copy of the component SVG: theme colors are resolved
 * to presentation attributes and the logo is inlined as a data URI.
 */
export async function createSvgSnapshot(
  source: SVGSVGElement
): Promise<SVGSVGElement> {
  const clone = source.cloneNode(true) as SVGSVGElement;
  // A forwarded host relation leaves an empty attribute on the clone.
  clone.removeAttribute('aria-labelledby');
  clone.removeAttribute('aria-describedby');
  resolveStyles(source, clone);
  await inlineLogo(clone);
  addLegacyLogoHref(clone);
  return clone;
}

/**
 * Puts the modules of a snapshot on whole pixels of an image of `pixels`: rewrites the transform
 * of the code group and of the logo, which the component renders for its own size.
 */
export function snapSvg(
  svg: SVGSVGElement,
  pixels: number,
  margin: number
): void {
  const side = Math.round(svg.viewBox.baseVal.width);
  const transform = snapToPixels(pixels, side, margin)?.transform;

  for (const element of svg.querySelectorAll(':scope > g, :scope > image')) {
    setOrRemoveAttribute(element, 'transform', transform);
  }
}

/** Serializes an SVG element into an `image/svg+xml` blob. */
export function serializeSvg(svg: SVGSVGElement): Blob {
  const markup = new XMLSerializer().serializeToString(svg);
  return new Blob([markup], { type: `${MIME_TYPES.svg};charset=utf-8` });
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image), { once: true });
    image.addEventListener(
      'error',
      () => reject(new Error('Failed to load the QR code SVG for export.')),
      { once: true }
    );
    image.src = url;
  });
}

/** Rasterizes an SVG blob into a square of `dimension` pixels and encodes it in `format`. */
export async function rasterizeSvg(
  svgBlob: Blob,
  dimension: number,
  format: QrRasterFormat
): Promise<Blob> {
  const url = URL.createObjectURL(svgBlob);

  try {
    const image = await loadImage(url);
    // oxlint-disable-next-line no-restricted-globals -- a detached canvas only draws
    const canvas = document.createElement('canvas');
    canvas.width = dimension;
    canvas.height = dimension;

    const context = canvas.getContext('2d')!;

    if (format === 'jpeg') {
      // JPEG has no alpha channel; paint white under transparent backgrounds.
      context.fillStyle = '#fff';
      context.fillRect(0, 0, dimension, dimension);
    }

    context.drawImage(image, 0, 0, dimension, dimension);

    const type = MIME_TYPES[format];
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type)
    );

    // Browsers that cannot encode a format silently fall back to PNG.
    if (!blob || blob.type !== type) {
      throw new Error(`The browser cannot encode ${type} images.`);
    }

    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Whether the clipboard takes SVG images. */
export function canCopySvg(): boolean {
  return ClipboardItem.supports(MIME_TYPES.svg);
}

/** Triggers the browser download dialog for the given file, in the element window of `node`. */
export function downloadFile(file: File, node: Node): void {
  const url = URL.createObjectURL(file);
  const anchor = documentOf(node).createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  anchor.click();

  // Revoke after this task, so the navigation has the URL. Use a timer of the
  // library window, which made the URL: the element window can close first.
  startTimeout(undefined, () => URL.revokeObjectURL(url));
}
