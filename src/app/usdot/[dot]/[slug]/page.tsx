import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import PublicCarrierProfile from "@/carrier-profile/PublicCarrierProfile";
import { carrierPath, getCarrier } from "@/lib/carriers";

import { AboutSection, FaqSection, NearbySection } from "./CarrierFacts";

/*
| A carrier's public page on www.dollartraq.com: the broker app's profile in
| its public mode, rendered here on the server (so search engines and AI
| crawlers get the whole page as HTML) and kept for a day (ISR).
*/
export const revalidate = 86400;
export const dynamicParams = true;

// No page is built ahead: each one is rendered on its first visit, then cached.
export async function generateStaticParams() {
    return [];
}

export async function generateMetadata({ params }: PageProps<"/usdot/[dot]/[slug]">): Promise<Metadata> {
    const { dot } = await params;
    const page = await getCarrier(dot);

    if (!page) {
        return { title: "Carrier not found | DollarTraq", robots: { index: false, follow: true } };
    }

    const { summary, seo, indexable } = page;
    const path = carrierPath(summary.dot, summary.slug);

    return {
        title: { absolute: seo.title },
        description: seo.description,
        alternates: { canonical: path },
        robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
        openGraph: {
            type: "website",
            siteName: "DollarTraq",
            title: seo.title,
            description: seo.description,
            url: path,
        },
        twitter: { card: "summary", title: seo.title, description: seo.description },
    };
}

/** JSON in a script tag: no "<" may close it early. */
const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export default async function CarrierPage({ params }: PageProps<"/usdot/[dot]/[slug]">) {
    const { dot, slug } = await params;
    const page = await getCarrier(dot);

    if (!page) notFound();

    const { summary } = page;

    // One address per carrier: an old name or a padded number lands on it.
    if (dot !== summary.dot || slug !== summary.slug) {
        permanentRedirect(carrierPath(summary.dot, summary.slug));
    }

    const boot = {
        dot: summary.dot,
        carrier: page.carrier,
        compliance: page.compliance,
        associations: page.associations,
        equipment: page.equipment,
        risk: page.risk,
    };

    return (
        <div className="bg-[#F6F7F0]">
            {page.seo.json_ld.map((data, i) => (
                <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
            ))}

            <PublicCarrierProfile
                key={summary.dot}
                boot={boot}
                sections={{
                    about: <AboutSection page={page} />,
                    faq: page.seo.faq.length > 0 ? <FaqSection page={page} /> : null,
                    nearby: page.nearby.length > 0 ? <NearbySection page={page} /> : null,
                }}
            />

        </div>
    );
}
