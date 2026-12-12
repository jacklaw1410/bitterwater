import { describe, expect, it } from 'vitest';

import { jsonLdScript } from './json-ld';

const innerJson = (script: string): string => {
  const start = script.indexOf('>') + 1;
  return script.slice(start, script.lastIndexOf('</script>'));
};

describe('jsonLdScript', () => {
  it('wraps the serialized value in an ld+json script tag', () => {
    const script = jsonLdScript({ '@type': 'WebSite', name: 'Bitter Water' });

    expect(script.startsWith('<script type="application/ld+json">')).toBe(true);
    expect(script.endsWith('</script>')).toBe(true);
    expect(JSON.parse(innerJson(script))).toEqual({ '@type': 'WebSite', name: 'Bitter Water' });
  });

  it('escapes embedded < so a value cannot close the script element early', () => {
    const script = jsonLdScript({ headline: '</script><script>alert(1)</script>' });

    expect(script.match(/<\/script>/g)).toHaveLength(1);
    expect(JSON.parse(innerJson(script))).toEqual({
      headline: '</script><script>alert(1)</script>',
    });
  });
});
