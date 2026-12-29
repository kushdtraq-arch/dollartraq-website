"use client";

import { useMemo } from "react";
import CarrierProfile from "./pages/app/carriers/CarrierProfile";
import { setPublicResolver } from "./lib/api";
import { makePublicResolver } from "./pages/public/publicCarrier";

/*
| The broker app's carrier profile, in its public mode, drawn from the masked
| payload the server fetched. Every call a section makes is answered by the
| resolver (see lib/api), so the browser never reaches the DollarTraq API.
*/
/**
 * @param {{ boot: object, sections?: { about?: import("react").ReactNode, faq?: import("react").ReactNode, nearby?: import("react").ReactNode } | null }} props
 *   sections: server-rendered blocks drawn as the profile's last sections.
 */
export default function PublicCarrierProfile({ boot, sections = null }) {
  const resolver = useMemo(() => makePublicResolver(boot), [boot]);

  // Set while rendering, before any section's effect asks for data. Only in
  // the browser: the server renders many carriers at once.
  if (typeof window !== "undefined") setPublicResolver(resolver);

  return <CarrierProfile publicData={boot} publicSections={sections} />;
}
