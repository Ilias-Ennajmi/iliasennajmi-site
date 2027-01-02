import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { SITE } from '../lib/site';

// The "Save contact" target of /card/ (the page an NFC tag points at).
// vCard 3.0: the version both iOS and Android contacts import without fuss.
export const GET: APIRoute = async ({ site }) => {
  // The engraving on paper, as a JPEG: transparent PNGs come out black in some contacts apps.
  const photo = await sharp('public/face/512.png').flatten({ background: '#ebe5db' }).resize(240).jpeg({ quality: 82 }).toBuffer();
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'N:Ennajmi;Ilias;;;',
    'FN:Ilias Ennajmi',
    ...(SITE.role ? [`TITLE:${SITE.role.replace(/[\\,;]/g, '\\$&')}`] : []),
    ...(SITE.phone ? [`TEL;TYPE=CELL:${SITE.phone}`] : []),
    `EMAIL;TYPE=INTERNET:${SITE.email}`,
    `URL:${site}`,
    ...Object.values(SITE.social)
      .filter((u): u is string => Boolean(u))
      .map((u) => `URL:${u}`),
    // /card/ prefixes this with "Met at …" when the link carried a place.
    'NOTE:Writes about why people act and who profits.',
    `PHOTO;ENCODING=b;TYPE=JPEG:${photo.toString('base64')}`,
    'END:VCARD',
  ]
    // RFC 2426 line folding: continuation lines start with a space.
    .map((l) => l.replace(/(.{74})(?=.)/g, '$1\r\n '));
  return new Response(lines.join('\r\n') + '\r\n', {
    // Static build: hosts set the type from the .vcf extension; this covers dev.
    headers: { 'Content-Type': 'text/vcard; charset=utf-8' },
  });
};
