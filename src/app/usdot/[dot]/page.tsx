import { notFound, permanentRedirect } from "next/navigation";

import { carrierPath, getCarrier } from "@/lib/carriers";

/* /usdot/{dot} with no name: sent on to the carrier's page. */
export default async function CarrierByDot({ params }: PageProps<"/usdot/[dot]">) {
    const { dot } = await params;
    const page = await getCarrier(dot);

    if (!page) notFound();

    permanentRedirect(carrierPath(page.summary.dot, page.summary.slug));
}
