// The one place the public address lives. Override with SITE_URL when the host changes.
const site = (process.env.SITE_URL || 'https://vishakha-sehgal-2125.github.io/portfolio/').replace(/\/?$/, '/');
const seo = {
  name: 'seo',
  transformIndexHtml: html => html
    .replace('content="%BASE_URL%og.jpg"', `content="${site}og.jpg"`).replace('content="./og.jpg"', `content="${site}og.jpg"`)
    .replace('</title>', `</title>\n<link rel="canonical" href="${site}">\n<meta property="og:url" content="${site}">`),
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}</loc></url></urlset>\n` });
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n` });
  },
};
export default { base: './', plugins: [seo], build: { target: 'es2022', chunkSizeWarningLimit: 800 } };
