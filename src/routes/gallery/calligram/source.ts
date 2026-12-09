/**
 * The one paragraph every calligram glyph is drawn from.
 *
 * Keep labels, spines and wall texture as substrings of this text. The source spec enforces that,
 * so the well never invents a word of its own.
 */
export const SOURCE_PARAGRAPH =
  'Either the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next. First, she tried to look down and make out what she was coming to, but it was too dark to see anything; then she looked at the sides of the well, and noticed that they were filled with cupboards and book-shelves; here and there she saw maps and pictures hung upon pegs. She took down a jar from one of the shelves as she passed; it was labelled “ORANGE MARMALADE”, but to her great disappointment it was empty.';

/** Words lifted intact from the paragraph for spines and drifting fragments. */
export const SOURCE_WORDS = [
  'shelves',
  'book-shelves',
  'cupboards',
  'maps',
  'pictures',
  'pegs',
  'jar',
  'MARMALADE',
  'well',
  'dark',
  'deep',
  'slowly',
  'empty',
  'or',
] as const;

/** Longer phrases repeated along shelves, frames and jar labels. */
export const SOURCE_PHRASES = {
  shelfRun: 'cupboards and book-shelves ',
  shelf: 'shelves ',
  bookShelves: 'book-shelves ',
  well: 'well ',
  pegRun: 'maps and pictures hung upon pegs ',
  pegs: 'pegs ',
  maps: 'maps ',
  pictures: 'pictures ',
  here: 'here ',
  dark: 'dark ',
  jar: 'jar ',
  empty: 'empty ',
  orange: 'ORANGE ',
  marmalade: 'MARMALADE ',
  jarLabel: 'ORANGE MARMALADE ',
} as const;

/** Single glyphs used for brick seams and lid ribs; both occur in the paragraph. */
export const SOURCE_GLYPHS = {
  mortar: '.',
  joint: 'l',
} as const;

export const READABLE_TEXT = SOURCE_PARAGRAPH;

export const SHORT_TEXT =
  'Either the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next.';

export const CINEMATIC_TEXT = `${SOURCE_PARAGRAPH} ${SOURCE_PARAGRAPH} ${SOURCE_PARAGRAPH} ${SOURCE_PARAGRAPH}`;
