// Writes one real HTML page for every opening, line and section, so search engines and link previews can read them.
import type { Plugin } from 'vite';
import { PATTERNS, chapters, courseBySlug, courses, evalText, lineByKey, moveNo, ordered, traps, type Course, type Line } from '../src/lib/content';
import { FAQ, HIDDEN, metaOf, publicPaths } from '../src/lib/seo';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nTraps = (c: Course) => c.lines.filter((l) => l.kind === 'trap').length;

export function sitePages(site: string): Plugin {
  const base = new URL(site).pathname;
  const url = (p: string) => (p === '/' ? site : site.replace(/\/$/, '') + p);
  const a = (p: string, t: string) => `<a href="${p === '/' ? base : base.replace(/\/$/, '') + p}">${esc(t)}</a>`;
  const lineLink = (l: Line) => a(`/learn/${l.course}/${l.id}`, l.name);
  const nav = `<nav>${[['/', 'Trapline'], ['/openings', 'Openings'], ['/traps', 'Traps'], ['/puzzles', 'Puzzles'], ['/arena', 'Play'], ['/library', 'Library'], ['/signup', 'Sign up free']].map(([p, t]) => a(p, t)).join(' ')}</nav>`;
  const courseList = (side: string) => `<ul>${courses.filter((c) => c.side === side).map((c) => `<li>${a(`/opening/${c.slug}`, c.title)}: ${esc(c.summary)} ${c.lines.length} lines, ${nTraps(c)} traps.</li>`).join('')}</ul>`;
  const both = `<h2>Openings for White</h2>${courseList('white')}<h2>Openings for Black</h2>${courseList('black')}`;
  const plain = (t: string) => t.replace(/ \| Trapline$/, '');

  function body(p: string): string {
    const m = metaOf(p)!, [, kind, slug, id] = p.split('/');
    if (p === '/') return `<h1>Learn chess openings and traps, completely free</h1><p>${esc(m.description)}</p>${both}<h2>Questions</h2>${FAQ.map(([q, t]) => `<h3>${esc(q)}</h3><p>${esc(t)}</p>`).join('')}`;
    if (p === '/openings') return `<h1>Chess openings</h1><p>${esc(m.description)}</p>${both}`;
    if (p === '/traps') return `<h1>Chess opening traps by pattern</h1><p>${esc(m.description)}</p>${Object.entries(PATTERNS).map(([k, x]) => { const r = traps.filter((l) => l.pattern === k); return r.length ? `<h2>${esc(x.name)}</h2><p>${esc(x.look)}</p><ul>${r.map((l) => `<li>${lineLink(l)} (${esc(courseBySlug.get(l.course)!.title)})</li>`).join('')}</ul>` : ''; }).join('')}`;
    const c = courseBySlug.get(slug);
    if (kind === 'opening' && c) return `<h1>${esc(c.title)}</h1><p>${esc(c.summary)} You play ${c.side === 'white' ? 'White' : 'Black'}. ${c.lines.length} lines and ${nTraps(c)} traps, completely free.</p><h2>Main ideas</h2><ul>${c.ideas.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>${chapters(c).map((g) => `<h2>${esc(g.name)}</h2><ul>${g.lines.map((l) => `<li>${lineLink(l)}: ${esc(l.goal)}</li>`).join('')}</ul>`).join('')}`;
    const l = lineByKey.get(`${slug}/${id}`);
    if (kind === 'learn' && c && l) {
      const own = ordered(c), i = own.indexOf(l), near = [own[i - 1], own[i + 1]].filter(Boolean);
      return `<p>${a(`/opening/${c.slug}`, c.title)}</p><h1>${esc(l.name)}</h1><p>${esc(l.goal)}</p><h2>The moves</h2><ol>${l.sans.map((s, k) => `<li>${moveNo(k)} ${esc(s)}${k === l.mistake ? '?' : ''}${l.moves[k].note ? `. ${esc(l.moves[k].note!)}` : ''}</li>`).join('')}</ol><p>${esc(l.takeaway)} ${esc(evalText(l))}.</p><h2>More from the ${esc(c.title)}</h2><ul>${near.map((x) => `<li>${lineLink(x)}</li>`).join('')}</ul>`;
    }
    return `<h1>${esc(plain(m.title))}</h1><p>${esc(m.description)}</p>`;
  }
  function facts(p: string) {
    const [, kind, slug] = p.split('/'), c = courseBySlug.get(slug), org = { '@type': 'Organization', name: 'Trapline', url: site, logo: `${site}icon-512.png` };
    const trail = (...x: [string, string][]) => ({ '@type': 'BreadcrumbList', itemListElement: x.map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(to) })) });
    if (p === '/') return [
      { '@type': 'WebSite', name: 'Trapline', url: site },
      { '@type': 'WebApplication', name: 'Trapline', url: site, applicationCategory: 'EducationalApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: metaOf('/')!.description, publisher: org },
      { '@type': 'FAQPage', mainEntity: FAQ.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) },
    ];
    if (kind === 'opening' && c) return [
      { '@type': 'Course', name: c.title, description: c.summary, url: url(p), provider: org, isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', category: 'Free' } },
      trail(['Openings', '/openings'], [c.title, p]),
    ];
    if (kind === 'learn' && c) return [trail(['Openings', '/openings'], [c.title, `/opening/${c.slug}`], [plain(metaOf(p)!.title), p])];
    return [];
  }

  return {
    name: 'site-pages', apply: 'build', enforce: 'post',
    generateBundle: { order: 'post', handler(_, bundle) {
      const index = bundle['index.html'];
      if (index?.type !== 'asset') throw new Error('index.html is missing from the build');
      const shell = String(index.source);
      const page = (p: string) => {
        const m = metaOf(p), hidden = !m;
        const head = hidden ? '<meta name="robots" content="noindex" />' : [
          `<meta name="description" content="${esc(m.description)}" />`, `<link rel="canonical" href="${url(p)}" />`,
          `<meta property="og:title" content="${esc(m.title)}" />`, `<meta property="og:description" content="${esc(m.description)}" />`, `<meta property="og:url" content="${url(p)}" />`,
          '<meta property="og:type" content="website" />', '<meta property="og:site_name" content="Trapline" />', `<meta property="og:image" content="${site}share.jpg" />`,
          '<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />', '<meta property="og:image:alt" content="Trapline: learn chess openings and traps, completely free" />', '<meta name="twitter:card" content="summary_large_image" />',
          ...facts(p).map((f) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...f }).replace(/</g, '\\u003c')}</script>`),
        ].join('\n    ');
        // Function replacements: move text may hold a dollar sign.
        const html = shell.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(m?.title ?? 'Trapline')}</title>`).replace(/\s*<meta name="description"[^>]*>/, '').replace('</head>', () => `  ${head}\n  </head>`);
        return hidden ? html : html.replace('<div id="root"></div>', () => `<div id="root"><div class="pre">${nav}<main>${body(p)}</main></div></div>`);
      };
      const paths = publicPaths();
      for (const p of paths.slice(1)) this.emitFile({ type: 'asset', fileName: `${p.slice(1)}.html`, source: page(p) });
      // The app without text: for the offline copy, for pages that only make sense inside the app, and for unknown addresses.
      for (const f of ['app', '404', ...HIDDEN.map((h) => h.slice(1))]) this.emitFile({ type: 'asset', fileName: `${f}.html`, source: page('') });
      index.source = page('/');
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${url(p)}</loc></url>`).join('\n')}\n</urlset>\n` });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n` });
    } },
  };
}
