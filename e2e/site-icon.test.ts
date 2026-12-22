import { expect, test } from '@playwright/test';

const googlebot = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

const pngDimensions = (body: Buffer): { width: number; height: number } => {
  expect(body.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(body.subarray(12, 16).toString('ascii')).toBe('IHDR');
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) };
};

const icoDimensions = (body: Buffer): Array<{ width: number; height: number }> => {
  expect(body.readUInt16LE(0)).toBe(0);
  expect(body.readUInt16LE(2)).toBe(1);
  const count = body.readUInt16LE(4);
  expect(count).toBeGreaterThan(0);
  return Array.from({ length: count }, (_, index) => {
    const offset = 6 + index * 16;
    return {
      width: body[offset] || 256,
      height: body[offset + 1] || 256,
    };
  });
};

for (const pagePath of ['./', 'gallery/pixelation']) {
  test(`${pagePath} exposes Google-compliant site icons`, async ({ page, request }) => {
    await page.goto(pagePath);

    const icons = await page.evaluate(() =>
      [...document.head.getElementsByTagName('link')]
        .filter((link) => link.relList.contains('icon'))
        .map((link) => ({
          attribute: link.getAttribute('href'),
          href: link.href,
          sizes: link.sizes.value,
          type: link.type,
        })),
    );

    expect(icons).toHaveLength(3);
    for (const icon of icons) {
      expect(icon.attribute?.startsWith('/')).toBe(true);
      expect(new URL(icon.href).pathname).not.toContain('/_app/immutable/');

      const response = await request.get(icon.href, { headers: { 'user-agent': googlebot } });
      expect(response.status()).toBe(200);

      const body = await response.body();
      const dimensions = icon.type === 'image/png' ? [pngDimensions(body)] : icoDimensions(body);
      for (const size of dimensions) {
        expect(size.width).toBe(size.height);
        expect(size.width % 48).toBe(0);
        expect(size.width).toBeGreaterThanOrEqual(48);
      }
      expect(icon.sizes).toBe(`${dimensions[0].width}x${dimensions[0].height}`);
    }

    const expected = [
      { endsWith: '/favicon.ico', type: 'image/x-icon', sizes: '48x48' },
      { endsWith: '/favicon-48x48.png', type: 'image/png', sizes: '48x48' },
      { endsWith: '/favicon-192x192.png', type: 'image/png', sizes: '192x192' },
    ];
    for (const expectedIcon of expected) {
      const icon = icons.find((candidate) =>
        new URL(candidate.href).pathname.endsWith(expectedIcon.endsWith),
      );
      expect(icon).toEqual({
        attribute: expect.stringMatching(/^\/.*favicon/),
        href: expect.any(String),
        sizes: expectedIcon.sizes,
        type: expectedIcon.type,
      });
    }
  });
}
