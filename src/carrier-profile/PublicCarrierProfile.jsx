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
export default function PublicCarrierProfile({ boot }) {
  const resolver = useMemo(() => makePublicResolver(boot), [boot]);

  // Set while rendering, before any section's effect asks for data. Only in
  // the browser: the server renders many carriers at once.
  if (typeof window !== "undefined") setPublicResolver(resolver);

  return <CarrierProfile publicData={boot} />;
}
