/*
| Public carrier pages (/usdot/{dot}/{name}) are built on this server from
| the DollarTraq API. Server only: the key never reaches the browser, and the
| browser never calls the API itself.
*/
import { cache } from "react";

const API = (process.env.PUBLIC_CARRIER_API_URL || "https://brokerapi.dollartraq.com/api/v1/public").replace(/\/+$/, "");
const KEY = process.env.PUBLIC_CARRIER_API_KEY || "";

/** FMCSA's census updates daily; so do the pages. */
export const CARRIER_REVALIDATE = 86400;

export interface CarrierSummary {
    dot: string;
    name: string;
    dba: string | null;
    slug: string;
    docket: string | null;
    mc: string | null;
    status: "Active" | "Inactive" | null;
    added: string | null;
    years_active: number | null;
    operation: string | null;
    hazmat: boolean;
    entity: string | null;
    authority: Record<string, boolean>;
    carries: string[];
    city: string | null;
    state: string | null;
    zip: string | null;
    country: string | null;
    mcs150_date: string | null;
    mileage: number | null;
    mileage_year: number | null;
    fleet: {
        power_units: number | null;
        drivers: number | null;
        cdl_drivers: number | null;
        trucks: number | null;
        tractors: number | null;
        trailers: number | null;
    };
    cargo: string[];
    safety_rating: string | null;
    safety_rating_date: string | null;
    inspections: {
        total: number;
        driver_oos_pct: number | null;
        vehicle_oos_pct: number | null;
    } | null;
    crashes: { total: number; fatal: number; injury: number; tow: number };
    oos_orders: unknown;
    updated: string | null;
}

export interface NearbyCarrier {
    dot: string;
    name: string;
    slug: string;
    city: string | null;
    state: string | null;
    power_units: number | null;
}

export interface CarrierPage {
    success: boolean;
    canonical: string;
    indexable: boolean;
    summary: CarrierSummary;
    seo: {
        title: string;
        description: string;
        faq: { q: string; a: string }[];
        json_ld: Record<string, unknown>[];
    };
    nearby: NearbyCarrier[];
    carrier: Record<string, unknown>;
    compliance: Record<string, unknown> | null;
    associations: Record<string, unknown> | null;
    equipment: Record<string, unknown> | null;
    /** How many reliability / risk factors the carrier has (no labels). */
    risk?: { strengths: number; weaknesses: number } | null;
}

export const isDot = (value: string) => /^\d{1,8}$/.test(value);

const DATA_VERSION = 3;

async function get<T>(path: string): Promise<T | null> {
    if (!KEY) {
        throw new Error("PUBLIC_CARRIER_API_KEY is not set");
    }

    // Vercel keeps fetched data across deploys; bump this when the API's
    // payload changes so pages stop drawing from the old shape.
    const res = await fetch(`${API}${path}${path.includes("?") ? "&" : "?"}v=${DATA_VERSION}`, {
        headers: { Accept: "application/json", "X-Public-Carrier-Key": KEY },
        next: { revalidate: CARRIER_REVALIDATE, tags: ["carriers"] },
    });

    if (res.status === 404) return null;
    // Anything else is an outage, not a missing carrier: throwing keeps the
    // last good page in the cache instead of caching an error or a 404.
    if (!res.ok) throw new Error(`Carrier API answered ${res.status} for ${path}`);

    return (await res.json()) as T;
}

export const getCarrier = cache(async (dot: string) => (isDot(dot) ? get<CarrierPage>(`/carriers/${dot}`) : null));

export const getCarrierHistory = (dot: string) => (isDot(dot) ? get<Record<string, unknown>>(`/carriers/${dot}/safety-history`) : null);

export async function findByMc(mc: string) {
    const digits = mc.replace(/\D/g, "");
    if (!digits || digits.length > 8) return null;
    return get<{ dot: string; slug: string }>(`/carriers/by-mc/${digits}`);
}

export const getSitemapCount = () => get<{ count: number }>("/carrier-sitemaps");

export const getSitemapPage = (page: number) =>
    get<{ entries: { dot: string; slug: string; updated: string | null }[] }>(`/carrier-sitemaps/${page}`);

export const carrierPath = (dot: string, slug: string) => `/usdot/${dot}/${slug}`;
