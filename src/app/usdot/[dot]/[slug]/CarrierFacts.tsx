import Link from "next/link";

import type { CarrierPage } from "@/lib/carriers";
import { carrierPath } from "@/lib/carriers";

/*
| The carrier's public record as plain text under the profile: one sentence
| that answers "who is this carrier", the key facts, the FAQ and nearby
| carriers. All of it is in the server's HTML, which is what search engines
| and AI assistants (which do not run JavaScript) read and quote.
*/

const number = (n: number | null | undefined) => (n === null || n === undefined ? null : n.toLocaleString("en-US"));

const usDate = (iso: string | null | undefined) => {
    if (!iso) return null;
    const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
    return Number.isNaN(d.getTime())
        ? null
        : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
};

const pct = (v: number | null | undefined) => (v === null || v === undefined ? null : `${v}%`);

function Card({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="rounded-[16px] border border-[#d9e1ee] bg-white px-[18px] py-[22px] shadow-[0_2px_8px_rgba(16,24,40,0.05)] sm:px-[24px] sm:py-[26px] xl:px-[30px]">
            <h2 className="m-0 mb-[18px] text-[16px] font-[700] text-[#1f2937] sm:text-[17px] xl:text-[18px]">{title}</h2>
            {children}
        </section>
    );
}

export default function CarrierFacts({ page }: { page: CarrierPage }) {
    const { summary: c, seo, nearby } = page;

    const place = [c.city, c.state].filter(Boolean).join(", ");
    const authorities = Object.entries(c.authority || {})
        .filter(([, on]) => on)
        .map(([name]) => name);

    const facts: [string, string | null][] = [
        ["USDOT number", c.dot],
        ["MC / docket number", c.docket],
        ["Status", c.status],
        ["Operating authority", authorities.length ? authorities.join(", ") : c.docket ? "None active" : null],
        ["Operation", c.operation],
        ["Carries", c.carries?.length ? c.carries.join(", ") : null],
        ["Entity type", c.entity],
        ["Location", place ? [place, c.zip].filter(Boolean).join(" ") : null],
        ["Power units", number(c.fleet?.power_units)],
        ["Drivers", number(c.fleet?.drivers)],
        ["Hazmat", c.hazmat ? "Yes" : "No"],
        ["Cargo", c.cargo?.length ? c.cargo.join(", ") : null],
        ["Safety rating", c.safety_rating ? [c.safety_rating, usDate(c.safety_rating_date)].filter(Boolean).join(", ") : "Not rated"],
        ["Inspections (24 months)", number(c.inspections?.total ?? null)],
        ["Driver out-of-service rate", pct(c.inspections?.driver_oos_pct)],
        ["Vehicle out-of-service rate", pct(c.inspections?.vehicle_oos_pct)],
        ["Crashes (24 months)", c.crashes ? `${number(c.crashes.total)} (${c.crashes.fatal} fatal, ${c.crashes.injury} injury, ${c.crashes.tow} tow-away)` : null],
        ["Registered with FMCSA", usDate(c.added)],
        ["Latest MCS-150 filing", usDate(c.mcs150_date)],
        ["Annual mileage", c.mileage ? `${number(c.mileage)}${c.mileage_year ? ` (${c.mileage_year})` : ""}` : null],
    ];

    return (
        <div className="mx-auto max-w-[1600px] space-y-[24px] px-[14px] pb-[40px] sm:px-[20px] xl:px-[32px]">
            <Card title={`About ${c.name}`}>
                <p className="m-0 max-w-[880px] text-[14px] leading-[1.65] text-[#374151]">{seo.description}</p>

                <dl className="m-0 mt-[22px] grid grid-cols-1 gap-x-[30px] gap-y-[16px] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {facts
                        .filter(([, value]) => value)
                        .map(([label, value]) => (
                            <div key={label} className="border-b border-[#f1f5f9] pb-[10px]">
                                <dt className="text-[12px] font-[600] text-[#64748b]">{label}</dt>
                                <dd className="m-0 mt-[4px] text-[14px] font-[600] text-[#111827]">{value}</dd>
                            </div>
                        ))}
                </dl>

                <p className="m-0 mt-[18px] text-[12px] text-[#64748b]">
                    Source: FMCSA census, licensing and safety (SMS) data
                    {c.updated ? <>, last updated {usDate(c.updated)}</> : null}.
                </p>
            </Card>

            {seo.faq.length > 0 && (
                <Card title={`Questions about ${c.name}`}>
                    <div className="divide-y divide-[#f1f5f9]">
                        {seo.faq.map((item) => (
                            <div key={item.q} className="py-[14px] first:pt-0 last:pb-0">
                                <h3 className="m-0 text-[14px] font-[700] text-[#111827]">{item.q}</h3>
                                <p className="m-0 mt-[6px] text-[14px] leading-[1.6] text-[#374151]">{item.a}</p>
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            {nearby.length > 0 && (
                <Card title={place ? `Other carriers in ${place}` : "Other carriers nearby"}>
                    <ul className="m-0 grid list-none grid-cols-1 gap-[10px] p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {nearby.map((n) => (
                            <li key={n.dot}>
                                <Link
                                    href={carrierPath(n.dot, n.slug)}
                                    className="block rounded-[12px] border border-[#e5eaf2] px-[14px] py-[12px] no-underline transition-colors hover:border-[#005EA4] hover:bg-[#f5f9fd]"
                                >
                                    <span className="block text-[13px] font-[700] text-[#111827]">{n.name}</span>
                                    <span className="mt-[2px] block text-[12px] text-[#64748b]">
                                        USDOT {n.dot}
                                        {n.power_units ? `, ${number(n.power_units)} power units` : ""}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </Card>
            )}
        </div>
    );
}
