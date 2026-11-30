/** Names and fake files the tests send. */

/** Unique, recognisable names, so test records on QA can be found later. */
export const uniqueName = (prefix: string) =>
  `${prefix} ${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '')}-${Math.floor(Math.random() * 1e4)}`;

/** 1×1 transparent PNG. Padding after IEND keeps it a valid PNG while reaching an exact byte size. */
export const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
export const pngOfSize = (bytes: number) => Buffer.concat([PNG_1X1, Buffer.alloc(bytes - PNG_1X1.length)]);
export const GIF_1X1 = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
export const PDF_MIN = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
export const SVG_XSS = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>');
export const FAKE_PNG = Buffer.from('This is not an image.');

/** A file in the shape Playwright's `multipart` option expects. */
export const file = (name: string, mimeType: string, buffer: Buffer) => ({ name, mimeType, buffer });
export type UploadFile = ReturnType<typeof file>;

/** A valid logo. QA rejects an issuer without one (defect DEF-1), so creates send this unless a test says otherwise. */
export const VALID_LOGO = file('logo.png', 'image/png', PNG_1X1);
