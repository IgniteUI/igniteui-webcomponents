import type { CopyToClipboardFormat } from '../types.js';

/**
 * Formats the rendered text for the clipboard. `plain` leaves single spaces
 * and single line breaks, trimmed. `preserve` removes only the leading and
 * trailing line breaks.
 */
export function formatCopiedText(
  text: string,
  format: CopyToClipboardFormat
): string {
  return format === 'preserve'
    ? text.replaceAll(/^\n+|\n+$/g, '')
    : text
        .replaceAll(/[^\S\n]+/g, ' ')
        .replaceAll(/[ \n]*\n[ \n]*/g, '\n')
        .trim();
}
