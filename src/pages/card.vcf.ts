import type { APIRoute } from 'astro';
import { SITE } from '../lib/site';

// The "Save contact" target of /card/ (the page an NFC tag points at).
// vCard 3.0: the version both iOS and Android contacts import without fuss.
export const GET: APIRoute = ({ site }) => {
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'N:Ennajmi;Ilias;;;',
    'FN:Ilias Ennajmi',
    `EMAIL;TYPE=INTERNET:${SITE.email}`,
    `URL:${site}`,
    ...Object.values(SITE.social)
      .filter((u): u is string => Boolean(u))
      .map((u) => `URL:${u}`),
    'END:VCARD',
  ];
  return new Response(lines.join('\r\n') + '\r\n', {
    // Static build: hosts set the type from the .vcf extension; this covers dev.
    headers: { 'Content-Type': 'text/vcard; charset=utf-8' },
  });
};
