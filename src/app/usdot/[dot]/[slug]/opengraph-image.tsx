import { ImageResponse } from "next/og";

import { getCarrier } from "@/lib/carriers";

/*
| The picture shown when a carrier page is shared (LinkedIn, Slack, X,
| WhatsApp, iMessage): the carrier's name and public FMCSA facts on the
| broker app's blue. Only what the page itself shows; no locked data.
*/
export const alt = "Carrier profile on DollarTraq";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ dot: string; slug: string }> }) {
    const { dot } = await params;
    const page = await getCarrier(dot);
    const c = page?.summary;

    const place = c ? [c.city, c.state].filter(Boolean).join(", ") : "";
    const facts: [string, string][] = c
        ? ([
              ["USDOT", c.dot],
              ["MC", c.docket || "None"],
              ["Status", c.status || "Unknown"],
              ["Power units", c.fleet?.power_units != null ? c.fleet.power_units.toLocaleString("en-US") : "NA"],
          ] as [string, string][])
        : [];

    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    padding: "64px 72px",
                    background: "linear-gradient(135deg, #1e4fd8 0%, #2a3fb8 100%)",
                    color: "white",
                    fontFamily: "sans-serif",
                }}
            >
                <div style={{ display: "flex", fontSize: 30, fontWeight: 700, opacity: 0.9 }}>DollarTraq · Carrier profile</div>

                <div style={{ display: "flex", flexDirection: "column" }}>
                    {c?.dba ? (
                        <div style={{ display: "flex", fontSize: 26, opacity: 0.75, marginBottom: 10 }}>DBA: {c.dba}</div>
                    ) : null}
                    <div style={{ display: "flex", fontSize: c && c.name.length > 32 ? 58 : 72, fontWeight: 800, lineHeight: 1.05 }}>
                        {c?.name || "Carrier not found"}
                    </div>
                    {place ? <div style={{ display: "flex", fontSize: 32, opacity: 0.85, marginTop: 16 }}>{place}</div> : null}
                </div>

                <div style={{ display: "flex", gap: 20 }}>
                    {facts.map(([label, value]) => (
                        <div
                            key={label}
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                background: "white",
                                color: "#0f172a",
                                borderRadius: 16,
                                padding: "18px 26px",
                                minWidth: 200,
                            }}
                        >
                            <div style={{ display: "flex", fontSize: 20, color: "#94a3b8", fontWeight: 700 }}>{label.toUpperCase()}</div>
                            <div style={{ display: "flex", fontSize: 34, fontWeight: 800, color: "#2563eb", marginTop: 6 }}>{value}</div>
                        </div>
                    ))}
                </div>
            </div>
        ),
        size,
    );
}
