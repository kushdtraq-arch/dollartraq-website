import { notFound, permanentRedirect } from "next/navigation";

import { carrierPath, findByMc } from "@/lib/carriers";

/* /mc/{number}: the carrier holding that MC docket, at its USDOT page. */
export default async function CarrierByMc({ params }: PageProps<"/mc/[mc]">) {
    const { mc } = await params;
    const found = await findByMc(mc);

    if (!found) notFound();

    permanentRedirect(carrierPath(found.dot, found.slug));
}
