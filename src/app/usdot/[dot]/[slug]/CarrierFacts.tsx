import Link from "next/link";
import ArticleOutlined from "@mui/icons-material/ArticleOutlined";
import FactCheckOutlined from "@mui/icons-material/FactCheckOutlined";
import HelpOutline from "@mui/icons-material/HelpOutlined";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";

import type { CarrierPage } from "@/lib/carriers";
import { carrierPath } from "@/lib/carriers";

/*
| The carrier's public record as plain text, as the last sections of the
| profile: one sentence that answers "who is this carrier", the key facts, the
| FAQ and nearby carriers. Drawn in the broker app's section style (see
| CompanySnapShot). Server components, so all of it is in the HTML, which is
| what search engines and AI assistants (which do not run JavaScript) read.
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

/** A profile section: green dot, title, note; the same markup as the app's. */
function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
    return (
        <div className="space-y-[20px] rounded-[16px] bg-[#fbfbfc] p-[14px] sm:p-[24px] lg:space-y-[24px]">
            <div>
                <div className="mt-2 flex items-center gap-2">
                    <div className="h-[6px] w-[6px] shrink-0 rounded-full bg-[#22c55e]" />
                    <h2 className="text-[13px] font-[800] uppercase tracking-[0.8px] text-[#111827]">{title}</h2>
                </div>
                <p className="mt-[8px] max-w-[920px] text-[9px] leading-[15px] text-[#7c8aa0]">{note}</p>
            </div>
            {children}
        </div>
    );
}

/** A white card inside a section, with an icon header (as Authority Status). */
function Panel({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
    return (
        <div className="overflow-hidden rounded-[12px] border border-[#e2e8f0] bg-white">
            <div className="flex items-center gap-[10px] border-b border-[#f1f5f9] px-[14px] py-[16px] sm:px-[24px] sm:py-[18px]">
                <div className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-[6px] border border-[#e2e8f0] bg-[#eff6ff] text-[#2563eb]">
                    {icon}
                </div>
                <h3 className="text-[12px] font-[800] uppercase tracking-wider text-[#1e293b]">{title}</h3>
            </div>
            <div className="p-[14px] sm:p-[24px]">{children}</div>
        </div>
    );
}

const iconSx = { fontSize: 16 };

export function AboutSection({ page }: { page: CarrierPage }) {
    const { summary: c, seo } = page;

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
        <Section
            title={`About ${c.name}`}
            note={`Source: FMCSA census, licensing and safety (SMS) data${c.updated ? `, last updated ${usDate(c.updated)}` : ""}.`}
        >
            <Panel icon={<ArticleOutlined sx={iconSx} />} title="Carrier overview">
                <p className="m-0 max-w-[880px] text-[12px] leading-[20px] text-[#475569]">{seo.description}</p>
            </Panel>

            <Panel icon={<FactCheckOutlined sx={iconSx} />} title="Key facts">
                <dl className="m-0 grid grid-cols-2 gap-[12px] sm:gap-[16px] lg:grid-cols-4">
                    {facts
                        .filter(([, value]) => value)
                        .map(([label, value]) => (
                            <div key={label} className="rounded-[10px] bg-[#eff6ff] p-[14px] sm:p-[16px]">
                                <dt className="text-[9px] font-[700] uppercase tracking-wider text-[#94a3b8]">{label}</dt>
                                <dd className="m-0 mt-[12px] break-words text-[14px] font-[800] text-[#2563eb]">{value}</dd>
                            </div>
                        ))}
                </dl>
            </Panel>
        </Section>
    );
}

export function FaqSection({ page }: { page: CarrierPage }) {
    const { summary: c, seo } = page;

    return (
        <Section title={`Questions about ${c.name}`} note="Answers from the carrier's FMCSA record.">
            <Panel icon={<HelpOutline sx={iconSx} />} title="Frequently asked">
                <div className="divide-y divide-[#f1f5f9]">
                    {seo.faq.map((item) => (
                        <div key={item.q} className="py-[14px] first:pt-0 last:pb-0">
                            <h3 className="m-0 text-[12px] font-[800] text-[#0f172a]">{item.q}</h3>
                            <p className="m-0 mt-[6px] text-[12px] leading-[20px] text-[#475569]">{item.a}</p>
                        </div>
                    ))}
                </div>
            </Panel>
        </Section>
    );
}

export function NearbySection({ page }: { page: CarrierPage }) {
    const { summary: c, nearby } = page;
    const place = [c.city, c.state].filter(Boolean).join(", ");

    return (
        <Section
            title={place ? `Other carriers in ${place}` : "Other carriers nearby"}
            note="Active carriers registered in the same city, largest fleets first."
        >
            <Panel icon={<PlaceOutlined sx={iconSx} />} title="Nearby carriers">
                <ul className="m-0 grid list-none grid-cols-1 gap-[10px] p-0 sm:grid-cols-2 lg:grid-cols-3">
                    {nearby.map((n) => (
                        <li key={n.dot}>
                            <Link
                                href={carrierPath(n.dot, n.slug)}
                                className="block h-full rounded-[10px] border border-[#f1f5f9] bg-[#f8fafc] p-[14px] no-underline transition-colors hover:border-[#bfdbfe] hover:bg-[#eff6ff]"
                            >
                                <span className="block text-[12px] font-[800] text-[#0f172a]">{n.name}</span>
                                <span className="mt-[4px] block text-[11px] font-[600] text-[#64748b]">
                                    USDOT {n.dot}
                                    {n.power_units ? `, ${number(n.power_units)} power units` : ""}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </Panel>
        </Section>
    );
}
