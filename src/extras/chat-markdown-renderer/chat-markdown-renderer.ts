import DOMPurify from 'dompurify';
import { isServer } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { Marked, Renderer, type Token, type Tokens } from 'marked';
import type { Highlighter } from 'shiki/bundle/web';
import { isHTMLElement } from '#internals/utils/dom.js';
import { documentOf } from '#internals/utils/element-window.js';
import { getOrInsertComputed } from '#internals/utils/objects.js';
import type { IgcChatMessage } from '../../components/chat/types.js';

const DEFAULT_LANGUAGES = ['javascript', 'typescript', 'html', 'css'];
const DEFAULT_THEME = {
  light: 'github-light',
  dark: 'github-dark',
};
// The token colors of the GitHub themes, by the `--shiki-*` variable that can replace them.
const GITHUB_COLORS = {
  'github-light': {
    '#6f42c1': 'purple',
    '#032f62': 'dark-blue',
    '#d73a49': 'red',
    '#005cc5': 'blue',
    '#22863a': 'green',
    '#e36209': 'orange',
  },
  'github-dark': {
    '#b392f0': 'purple',
    '#9ecbff': 'dark-blue',
    // Regular expressions and link text, dark blue in the light theme.
    '#dbedff': 'dark-blue',
    '#f97583': 'red',
    '#79b8ff': 'blue',
    '#85e89d': 'green',
    '#ffab70': 'orange',
  },
};

// Without the variable, a token keeps its GitHub color.
const GITHUB_COLOR_REPLACEMENTS = Object.fromEntries(
  Object.entries(GITHUB_COLORS).map(([theme, colors]) => [
    theme,
    Object.fromEntries(
      Object.entries(colors).map(([hex, name]) => [
        hex,
        `var(--shiki-${name}, ${hex})`,
      ])
    ),
  ])
);

// Holds the finished code blocks of a message while each streamed chunk parses it again.
const HIGHLIGHT_CACHE_SIZE = 32;

// A code block that still streams highlights again for each chunk, at about 12 ms per KB.
// Above this size, it shows as plain code until its closing fence arrives.
const OPEN_BLOCK_HIGHLIGHT_LIMIT = 2048;

// Nothing disposes the highlighter of a dropped renderer, so equal configurations share one.
const highlighters = new Map<string, Promise<Highlighter>>();

// Stands in for 'none' next to another theme: shiki writes `inherit` for the missing
// colors of 'none', which `light-dark()` rejects.
const plainTheme = {
  name: 'plain',
  type: 'light' as const,
  fg: 'currentColor',
  bg: 'transparent',
};

/**
 * Configuration options for setting up the markdown parser and highlighter.
 * This provides more granular control over the markdown processing pipeline.
 */
export interface MarkdownRendererOptions {
  /**
   * If true, disables syntax highlighting entirely.
   */
  noHighlighter?: boolean;

  /**
   * List of programming languages to support in syntax highlighting.
   * @default ['javascript', 'typescript', 'html', 'css']
   */
  languages?: string[];

  /**
   * The theme(s) used by the syntax highlighter.
   * Can be a single theme name or separate themes for light and dark modes.
   * With the default GitHub themes, the `--shiki-*` variables can replace the token colors.
   * @default { light: 'github-light', dark: 'github-dark' }
   */
  theme?: string | { light?: string; dark?: string };

  /**
   * A custom HTML sanitization function.
   * By default, DOMPurify sanitizes the HTML. An http or https link to another origin
   * then opens in a new tab, with `rel="noopener noreferrer"`. Other links open in the
   * same tab. A custom sanitizer gets these attributes on Markdown links only.
   */
  sanitizer?: (html: string) => string;

  /**
   * Custom color replacements for syntax highlighting.
   * Maps hex colors to CSS variable names. The map applies to every theme, and replaces
   * the default replacements of the GitHub themes.
   */
  colorReplacements?: Record<string, string>;

  /**
   * Whether each code block gets a copy button. A code block whose closing
   * fence has not arrived yet, as in a message that streams, gets it when the
   * fence arrives.
   * @default false
   */
  copyButton?: boolean;
}

/**
 * Represents a markdown renderer instance that can process markdown text.
 */
export interface MarkdownRenderer {
  /**
   * Parses markdown text and returns rendered HTML.
   * @param text - The markdown text to parse
   * @returns The sanitized HTML string
   */
  parse(text: string): Promise<string>;

  /**
   * The underlying marked instance for advanced usage.
   */
  readonly marked: Marked;
}

// The app follows or routes its own links, so only links to another origin open a new tab.
function opensInNewTab(href: string): boolean {
  // The renderer builds markup in the library window, against its page.
  const base = documentOf()?.baseURI;

  // Without a document, a relative link stays in the app.
  if (!URL.canParse(href, base)) {
    return false;
  }

  // The global `origin` is also the page's origin in a `srcdoc` frame,
  // where `location.origin` is "null".
  const { protocol, origin } = new URL(href, base);
  return (
    (protocol === 'http:' || protocol === 'https:') &&
    origin !== globalThis.origin
  );
}

let htmlParser: HTMLTemplateElement | undefined;

// An inert template only parses, in the library document.
function parseHtml(html: string): HTMLTemplateElement {
  htmlParser ??= documentOf().createElement('template');
  htmlParser.innerHTML = html;
  return htmlParser;
}

// Marked keeps character references in the href, such as `&#104;ttps:` for `https:`,
// and the browser follows the decoded value.
function renderedHref(html: string, fallback: string): string {
  /* c8 ignore next 3 -- SSR only */
  if (isServer) {
    return fallback;
  }

  return (
    parseHtml(html).content.firstElementChild?.getAttribute('href') ?? fallback
  );
}

// Keeps the component out of the bundles that do not use the option.
async function loadCopyButton(): Promise<string> {
  const { default: component } =
    await import('../../components/copy-to-clipboard/copy-to-clipboard.js');
  component.register();
  return component.tagName;
}

// An open fence runs to the end of the text, so it is the last token, also in a
// list or a quote.
function endsInOpenBlock(tokens: Token[]): boolean {
  let token = tokens.at(-1);

  while (token) {
    if (token.type === 'code') {
      return isOpen(token as Tokens.Code);
    }
    token = (
      (token as Tokens.List).items ?? (token as Tokens.Generic).tokens
    )?.at(-1);
  }

  return false;
}

// Wraps each outer `<pre>` in a copy button, after the sanitizer. With
// `skipLast`, the last one is an open code block and gets none.
function addCopyButtons(
  html: string,
  tagName: string,
  skipLast: boolean
): string {
  /* c8 ignore next 3 -- SSR only */
  if (isServer) {
    return html;
  }

  // Skips the parse when no block gets a button, as while a first block streams.
  if ((html.match(/<pre[\s>]/gi)?.length ?? 0) <= Number(skipLast)) {
    return html;
  }

  const template = parseHtml(html);
  const blocks = [...template.content.querySelectorAll('pre:not(pre pre)')];

  if (skipLast) {
    blocks.pop();
  }

  for (const block of blocks) {
    const button = block.ownerDocument.createElement(tagName);
    button.setAttribute('format', 'preserve');
    block.replaceWith(button);
    button.append(block);
  }

  return template.innerHTML;
}

// Only link elements: the named controls of a form can replace its methods.
function setLinkTarget(node: Element): void {
  // Only HTML and SVG have link elements of these names.
  const isLink = node.localName === 'a' || isHTMLElement(node, 'area');

  if (!isLink) {
    return;
  }

  const href = node.getAttribute('href') ?? node.getAttribute('xlink:href');
  if (href === null) {
    return;
  }

  // Constant values, so the HTML cannot choose the window.
  if (opensInNewTab(href)) {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  } else {
    node.removeAttribute('target');
  }
}

// Hooked for this call only: the app's DOMPurify config applies, other callers are unaffected.
function sanitizeHtml(html: string): string {
  DOMPurify.addHook('afterSanitizeAttributes', setLinkTarget);
  try {
    return DOMPurify.sanitize(html);
  } finally {
    DOMPurify.removeHook('afterSanitizeAttributes', setLinkTarget);
  }
}

// Marked ends a fenced code block without a closing fence at the end of the text,
// which in a streaming message means that the block still grows.
function isOpen({ raw }: Tokens.Code): boolean {
  const lines = raw.trimEnd().split('\n');
  const fence = /^ {0,3}(`{3,}|~{3,})/.exec(lines[0])?.[1];
  const last = lines.length > 1 ? lines.at(-1)!.trim() : '';
  return (
    fence !== undefined && !(last.startsWith(fence) && /^(`+|~+)$/.test(last))
  );
}

async function addHighlighter(
  markdown: Marked,
  options?: MarkdownRendererOptions
): Promise<void> {
  const theme =
    typeof options?.theme === 'string'
      ? { light: options.theme, dark: options.theme }
      : {
          light: options?.theme?.light ?? DEFAULT_THEME.light,
          dark: options?.theme?.dark ?? DEFAULT_THEME.dark,
        };

  // A dynamic import keeps shiki out of bundles that do not highlight.
  const { bundledThemes, createHighlighter, isSpecialTheme } =
    await import('shiki/bundle/web');

  const resolve = (name: string): string | undefined => {
    if (isSpecialTheme(name)) {
      return theme.light === theme.dark ? name : plainTheme.name;
    }
    return Object.hasOwn(bundledThemes, name) ? name : undefined;
  };
  const light = resolve(theme.light);
  const dark = resolve(theme.dark);

  if (!light || !dark) {
    return;
  }

  const langs = options?.languages ?? DEFAULT_LANGUAGES;
  const configuration = JSON.stringify([[...langs].sort(), light, dark]);
  const shiki = await getOrInsertComputed(highlighters, configuration, () => {
    const created = createHighlighter({
      langs,
      themes: [light, dark].map((name) =>
        name === plainTheme.name ? plainTheme : name
      ),
    });
    created.catch(() => highlighters.delete(configuration));
    return created;
  });

  // Shiki applies a flat entry to every theme, and then the entries of the theme's own key.
  const githubColors = options?.colorReplacements
    ? undefined
    : GITHUB_COLOR_REPLACEMENTS;
  const shikiOptions = {
    // `themes` tokenizes the code once for each theme, so one theme goes as `theme`.
    ...(light === dark
      ? { theme: light }
      : { themes: { light, dark }, defaultColor: 'light-dark()' as const }),
    colorReplacements: {
      ...options?.colorReplacements,
      'github-light': {
        ...githubColors?.['github-light'],
        '#fff': 'var(--shiki-bg)',
        '#24292e': 'var(--shiki-fg)',
      },
      'github-dark': {
        ...githubColors?.['github-dark'],
        '#24292e': 'var(--shiki-bg)',
        '#e1e4e8': 'var(--shiki-fg)',
      },
    },
  };

  // `undefined` leaves the token to marked, which renders it as escaped plain code.
  const highlight = (code: string, lang: string): string | undefined => {
    try {
      return shiki.codeToHtml(code, { lang, ...shikiOptions });
    } catch {
      return undefined;
    }
  };

  const cache = new Map<string, string>();
  const highlightFinished = (
    code: string,
    lang: string
  ): string | undefined => {
    // `lang` has no spaces, so the first space ends it.
    const key = `${lang} ${code}`;
    const html = cache.get(key) ?? highlight(code, lang);
    if (html !== undefined) {
      cache.delete(key);
      cache.set(key, html);
      if (cache.size > HIGHLIGHT_CACHE_SIZE) {
        cache.delete(cache.keys().next().value!);
      }
    }
    return html;
  };

  markdown.use({
    walkTokens(token) {
      if (token.type !== 'code') {
        return;
      }

      const code = token as Tokens.Code;
      const lang = code.lang?.split(' ')[0] || 'text';
      const html = !isOpen(code)
        ? highlightFinished(code.text, lang)
        : code.text.length <= OPEN_BLOCK_HIGHLIGHT_LIMIT
          ? highlight(code.text, lang)
          : undefined;

      if (html !== undefined) {
        Object.assign(token, { type: 'html', block: true, text: `${html}\n` });
      }
    },
  });
}

/**
 * Sets up a markdown renderer with syntax highlighting and sanitization.
 * This is the core setup function that can be used in any framework.
 *
 * @param options - Configuration options for the markdown renderer
 * @returns A MarkdownRenderer instance
 *
 * @example
 * ```typescript
 * // Basic usage
 * const renderer = await setupMarkdownRenderer();
 * const html = await renderer.parse('# Hello **World**');
 *
 * // With custom options
 * const renderer = await setupMarkdownRenderer({
 *   languages: ['javascript', 'python', 'rust'],
 *   theme: 'monokai',
 *   noHighlighter: false
 * });
 *
 * // With custom sanitizer
 * const renderer = await setupMarkdownRenderer({
 *   sanitizer: (html) => myCustomSanitizer(html)
 * });
 * ```
 */
export async function setupMarkdownRenderer(
  options?: MarkdownRendererOptions
): Promise<MarkdownRenderer> {
  const sanitizer = options?.sanitizer ?? sanitizeHtml;

  const markdown = new Marked({
    breaks: true,
    gfm: true,
    renderer: {
      // The default sanitizer sets the attributes of each link, a custom one gets them here.
      link(token) {
        const html = Renderer.prototype.link.call(this, token);
        return options?.sanitizer &&
          opensInNewTab(renderedHref(html, token.href))
          ? html.replace(
              /^<a /,
              '<a target="_blank" rel="noopener noreferrer" '
            )
          : html;
      },
    },
  });

  const [, copyButtonTag] = await Promise.all([
    options?.noHighlighter ? undefined : addHighlighter(markdown, options),
    options?.copyButton ? loadCopyButton() : undefined,
  ]);

  return {
    async parse(text: string): Promise<string> {
      const html = sanitizer(String(await markdown.parse(text)));

      // The lexer is synchronous and runs no hooks, also in the async mode.
      return copyButtonTag
        ? addCopyButtons(
            html,
            copyButtonTag,
            endsInOpenBlock(markdown.lexer(text))
          )
        : html;
    },
    get marked(): Marked<string, string> {
      return markdown;
    },
  };
}

/**
 * Creates a markdown renderer specifically for chat messages.
 * This function wraps the renderer to work with IgcChatMessage objects
 * and returns Lit's unsafeHTML directive for rendering.
 *
 * @param options - Configuration options for the markdown renderer
 * @returns A function that takes an IgcChatMessage and returns a Lit template result
 *
 * @example
 * ```typescript
 * const renderer = await createMarkdownRenderer();
 * const message = { text: '# Hello **World**' };
 * const template = await renderer(message);
 * ```
 */
export async function createMarkdownRenderer(
  options?: MarkdownRendererOptions
) {
  const renderer = await setupMarkdownRenderer(options);
  // The chat renders its messages again on many updates; only a changed text needs parsing.
  const results = new WeakMap<
    IgcChatMessage,
    { text: string; result: Promise<unknown> }
  >();

  return (message: IgcChatMessage): Promise<unknown> => {
    const entry = results.get(message);
    if (entry?.text === message.text) {
      return entry.result;
    }

    const result = message.text
      ? renderer.parse(message.text).then(unsafeHTML)
      : Promise.resolve('');
    results.set(message, { text: message.text, result });
    return result;
  };
}
