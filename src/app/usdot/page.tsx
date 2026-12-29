import type { Metadata } from "next";
import { redirect } from "next/navigation";

/*
| Look up any carrier by USDOT or MC number. A search lands on the carrier's
| page (/usdot/{dot}/{name}); the MC lookup goes through /mc/{number}.
*/
export const metadata: Metadata = {
    title: { absolute: "Carrier Lookup by USDOT or MC Number | DollarTraq" },
    description:
        "Look up any US motor carrier by USDOT or MC number: operating status and authority, fleet size, inspections, out-of-service rates, crashes and the DT Score.",
    alternates: { canonical: "/usdot" },
};

export default async function CarrierLookup({ searchParams }: PageProps<"/usdot">) {
    const { q, type } = await searchParams;
    const query = (Array.isArray(q) ? q[0] : q || "").trim();
    const kind = Array.isArray(type) ? type[0] : type;
    const digits = query.replace(/\D/g, "");

    if (digits && digits.length <= 8) {
        if (kind === "mc" || /^mc/i.test(query)) redirect(`/mc/${digits}`);
        redirect(`/usdot/${digits}`);
    }

    return (
        <div className="min-h-[70vh] bg-[#F6F7F0] px-[14px] py-[48px] sm:px-[20px]">
            <div className="mx-auto max-w-[720px] rounded-[16px] border border-[#d9e1ee] bg-white px-[22px] py-[30px] shadow-[0_2px_8px_rgba(16,24,40,0.05)] sm:px-[36px] sm:py-[40px]">
                <h1 className="font-display m-0 text-[26px] font-[800] tracking-[-0.02em] text-[#111827] sm:text-[32px]">
                    Look up a carrier
                </h1>
                <p className="m-0 mt-[10px] text-[14px] leading-[1.6] text-[#4b5563]">
                    Enter a USDOT or MC number to see the carrier&apos;s FMCSA record: status, authority, fleet, inspections,
                    crashes and its DT Score.
                </p>

                <form action="/usdot" method="get" className="mt-[24px] flex flex-col gap-[12px] sm:flex-row">
                    <label htmlFor="carrier-q" className="sr-only">
                        USDOT or MC number
                    </label>
                    <select
                        name="type"
                        defaultValue="dot"
                        aria-label="Number type"
                        className="h-[46px] rounded-[10px] border border-[#d9e1ee] bg-white px-[12px] text-[14px] font-[600] text-[#111827]"
                    >
                        <option value="dot">USDOT</option>
                        <option value="mc">MC</option>
                    </select>
                    <input
                        id="carrier-q"
                        name="q"
                        inputMode="numeric"
                        defaultValue={query}
                        placeholder="e.g. 110245"
                        className="h-[46px] w-full rounded-[10px] sm:flex-1 border border-[#d9e1ee] px-[14px] text-[14px] text-[#111827] outline-none focus:border-[#005EA4]"
                    />
                    <button
                        type="submit"
                        className="h-[46px] rounded-[10px] bg-[#005EA4] px-[22px] text-[14px] font-[700] text-white hover:bg-[#004c86]"
                    >
                        Look up
                    </button>
                </form>

                {query && !digits && (
                    <p role="alert" className="m-0 mt-[14px] text-[13px] font-[600] text-[#b91c1c]">
                        Enter the number only, for example 110245 or MC 2835.
                    </p>
                )}
            </div>
        </div>
    );
}
