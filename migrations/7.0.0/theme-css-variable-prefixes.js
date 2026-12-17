// PoC only: models the real 7.0.0 change "Changed global prefixes for CSS custom properties for component themes"; never ship this.
// Renames only the prefixes that map one to one and warns about some split or merged ones; the other names 7.0.0
// removed, like --ig-input-*, --ig-datepicker-* and --ig-popover-*, are left alone.
const FILES = /\.(css|scss|sass|less|html?|[cm]?[jt]s|[jt]sx)$/;
const TOKEN =
  /(?<![\w-])--ig-(dropdown|linear-progress|circular-progress|icon-button|combo-list|button)-([a-z0-9-]+)(?![\w-])/g;

const words = (list) => new Set(list.trim().split(/\s+/));

const RENAMES = {
  dropdown: {
    to: 'drop-down',
    suffixes: words(`
      background-color border-color border-radius border-width default-size
      disabled-item-background disabled-item-text-color elevation
      focused-item-background focused-item-border-color focused-item-text-color
      header-text-color hover-item-background hover-item-icon-color
      hover-item-text-color item-border-radius item-icon-color item-text-color
      selected-focus-item-background selected-focus-item-text-color
      selected-hover-item-background selected-hover-item-icon-color
      selected-hover-item-text-color selected-item-background
      selected-item-icon-color selected-item-text-color size
    `),
  },
  'linear-progress': {
    to: 'linear-bar',
    suffixes: words(`
      fill-color-danger fill-color-default fill-color-info fill-color-success
      fill-color-warning strip-size stripes-color text-color
      track-border-radius track-color track-height
    `),
  },
  'circular-progress': {
    to: 'circular-bar',
    suffixes: words(`
      base-circle-color diameter fill-color-danger fill-color-default
      fill-color-info fill-color-success fill-color-warning text-color
      track-border-radius
    `),
  },
};

const SPLIT_BUTTON = words(`
  active-background active-border-color active-elevation active-foreground
  background border-color border-radius default-size disabled-background
  disabled-border-color disabled-foreground disabled-icon-color
  focus-background focus-border-color focus-elevation focus-foreground
  focus-hover-background focus-hover-foreground focus-visible-background
  focus-visible-border-color focus-visible-foreground foreground
  hover-background hover-border-color hover-elevation hover-foreground
  icon-color icon-color-hover resting-elevation shadow-color size
`);

const REPLACED = {
  button:
    'is split per variant into --ig-{contained,flat,outlined,fab}-button-*',
  'icon-button':
    'is split per variant into --ig-{contained,flat,outlined}-icon-*',
  'combo-list': 'is merged into --ig-drop-down-*',
};

/** @param {import('../common/imports.js').MigrationHost} host */
export default function themeCssVariablePrefixes(host) {
  for (const file of host.files().filter((path) => FILES.test(path))) {
    const text = host.read(file);
    const warn = (index, message) => {
      const line = text.slice(0, index).split('\n').length;
      // oxlint-disable-next-line no-console -- the CLI shows a migration's console output
      console.warn(`    ${file}:${line}: ${message}`);
    };
    const edits = [];
    let noted = false;
    for (const match of text.matchAll(TOKEN)) {
      const [token, prefix, suffix] = match;
      const rename = RENAMES[prefix];
      if (rename?.suffixes.has(suffix)) {
        if (prefix === 'dropdown' && !noted) {
          noted = true;
          warn(
            match.index,
            '--ig-drop-down-* also styles the igc-select and igc-combo lists in 7.0.0: check that this override fits them'
          );
        }
        edits.push({
          start: match.index,
          end: match.index + token.length,
          text: `--ig-${rename.to}-${suffix}`,
        });
      } else if (rename) {
        warn(
          match.index,
          `${token} isn't renamed, as it is unknown: check whether --ig-${rename.to}-${suffix} exists`
        );
      } else if (prefix !== 'button' || SPLIT_BUTTON.has(suffix)) {
        warn(
          match.index,
          `${token} ${REPLACED[prefix]} in 7.0.0: rename it by hand`
        );
      }
    }
    const updated = assertEdits(edits)
      .sort((a, b) => b.start - a.start)
      .reduce(
        (result, edit) =>
          result.slice(0, edit.start) + edit.text + result.slice(edit.end),
        text
      );
    if (updated !== text) {
      host.write(file, updated);
    }
  }
}

// candidate for extraction: an edit applier with an overlap check (§10 row 2)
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
