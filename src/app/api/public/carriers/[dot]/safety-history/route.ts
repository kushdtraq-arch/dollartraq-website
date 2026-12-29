import { NextResponse } from "next/server";

import { CARRIER_REVALIDATE, getCarrierHistory, isDot } from "@/lib/carriers";

/*
| The inspection, violation and crash lists of a public carrier page, which
| its Safety Intelligence Console loads after the page. Fetched from the
| DollarTraq API with the server's key, already masked there.
*/
export const revalidate = 86400;

export async function GET(_request: Request, ctx: RouteContext<"/api/public/carriers/[dot]/safety-history">) {
    const { dot } = await ctx.params;

    if (!isDot(dot)) {
        return NextResponse.json({ success: false }, { status: 404 });
    }

    try {
        const history = await getCarrierHistory(dot);
        if (!history) return NextResponse.json({ success: false }, { status: 404 });

        return NextResponse.json(history, {
            headers: { "Cache-Control": `public, s-maxage=${CARRIER_REVALIDATE}, stale-while-revalidate=${CARRIER_REVALIDATE}` },
        });
    } catch {
        return NextResponse.json({ success: false }, { status: 502 });
    }
}
