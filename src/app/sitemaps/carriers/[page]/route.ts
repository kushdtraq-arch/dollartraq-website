import { carrierPath, getSitemapPage } from "@/lib/carriers";

/* One carrier sitemap file: /sitemaps/carriers/{n}.xml */
export const revalidate = 86400;
export const dynamicParams = true;

export async function generateStaticParams() {
    return [];
}

const BASE = "https://www.dollartraq.com";

export async function GET(_request: Request, ctx: RouteContext<"/sitemaps/carriers/[page]">) {
    const { page } = await ctx.params;
    const match = /^(\d{1,4})\.xml$/.exec(page);

    if (!match || Number(match[1]) < 1) {
        return new Response("Not found", { status: 404 });
    }

    let entries;
    try {
        entries = await getSitemapPage(Number(match[1]));
    } catch {
        return new Response("Sitemap unavailable", { status: 503, headers: { "Retry-After": "3600" } });
    }

    if (!entries) return new Response("Not found", { status: 404 });

    const urls = entries.entries.map(
        (e) =>
            `  <url><loc>${BASE}${carrierPath(e.dot, e.slug)}</loc>${e.updated ? `<lastmod>${e.updated}</lastmod>` : ""}</url>`,
    );

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;

    return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
