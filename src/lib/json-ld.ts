/**
 * Serialize structured data as an inline JSON-LD script tag. Embedded `<` characters are escaped so
 * a value can never close the script element early (e.g. a literal `</script>` in a title).
 */
export const jsonLdScript = (value: unknown): string =>
  `<script type="application/ld+json">${JSON.stringify(value).replaceAll('<', '\\u003c')}</${'script'}>`;
