import { API_BASE } from "../../lib/api";

/*
| Placeholders for the locked sections of the public carrier page. The server
| sends only counts for these (how many companies share an address, how many
| VINs are shared...), so the rows the sections draw - blurred - are made up
| here. None of it is any carrier's data.
*/

const NAMES = [
  "NORTHLINE FREIGHT GROUP LLC", "REDWATER LOGISTICS INC", "BLUEGATE TRANSPORT CO",
  "SUMMIT RIDGE CARRIERS LLC", "IRONBRIDGE HAULING INC", "CLEARPATH FREIGHTWAYS LLC",
  "MERIDIAN LINE TRUCKING", "OAKHOLLOW EXPRESS INC",
];

const MATCH_TYPES = {
  Address: "PHYSICAL ADDRESS",
  Email: "EMAIL",
  Phone: "PHONE",
  Fax: "FAX",
  Name: "LEGAL NAME",
};

function fakeCompany(i) {
  return {
    dot_number: String(3100000 + i * 7919),
    legal_name: NAMES[i % NAMES.length],
    dba_name: null,
    telephone: `(555) 01${i % 10}-${String(2290 + i * 37).slice(-4)}`,
    fax: null,
    email_address: `dispatch${i + 1}@example.com`,
    physical_address: `${1400 + i * 12} Commerce Blvd, Springfield, ST 00000`,
    mailing_address: null,
    annual_mileage: String(120000 + i * 15500),
    mc_number: `MC${900000 + i * 311}`,
    duns_number: null,
    fleet_size: String(4 + (i % 9)),
  };
}

function fakeValue(type, i) {
  switch (type) {
    case "EMAIL": return `dispatch${i + 1}@example.com`;
    case "PHONE": return `(555) 014-${String(2290 + i).slice(-4)}`;
    case "FAX": return `(555) 019-${String(8812 + i).slice(-4)}`;
    case "LEGAL NAME": return "SAMPLE TRANSPORT LLC";
    default: return "1400 Commerce Blvd, Springfield, ST 00000";
  }
}

/**
 * Rows for CompanyAssociationsView: as many companies as really share
 * details, with each filter's count right, so the tabs show true numbers.
 */
export function fakeAssociationRows(counts) {
  const total = Math.min(200, counts?.total || 0);
  if (!total) return [];

  const rows = [];
  let cursor = 0;

  Object.entries(MATCH_TYPES).forEach(function ([group, matchType]) {
    const n = Math.min(total, counts?.groups?.[group] || 0);
    for (let k = 0; k < n; k++) {
      const i = cursor % total;
      cursor += 1;
      rows.push({ ...fakeCompany(i), match_type: matchType, matched_value: fakeValue(matchType, i) });
    }
  });

  return rows;
}

/** Rows for EquipmentInsightsView: the real number of carriers and shared VINs. */
export function fakeVinRows(counts) {
  const carriers = Math.min(50, counts?.carriers || 0);
  const vins = Math.min(200, counts?.vins || 0);
  if (!carriers || !vins) return [];

  const rows = [];
  for (let v = 0; v < vins; v++) {
    const i = v % carriers;
    rows.push({
      ...fakeCompany(i),
      match_type: "VIN",
      matched_vin: `1XKYD49X${String(100000000 + v * 7771).slice(-9)}`,
    });
  }
  return rows;
}

const SAMPLE_STRENGTHS = [
  "Sample reliability check passed", "Sample registration check passed", "Sample filing check passed",
  "Sample safety check passed", "Sample contact check passed", "Sample history check passed",
];
const SAMPLE_WEAKNESSES = [
  "Sample risk check flagged", "Sample authority check flagged", "Sample insurance check flagged",
  "Sample inspection check flagged",
];

/**
 * Rows for the locked Risk Factors card: as many as the carrier really has
 * (the API sends the counts), none of them its real factors.
 */
function fakeRisk(counts) {
  if (!counts) return FAKE_RISK;
  const rows = (n, labels, extra) =>
    Array.from({ length: Math.min(40, n || 0) }, (_, i) => ({ key: `sample_${i}`, label: labels[i % labels.length], category: "Sample", ...extra }));
  return {
    strengths: rows(counts.strengths, SAMPLE_STRENGTHS, {}),
    weaknesses: rows(counts.weaknesses, SAMPLE_WEAKNESSES, { severity: "warning" }),
  };
}

/** A made-up FMCSA change log for the locked Contact History tab. */
function fakeContactHistory() {
  const groups = ["address", "phone", "email", "name", "contact", "address"];
  const entries = groups.map((group, i) => ({
    group,
    field: { address: "Physical Address", phone: "Telephone", email: "Email Address", name: "Legal Name", contact: "Company Rep" }[group],
    old_value: "Sample previous value",
    new_value: "Sample new value",
    changed_at: `2025-0${(i % 9) + 1}-1${i}`,
    changed_at_iso: `2025-0${(i % 9) + 1}-1${i}`,
    changed_by: "FMCSA",
    category: "Sample",
  }));
  const summary = {};
  for (const e of entries) {
    summary[e.group] = { count: (summary[e.group]?.count || 0) + 1, last_changed_at: e.changed_at_iso };
  }
  return { entries, summary, contact_changes: entries.length, last_changed_at: entries[0].changed_at_iso };
}

const FAKE_RISK = {
  strengths: [
    { key: "authority_age", label: "Operating authority held for several years", category: "Authority" },
    { key: "insurance", label: "Insurance on file continuously", category: "Insurance" },
    { key: "oos", label: "Out-of-service rate below the national average", category: "Safety" },
  ],
  weaknesses: [
    { key: "address", label: "Address shared with other carriers", category: "Identity", severity: "warning" },
    { key: "phone", label: "Phone number changed recently", category: "Identity", severity: "info" },
    { key: "vin", label: "Vehicles also inspected under another USDOT", category: "Equipment", severity: "warning" },
  ],
};

/**
 * Answers the profile's API calls from the public payload. Returning
 * undefined refuses the call (see setPublicResolver in lib/api).
 */
export function makePublicResolver(boot) {
  const dot = String(boot.dot);
  let history = null;

  return function resolve(path) {
    const bare = path.split("?")[0];

    if (bare === `/carrier/detail/${dot}`) return Promise.resolve({ success: true, data: boot.carrier });
    if (bare === `/carrier/${dot}/safety-history`) {
      history = history || fetch(`${API_BASE}/public/carriers/${dot}/safety-history`, { headers: { Accept: "application/json" } })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Safety history unavailable"))));
      return history;
    }
    if (bare === "/carrier-compliance/check") return Promise.resolve({ success: true, data: boot.compliance || null });
    if (bare === "/carrier-connect") return Promise.resolve({ success: true, data: { requests: [] } });
    if (bare === "/blocked") return Promise.resolve({ success: true, data: [] });
    if (bare === `/carriers/${dot}/risk`) return Promise.resolve({ success: true, data: fakeRisk(boot.risk) });
    if (bare === `/carriers/${dot}/contact-history`) return Promise.resolve({ success: true, data: fakeContactHistory() });
    if (bare === `/carriers/${dot}/associations`) {
      const rows = fakeAssociationRows(boot.associations);
      return Promise.resolve({ success: true, count: rows.length, data: rows });
    }
    if (bare === `/carrier/${dot}/vin-association`) {
      const rows = fakeVinRows(boot.equipment);
      return Promise.resolve({ success: true, count: rows.length, data: rows });
    }
    if (bare === "/carrier-reports") return Promise.resolve({ success: true, data: [] });
    if (bare === "/ocr-data") return Promise.resolve({ success: true, data: null, coiDocument: null });
    if (bare === `/carriers/${dot}/insurance-request`) return Promise.resolve({ success: true, data: null });
    if (bare === `/carrier/${dot}/score-history`) return Promise.resolve({ history: [] });

    return undefined;
  };
}

/** The masked payload: inline in the page when the server sent it, else fetched. */
export function loadPublicCarrier(dot) {
  const boot = typeof window !== "undefined" ? window.__PUBLIC_CARRIER__ : null;
  if (boot && String(boot.dot) === String(dot) && boot.carrier) {
    return Promise.resolve(boot);
  }

  return fetch(`${API_BASE}/public/carriers/${dot}`, { headers: { Accept: "application/json" } })
    .then(function (res) {
      if (res.status === 404) throw new Error("No carrier has this USDOT number.");
      if (!res.ok) throw new Error("This carrier's profile could not be loaded. Try again in a moment.");
      return res.json();
    })
    .then((json) => ({ ...json, dot: String(dot) }));
}

/*
| Stand-ins for the sections the public page locks and the API no longer
| sends: insurance, and Fleet Details' vehicles and fleet ages. They exist
| only to be drawn under the blur.
*/
const FAKE_FILINGS = [
  { id: "p1", name_company: "SAMPLE MUTUAL INSURANCE CO", policy_no: "POL-000000", ins_type_desc: "BIPD/Primary", min_cov_amount: 1000000, max_cov_amount: 1000000, effective_date: "2025-01-01" },
  { id: "p2", name_company: "EXAMPLE CASUALTY GROUP", policy_no: "POL-000001", ins_type_desc: "Cargo", min_cov_amount: 100000, max_cov_amount: 100000, effective_date: "2025-01-01" },
  { id: "p3", name_company: "PLACEHOLDER SURETY LLC", policy_no: "BND-000002", ins_type_desc: "Surety", min_cov_amount: 75000, max_cov_amount: 75000, effective_date: "2024-06-01" },
];

export const FAKE_INSURANCE = {
  insurance_filings: FAKE_FILINGS,
  insurance_filings_history: FAKE_FILINGS,
  insurance_summary: { bipd_coverage_total_amount: 1000000, cargo_insurance_total_amount: 100000, bond_total_amount: 75000 },
};

const FAKE_UNITS = ["TRUCK TRACTOR", "SEMI-TRAILER", "TRUCK TRACTOR", "SEMI-TRAILER", "STRAIGHT TRUCK", "TRUCK TRACTOR"];
const FAKE_MAKES = ["FREIGHTLINER", "UTILITY", "KENWORTH", "WABASH", "INTERNATIONAL", "VOLVO"];

export const FAKE_FLEET = {
  fleet_age: { avg_power_age: 5.2, avg_trailer_age: 7.8, power_units: 18, trailers: 22 },
  observed_last_120_days: { percentage: 62 },
  inspections: Array.from({ length: 12 }, (_, i) => ({
    insp_level_id: (i % 3) + 1,
    unit_type_desc: FAKE_UNITS[i % FAKE_UNITS.length],
    unit_type_desc2: "",
    unit_make: FAKE_MAKES[i % FAKE_MAKES.length],
    vin: `1XKYD49X${String(100000000 + i * 7771).slice(-9)}`,
    vin_decoded: { model_year: 2016 + (i % 8), model: "SAMPLE" },
    insp_date: `2026-0${(i % 9) + 1}-1${i % 9}`,
    report_state: "ST",
  })),
};

/**
 * A carrier whose "Why this score" has made-up findings, drawn under the
 * blur on the public page. The API sends no real reasons.
 */
export function fakeWhyCarrier(score) {
  return {
    computed: {
      carrier_trust_score: {
        overall_score: score,
        why_this_score: {
          score,
          triggered: [
            { check: "Address shared with other carriers", area: "identity", severity: "High", points: 12, result: "Sample finding shown to members." },
            { check: "Phone number changed recently", area: "identity", severity: "Medium", points: 6, result: "Sample finding shown to members." },
            { check: "Vehicle out-of-service rate above average", area: "safety", severity: "Medium", points: 5, result: "Sample finding shown to members." },
            { check: "Insurance filing gap on record", area: "insurance", severity: "Low", points: 3, result: "Sample finding shown to members." },
          ],
        },
      },
    },
  };
}
