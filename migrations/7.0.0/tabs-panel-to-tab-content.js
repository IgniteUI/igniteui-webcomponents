// PoC only: models the real 6.0.0 change "igc-tab-panel component is removed", with igc-tab's panel; never ship this.
// Moves each panel's content into its tab, and the tab header into its label slot, in HTML files and Lit templates.
// Warns about the igc-tabs it can't restructure and the igc-tab-panel left elsewhere. Misses tab.panel in scripts, and
// CSS #id selectors and getElementById calls for a panel's id, which now find its tab.
const FILES = /\.(s?css|less|html?|[cm]?[jt]s)$/;
const LEFTOVER = /igc-tab-panel|IgcTabPanelComponent/gi;
const FILLED = /[^ \t\n\f\r]/;
const VOID = new Set(
  'area base br col embed hr img input link meta source track wbr'.split(' ')
);
// copied from migrations/7.5.0-poc.0/badge-outline.js#OPENING_TAG (changed: matches every start and end tag, with its quoted values)
const TAG =
  /<!--[\s\S]*?(?:-->|$)|<(script|style|textarea)(?=[\s/>])[\s\S]*?(?:<\/\1\s*>|$)|<(\/?)([a-z][\w-]*)(?:[^>"']|"[^"]*"|'[^']*')*>/gi;

/** @param {import('../common/imports.js').MigrationHost} host */
export default function tabsPanelToTabContent(host) {
  for (const file of host.files().filter((path) => FILES.test(path))) {
    const text = host.read(file);
    if (!/igc-tab|IgcTabPanelComponent/i.test(text)) {
      continue;
    }
    const parts = /\.html?$/.test(file)
      ? [{ start: 0, markup: text, holes: [] }]
      : /\.[cm]?[jt]s$/.test(file)
        ? templates(host.typescript, file, text)
        : [];
    const found = { edits: [], notes: [], skipped: [] };
    for (const { start, markup, holes } of parts) {
      const original = text.slice(start, start + markup.length);
      migrateTabs(markup, original, start, holes, found);
    }
    const updated = assertEdits(found.edits)
      .sort((a, b) => b.start - a.start)
      .reduce(
        (result, edit) =>
          result.slice(0, edit.start) + edit.text + result.slice(edit.end),
        text
      );
    if (updated !== text) {
      host.write(file, updated);
    }

    const shift = (index) =>
      found.edits
        .filter((edit) => edit.end <= index)
        .reduce(
          (sum, edit) => sum + edit.text.length - (edit.end - edit.start),
          index
        );
    const warn = warner(file, updated);
    for (const { index, message } of found.notes) {
      warn(shift(index), message);
    }
    const skipped = found.skipped.map((range) => range.map(shift));
    for (const match of updated.matchAll(LEFTOVER)) {
      if (
        !skipped.some(
          ([start, end]) => start <= match.index && match.index < end
        )
      ) {
        warn(
          match.index,
          `${match[0]} is left, but igniteui-webcomponents 6 has no igc-tab-panel: update it by hand`
        );
      }
    }
  }
}

/** Restructures the igc-tabs of `markup`: a file, or a Lit template at `offset` with masked `holes` */
function migrateTabs(markup, original, offset, holes, found) {
  const note = (index, message) =>
    found.notes.push({ index: offset + index, message });
  const slice = ({ start, end }) => original.slice(start, end);
  const attributesOf = (node) =>
    readAttributes(markup, node.start + 1 + node.name.length);
  const attribute = (node, base) =>
    attributesOf(node).find((a) => a.base === base);
  const valueOf = (node, base) => {
    const named = attribute(node, base);
    return (
      named &&
      /=\s*(["']?)([\s\S]*)\1$/.exec(markup.slice(named.start, named.end))?.[2]
    );
  };

  const tabText = (tab, panel, inner) => {
    const isAffix = (node) =>
      !!node.name && ['prefix', 'suffix'].includes(valueOf(node, 'slot'));
    const header = inner.filter((node) => !isAffix(node));
    const filled = header.filter((node) => FILLED.test(slice(node)));
    let label = '';
    if (
      filled.length === 1 &&
      filled[0].name &&
      !attribute(filled[0], 'slot')
    ) {
      label = slice(filled[0]).replace(/^<[\w-]+/, '$& slot="label"');
    } else if (filled.length) {
      const content = header.map(slice).join('');
      label = `<span slot="label">${content.replace(/^[ \t\n\f\r]+|[ \t\n\f\r]+$/g, '')}</span>`;
    }
    const { start, end, name } = attribute(tab, 'panel');
    const [from, to, replacement] = attribute(tab, 'id')
      ? [trimStart(original, start), end, '']
      : [start, start + name.length, 'id'];
    return (
      original.slice(tab.start, from) +
      replacement +
      original.slice(to, tab.tagEnd) +
      inner.filter(isAffix).map(slice).join('') +
      label +
      original.slice(panel.tagEnd, panel.close) +
      original.slice(tab.close, tab.end)
    );
  };

  const migrate = (start, end, from, to) => {
    const skip = (index, reason) => {
      found.skipped.push([offset + start, offset + end]);
      note(
        index,
        `igc-tabs isn't migrated, as ${reason}: move each igc-tab-panel into its igc-tab by hand`
      );
    };
    // 6.x blocks stay as they are: comments, ${…} and other elements' panel attributes don't count
    let legacy = false;
    for (const match of tagsFrom(markup, from)) {
      if (match.index >= to) {
        break;
      }
      const name = !match[2] && match[3]?.toLowerCase();
      legacy ||=
        name === 'igc-tab-panel' ||
        (name === 'igc-tab' &&
          !!attribute({ start: match.index, name }, 'panel'));
    }
    if (!legacy) {
      return;
    }
    if (/<igc-tabs(?![\w-])/i.test(original.slice(from, to))) {
      return skip(start, 'it holds another igc-tabs');
    }
    const children = nodes(markup, from, to);
    if (!children) {
      return skip(start, "an element in it isn't closed, or is closed with />");
    }
    const elements = [];
    for (const [i, child] of children.entries()) {
      if (child.text) {
        const filled = slice(child).search(FILLED);
        if (filled >= 0) {
          return skip(
            child.start + filled,
            'it holds text or ${…} between its tabs'
          );
        }
      } else if (child.comment) {
        const next = children.slice(i + 1).find((c) => !c.text && !c.comment);
        if (next?.name !== 'igc-tab') {
          return skip(child.start, "a comment in it isn't right before a tab");
        }
      } else if (child.name !== 'igc-tab' && child.name !== 'igc-tab-panel') {
        return skip(child.start, 'it holds other elements');
      } else if (
        holes.some((hole) => hole.from < child.tagEnd && hole.to > child.start)
      ) {
        return skip(child.start, 'a ${…} is in a tab or panel start tag');
      } else {
        elements.push(child);
      }
    }
    const tabs = elements.filter((e) => e.name === 'igc-tab');
    const panels = elements.filter((e) => e.name === 'igc-tab-panel');
    const targets = tabs.map((tab) => valueOf(tab, 'panel'));
    const ids = panels.map((panel) =>
      attributesOf(panel).length === 1 ? valueOf(panel, 'id') : undefined
    );
    if (targets.includes(undefined)) {
      return skip(start, 'a tab in it has no panel');
    }
    if (ids.includes(undefined)) {
      return skip(start, 'a panel in it has no id, or other attributes too');
    }
    if (
      tabs.some(
        (tab) =>
          attribute(tab, 'label') ||
          (attribute(tab, 'id') && !valueOf(tab, 'id'))
      )
    ) {
      return skip(start, 'a tab in it has a label, or an empty id');
    }
    if (
      new Set(targets).size !== targets.length ||
      targets.length !== ids.length ||
      !targets.every((target) => ids.includes(target))
    ) {
      return skip(start, "its tabs and panels don't pair up");
    }
    const inners = tabs.map((tab) => nodes(markup, tab.tagEnd, tab.close));
    if (inners.includes(undefined)) {
      return skip(
        start,
        "an element in a tab isn't closed, or is closed with />"
      );
    }

    let text = '';
    let last = from;
    for (const element of elements) {
      const index = tabs.indexOf(element);
      if (index >= 0) {
        const id = valueOf(element, 'id');
        if (id) {
          note(
            start,
            `a tab keeps its id ${id}: select('${targets[index]}') calls must use it now`
          );
        }
        text +=
          original.slice(last, element.start) +
          tabText(element, panels[ids.indexOf(targets[index])], inners[index]);
      }
      last = element.end;
    }
    found.edits.push({
      start: offset + from,
      end: offset + to,
      text: text + original.slice(last, to),
    });
  };

  for (const match of tagsFrom(markup, 0)) {
    if (!match[2] && match[3]?.toLowerCase() === 'igc-tabs') {
      const from = match.index + match[0].length;
      const close = closing(markup, 'igc-tabs', from);
      if (close) {
        migrate(match.index, close.end, from, close.start);
      }
    }
  }
}

function tagsFrom(markup, index) {
  TAG.lastIndex = index;
  return markup.matchAll(TAG);
}

/** The end tag of the `name` element whose start tag ends at `index`, by same-name depth counting */
function closing(markup, name, index) {
  let depth = 1;
  for (const match of tagsFrom(markup, index)) {
    if (match[3]?.toLowerCase() === name) {
      depth += match[2] ? -1 : 1;
      if (!depth) {
        return { start: match.index, end: match.index + match[0].length };
      }
    }
  }
  return undefined;
}

/** The nodes in [from, to) of `markup`: text, comments and elements; undefined if an element isn't closed in it */
function nodes(markup, from, to) {
  const found = [];
  let index = from;
  for (const match of tagsFrom(markup, from)) {
    if (match.index >= to) {
      break;
    }
    if (match.index < index) {
      continue;
    }
    if (match[2]) {
      return undefined;
    }
    if (match.index > index) {
      found.push({ start: index, end: match.index, text: true });
    }
    const name = match[3]?.toLowerCase();
    const node = {
      start: match.index,
      tagEnd: match.index + match[0].length,
      name,
      comment: match[0].startsWith('<!--'),
    };
    node.end = node.tagEnd;
    if (name && !VOID.has(name)) {
      const close =
        !match[0].endsWith('/>') && closing(markup, name, node.tagEnd);
      if (!close || close.end > to) {
        return undefined;
      }
      node.close = close.start;
      node.end = close.end;
    }
    found.push(node);
    index = node.end;
  }
  if (index < to) {
    found.push({ start: index, end: to, text: true });
  }
  return found;
}

// copied from migrations/7.5.0-poc.0/badge-outline.js#templateEdits (changed: returns the masked templates and their holes)
function templates(ts, file, text) {
  const kind = /\.[cm]?ts$/.test(file) ? ts.ScriptKind.TS : ts.ScriptKind.JS;
  const source = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    kind
  );
  // shortcut: parseDiagnostics is internal (no program here for getSyntacticDiagnostics), recheck it on a TypeScript upgrade.
  if (source.parseDiagnostics.length) {
    // oxlint-disable-next-line no-console -- the CLI shows a migration's console output
    console.warn(
      `    Skipped ${file}: TypeScript ${ts.version} found syntax errors in it.`
    );
    return [];
  }
  const found = [];
  const visit = (node) => {
    if (
      ts.isTaggedTemplateExpression(node) &&
      node.tag.getText(source) === 'html'
    ) {
      const start = node.template.getStart(source);
      let markup = text.slice(start, node.template.end);
      const holes = [];
      for (const span of node.template.templateSpans ?? []) {
        const from = span.expression.getFullStart() - start;
        const to = span.literal.getStart(source) - start;
        markup =
          markup.slice(0, from) + '_'.repeat(to - from) + markup.slice(to);
        holes.push({ from, to });
      }
      found.push({ start, markup, holes });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

// copied from migrations/7.0.0/tooltip-with-arrow.js#warner
function warner(file, text) {
  return (index, message) => {
    const line = text.slice(0, index).split('\n').length;
    // oxlint-disable-next-line no-console -- the CLI shows a migration's console output
    console.warn(`    ${file}:${line}: ${message}`);
  };
}

// copied from migrations/7.5.0-poc.0/badge-outline.js#readAttributes
/** `base`: the name without a Lit `?`/`.` prefix, lower-cased unless a `.` property */
function readAttributes(markup, index) {
  const attributes = [];
  let i = index;
  while (i < markup.length) {
    while (/\s/.test(markup[i])) {
      i++;
    }
    if (i >= markup.length || markup[i] === '>' || markup.startsWith('/>', i)) {
      break;
    }
    const start = i;
    while (
      i < markup.length &&
      !/[\s=>]/.test(markup[i]) &&
      !markup.startsWith('/>', i)
    ) {
      i++;
    }
    const name = markup.slice(start, i);
    let j = i;
    while (/\s/.test(markup[j])) {
      j++;
    }
    if (markup[j] === '=') {
      j++;
      while (/\s/.test(markup[j])) {
        j++;
      }
      const quote = markup[j];
      if (quote === '"' || quote === "'") {
        const close = markup.indexOf(quote, j + 1);
        j = close < 0 ? markup.length : close + 1;
      } else {
        while (j < markup.length && !/[\s>]/.test(markup[j])) {
          j++;
        }
      }
      i = j;
    }
    const base =
      name[0] === '.' ? name.slice(1) : name.replace(/^\?/, '').toLowerCase();
    attributes.push({ name, base, start, end: i });
  }
  return attributes;
}

// copied from migrations/7.5.0-poc.0/badge-outline.js#trimStart
// A removed attribute takes its leading whitespace along.
function trimStart(text, start) {
  let index = start;
  while (index > 0 && /\s/.test(text[index - 1])) {
    index--;
  }
  return index;
}

// copied from migrations/7.0.0/theme-css-variable-prefixes.js#assertEdits
function assertEdits(edits) {
  const sorted = [...edits].sort((a, b) => a.start - b.start);
  for (let i = 1; i < sorted.length; i++) {
    if (
      sorted[i].start === sorted[i - 1].start ||
      sorted[i].start < sorted[i - 1].end
    ) {
      throw new Error(
        `Overlapping edits at offset ${sorted[i].start}: a bug in this migration`
      );
    }
  }
  return edits;
}
