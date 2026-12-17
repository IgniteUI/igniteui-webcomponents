// @ts-check

/**
 * Whether `line` opens or closes a fenced code block. A heading inside a
 * fence is code, not a heading.
 *
 * @param {string} line
 */
export const isFence = (line) => /^\s*(```|~~~)/.test(line);
