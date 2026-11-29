import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
await mkdir(new URL('public/assets/', root), {recursive:true});
await copyFile(new URL('../../content/portfolio.json', import.meta.url), new URL('public/assets/portfolio.json', root));
let api = process.env.API_URL || '';
if (api && !/^https:\/\//.test(api) && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(api)) {
  if (/^[a-z0-9-]+\.onrender\.com$/.test(api)) api = `https://${api}`;
  else throw new Error('API_URL must be an HTTPS origin');
}
await writeFile(new URL('public/assets/runtime-config.json', root), JSON.stringify({apiUrl:api.replace(/\/$/,'')}));
const site = process.env.SITE_URL || (process.env.RENDER_EXTERNAL_URL || '');
if (site && !/^https:\/\/[a-z0-9.-]+(?::\d+)?\/?$/i.test(site)) throw new Error('SITE_URL must be an HTTPS origin');
const origin = site.replace(/\/$/, '');
const source = await readFile(new URL('src/index.template.html', root), 'utf8');
await writeFile(new URL('src/index.html', root), source.replaceAll('<!--CANONICAL-->', origin ? `<link rel="canonical" href="${origin}/"><meta property="og:url" content="${origin}/">` : '<!--CANONICAL-->').replaceAll('__SITE_ORIGIN__', origin || '__SITE_ORIGIN__'));
await writeFile(new URL('public/robots.txt', root), `User-agent: *\nAllow: /\n${origin ? `Sitemap: ${origin}/sitemap.xml\n` : ''}`);
await writeFile(new URL('public/sitemap.xml', root), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${origin ? `<url><loc>${origin}/</loc></url>` : ''}</urlset>`);
