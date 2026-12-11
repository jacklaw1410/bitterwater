import { describe, expect, it } from 'vitest';

import {
  SHORT_TEXT,
  SOURCE_GLYPHS,
  SOURCE_PARAGRAPH,
  SOURCE_PHRASES,
  SOURCE_WORDS,
} from './source.js';

describe('calligram source text', () => {
  it('draws every label and spine from the paragraph', () => {
    for (const phrase of Object.values(SOURCE_PHRASES)) {
      expect(SOURCE_PARAGRAPH).toContain(phrase.trim());
    }
    for (const word of SOURCE_WORDS) {
      expect(SOURCE_PARAGRAPH).toContain(word);
    }
    for (const glyph of Object.values(SOURCE_GLYPHS)) {
      expect(SOURCE_PARAGRAPH).toContain(glyph);
    }
  });

  it('keeps the short engraving excerpt inside the paragraph', () => {
    expect(SOURCE_PARAGRAPH).toContain(SHORT_TEXT);
  });
});
