import { getSitemapCount } from "@/lib/carriers";

/*
| Sitemap index of the public carrier pages. Empty until the API turns
| indexing on (PUBLIC_PROFILE_INDEXABLE); then one file per block of USDOT
| numbers, each listing only active for-hire carriers.
*/
export const revalidate = 86400;

const BASE = "https://www.dollartraq.com";

export async function GET() {
    let count = 0;
    try {
        count = (await getSitemapCount())?.count ?? 0;
    } catch {
        return new Response("Sitemap unavailable", { status: 503, headers: { "Retry-After": "3600" } });
    }

    const items = Array.from({ length: count }, (_, i) => `  <sitemap><loc>${BASE}/sitemaps/carriers/${i + 1}.xml</loc></sitemap>`);

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join("\n")}\n</sitemapindex>\n`;

    return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
