import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@/carrier-profile/shims/router";
import { apiFetch } from "../../../lib/api";
import { formatDate, formatDateTime } from "../../../lib/dates";

/*
 * "Why this score" for one carrier: what the engine found and what it cost,
 * what the broker has to do, what could not be checked, what came back
 * clean, and how the score has moved. Everything comes from the engine's
 * own answer (carrier.computed.carrier_trust_score.why_this_score and .v3)
 * plus /carrier/{dot}/score-history - nothing is recomputed here.
 *
 * Used as the carrier profile's "Why this score" tab and inside the DT
 * Score details pop-up, so both always say the same thing.
 */

const HOW_IT_WORKS_PATH = "/dt-score/how-it-works";

const SEVERITY_STYLES = {
  Fail: { text: "#fff", bg: "#b91c1c" },
  Review: { text: "#fff", bg: "#e07a1f" },
  Critical: { text: "#fff", bg: "#b91c1c" },
  High: { text: "#fff", bg: "#dc2626" },
  Medium: { text: "#7a4a00", bg: "#f2b632" },
  Low: { text: "#166534", bg: "#bbf7d0" },
};

const FLAG_LABELS = {
  insurance_feed_inconsistency: "Insurance records disagree",
  dual_authority: "Dual authority",
  fatal_crash_24mo: "Fatal crash in 24 months",
  reinstated_after_revocation: "Reinstated after revocation",
  authority_record_missing: "Authority record missing",
  senior_approval_required: "Senior approval required",
};

const humanize = (s) =>
  String(s || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

const flagLabel = (flag) => FLAG_LABELS[flag] || humanize(flag);

function scoreColor(score) {
  const s = Number(score) || 0;
  if (s >= 85) return "#16a34a";
  if (s >= 70) return "#10b981";
  if (s >= 55) return "#d97706";
  if (s >= 19) return "#f97316";
  return "#dc2626";
}

// Engine reason -> plain words: 'Input "Basic percentiles insufficient inspections" was unavailable, so the rule abstained.'
const plainReason = (reason) => {
  const m = String(reason || "").match(/Input "([^"]+)" was unavailable/i);
  return m ? `${m[1].charAt(0).toUpperCase()}${m[1].slice(1).toLowerCase()}` : reason;
};

// Checks that could not run for the same reason read as one row.
const groupByReason = (rows) => {
  const groups = new Map();
  rows.forEach((r) => {
    const key = plainReason(r.reason) || "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r.check);
  });
  return [...groups.entries()].map(([reason, checks]) => ({ reason, checks }));
};

// Zone-less API times are UTC.
const fmtDate = (value, withTime = false) => {
  if (!value) return "";
  const iso = String(value).includes("T") ? value : `${String(value).replace(" ", "T")}Z`;
  return withTime ? formatDateTime(iso, { fallback: "" }) : formatDate(iso, { fallback: "" });
};

function SectionTitle({ children, note }) {
  return (
    <h3 className="m-0 mb-[10px] flex flex-wrap items-baseline gap-x-[8px] text-[14px] font-[800] text-[#111827]">
      {children}
      {note && <span className="text-[12px] font-[500] text-[#94a3b8]">{note}</span>}
    </h3>
  );
}

function Chip({ label, value }) {
  return (
    <span className="inline-flex items-center gap-[5px] rounded-[7px] border border-[#e2e8f0] bg-[#f8fafc] px-[8px] py-[3px] text-[11.5px] text-[#64748b]">
      {label}
      {value !== undefined && value !== null && value !== "" && <b className="font-[800] text-[#111827]">{value}</b>}
    </span>
  );
}

function SeverityPill({ level }) {
  const s = SEVERITY_STYLES[level] || SEVERITY_STYLES.Medium;
  return (
    <span
      className="inline-flex shrink-0 items-center rounded-full px-[10px] py-[3px] text-[11px] font-[800]"
      style={{ color: s.text, background: s.bg }}
    >
      {level}
    </span>
  );
}

function Finding({ finding }) {
  const params = (finding.parameters || []).filter((p) => p.display !== undefined && p.display !== null && p.display !== "");

  return (
    <div className="border-b border-[#eef1f6] px-[16px] py-[14px] last:border-b-0">
      <div className="flex items-start justify-between gap-[12px]">
        <div className="flex min-w-0 items-start gap-[10px]">
          <SeverityPill level={finding.severity} />
          <p className="m-0 text-[14px] font-[700] leading-[1.35] text-[#111827]">{finding.check}</p>
        </div>
        {finding.points != null && (
          <span className="shrink-0 text-[13px] font-[700] text-[#64748b]" style={{ fontFeatureSettings: '"tnum" 1' }}>
            +{Number(finding.points).toLocaleString()}
          </span>
        )}
      </div>
      {params.length > 0 && (
        <div className="mt-[8px] flex flex-wrap gap-[6px]">
          {params.map((p) => <Chip key={p.key} label={p.label} value={p.display} />)}
        </div>
      )}
      {finding.result && params.length === 0 && (
        <p className="m-0 mt-[6px] text-[12px] leading-[1.45] text-[#64748b]">{finding.result}</p>
      )}
    </div>
  );
}

/* Score over time; tap a point to see what a broker saw that day. */
function ScoreHistory({ dot }) {
  const [state, setState] = useState({ dot: null, history: null, failed: false });
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!dot) return undefined;
    const controller = new AbortController();

    apiFetch(`/carrier/${dot}/score-history`, { signal: controller.signal })
      .then((res) => setState({ dot, history: res?.history || [], failed: false }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ dot, history: null, failed: true });
      });

    return () => controller.abort();
  }, [dot]);

  const history = state.dot === dot ? state.history : null;
  const points = useMemo(() => [...(history || [])].reverse(), [history]);   // oldest first
  const picked = points.find((p) => p.id === selected) || null;

  if (state.dot === dot && state.failed) return <p className="m-0 text-[12.5px] text-[#94a3b8]">Score history could not be loaded.</p>;
  if (!history) return <p className="m-0 text-[12.5px] text-[#94a3b8]">Loading…</p>;
  if (points.length === 0) return <p className="m-0 text-[12.5px] text-[#94a3b8]">No recorded changes yet. The first one appears after the next refresh.</p>;

  const W = 600, H = 120, padL = 34, padR = 14, padT = 10, padB = 12;
  const x = (i) => (points.length === 1 ? (padL + W - padR) / 2 : padL + (i * (W - padL - padR)) / (points.length - 1));
  const y = (s) => padT + ((100 - Math.max(0, Math.min(100, Number(s) || 0))) * (H - padT - padB)) / 100;
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.score).toFixed(1)}`).join(" ");
  const first = points[0];
  const last = points[points.length - 1];

  return (
    <div className="rounded-[12px] border border-[#e2e8f0] bg-white px-[16px] py-[14px]">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Score history">
        {[100, 70, 19].map((g) => (
          <g key={g}>
            <line x1={padL} x2={W - padR} y1={y(g)} y2={y(g)} stroke="#eef1f6" strokeDasharray={g === 100 ? "" : "3 4"} />
            <text x={padL - 8} y={y(g) + 4} textAnchor="end" fontSize="11" fill="#94a3b8">{g}</text>
          </g>
        ))}
        <path d={line} fill="none" stroke="#94a3b8" strokeWidth="2" />
        {points.map((p, i) => (
          <g key={p.id} onClick={() => setSelected(p.id === selected ? null : p.id)} style={{ cursor: "pointer" }}>
            <circle cx={x(i)} cy={y(p.score)} r="12" fill="transparent" />
            <circle cx={x(i)} cy={y(p.score)} r={p.id === selected ? 7 : 5} fill={scoreColor(p.score)} stroke="#fff" strokeWidth="2">
              <title>{`${fmtDate(p.created_at)}: ${p.score}`}</title>
            </circle>
          </g>
        ))}
      </svg>

      {picked ? (
        <div className="mt-[10px] rounded-[10px] bg-[#f8fafc] px-[12px] py-[10px]">
          <p className="m-0 text-[12.5px] font-[800] text-[#111827]">
            {fmtDate(picked.created_at, true)}: <span style={{ color: scoreColor(picked.score) }}>{picked.score}</span>
            <span className="font-[500] text-[#64748b]">, {humanize(picked.status)}</span>
            {picked.needs_manual_review && <span className="ml-[6px] text-[11px] font-[800] text-[#b45309]">Needs review</span>}
          </p>
          <p className="m-0 mt-[3px] text-[12px] text-[#64748b]">
            {picked.rules_fired?.length ? `Rules that fired: ${picked.rules_fired.join(", ")}.` : "No rules fired."}
            {picked.flags?.length ? ` Flags: ${picked.flags.map(flagLabel).join(", ")}.` : ""}
            {picked.model_version ? ` Engine ${picked.model_version}.` : ""}
          </p>
        </div>
      ) : (
        <p className="m-0 mt-[8px] text-[12px] text-[#94a3b8]">
          {points.length === 1
            ? `${fmtDate(first.created_at)}: ${first.score}`
            : `${fmtDate(first.created_at)}: ${first.score}, ${fmtDate(last.created_at)}: ${last.score}`}
        </p>
      )}
    </div>
  );
}

export default function WhyThisScore({ carrier, onSeeHowItWorks, showHeader = true }) {
  const navigate = useNavigate();
  const ts = carrier?.computed?.carrier_trust_score || {};
  const why = ts.why_this_score || {};
  const v3 = ts.v3 || {};

  const score = why.score ?? ts.overall_score ?? 0;
  const findings = useMemo(() => why.triggered || [], [why.triggered]);
  const notChecked = why.not_checked || [];
  const passed = useMemo(() => why.passed || [], [why.passed]);
  const counts = why.counts;
  const riskPoints = v3.risk_points ?? findings.reduce((n, f) => n + (parseInt(f.points, 10) || 0), 0);
  const engine = why.model_version || v3.model_version || ts.model_version;
  const needsReview = !!(ts.needs_manual_review ?? v3.needs_manual_review);
  const flags = v3.flags || ts.flags || [];
  const knockout = ts.knockout?.triggered;

  // Areas where every check passed and nothing fired.
  const cleanAreas = useMemo(() => {
    const failing = new Set(findings.map((f) => f.area));
    return [...new Set(passed.map((p) => p.area))].filter((a) => a && !failing.has(a));
  }, [findings, passed]);

  // The engine's eight core inputs: present or missing.
  const inputs = Object.entries(v3.data_confidence_inputs || {});
  const present = inputs.filter(([, ok]) => ok).length;
  const missingInputs = inputs.filter(([, ok]) => !ok).map(([k]) => humanize(k));

  const actions = [
    knockout && { tone: "red", text: "Do not book: a knockout rule failed" },
    !knockout && needsReview && { tone: "orange", text: "Manager review required before booking" },
    why.score_cap && { tone: "amber", text: `Score capped at ${why.score_cap.cap}${why.score_cap.reason ? `: ${why.score_cap.reason}` : ""}` },
    ...flags.map((f) => ({ tone: "amber", text: flagLabel(f) })),
  ].filter(Boolean);

  const toneClass = {
    red: "border-[#fca5a5] bg-[#fef2f2] text-[#b91c1c]",
    orange: "border-[#f5b97a] bg-[#fff7ed] text-[#c2410c]",
    amber: "border-[#fde68a] bg-[#fffbeb] text-[#92400e]",
  };

  const seeHow = onSeeHowItWorks || (() => navigate(HOW_IT_WORKS_PATH));

  if (!ts.why_this_score && !ts.overall_score) {
    return <p className="m-0 py-[24px] text-center text-[13px] text-[#94a3b8]">This carrier has not been scored yet.</p>;
  }

  return (
    <div className="space-y-[22px]">
      {showHeader && (
        <p className="m-0 text-[12.5px] text-[#94a3b8]">
          {[why.grade ? `Grade ${why.grade}` : null, engine ? `engine ${engine}` : null].filter(Boolean).join(", ")}
        </p>
      )}

      {(why.message || why.detail) && (
        <div className="rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] px-[16px] py-[12px]">
          {why.message && <p className="m-0 text-[13.5px] font-[700] text-[#111827]">{why.message}</p>}
          {why.detail && <p className="m-0 mt-[3px] text-[12.5px] leading-[1.5] text-[#64748b]">{why.detail}</p>}
        </div>
      )}

      <section>
        <SectionTitle note={counts?.total ? `${findings.length} of ${counts.total} rules` : null}>Findings</SectionTitle>
        <div className="overflow-hidden rounded-[12px] border border-[#e2e8f0] bg-white">
          {findings.length > 0
            ? findings.map((f, i) => <Finding key={`${f.check}-${i}`} finding={f} />)
            : <p className="m-0 px-[16px] py-[18px] text-[13px] text-[#64748b]">No rule fired for this carrier.</p>}
          <div className="flex items-center justify-between border-t border-[#eef1f6] bg-[#f8fafc] px-[16px] py-[11px] text-[13px]" style={{ fontFeatureSettings: '"tnum" 1' }}>
            <span className="font-[600] text-[#374151]">{Number(riskPoints).toLocaleString()} risk points</span>
            <span className="font-[800] text-[#111827]">score <span style={{ color: scoreColor(score) }}>{score}</span></span>
          </div>
        </div>
      </section>

      {actions.length > 0 && (
        <section>
          <SectionTitle>Action required</SectionTitle>
          <div className="flex flex-wrap gap-[8px]">
            {actions.map((a) => (
              <span key={a.text} className={`inline-flex items-center rounded-full border px-[12px] py-[5px] text-[12.5px] font-[700] ${toneClass[a.tone]}`}>{a.text}</span>
            ))}
          </div>
        </section>
      )}

      {(notChecked.length > 0 || inputs.length > 0) && (
        <section>
          <SectionTitle>What we couldn't verify</SectionTitle>
          <div className="overflow-hidden rounded-[12px] border border-[#e2e8f0] bg-white">
            {groupByReason(notChecked).map((g) => (
              <div key={g.reason} className="border-b border-[#eef1f6] px-[16px] py-[11px]">
                <p className="m-0 text-[13px] font-[600] text-[#111827]">{g.checks.join(", ")}</p>
                {g.reason && <p className="m-0 mt-[2px] text-[12.5px] text-[#64748b]">{g.reason}</p>}
              </div>
            ))}
            {notChecked.length === 0 && (
              <p className="m-0 border-b border-[#eef1f6] px-[16px] py-[11px] text-[13px] text-[#64748b]">Every rule could be checked.</p>
            )}
            {inputs.length > 0 && (
              <div className="px-[16px] py-[11px]">
                <div className="flex items-center gap-[12px]">
                  <span className="shrink-0 text-[12.5px] text-[#64748b]">Data completeness {present} of {inputs.length} sources</span>
                  <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-[#eef1f6]">
                    <div className="h-full rounded-full" style={{ width: `${(present / inputs.length) * 100}%`, background: present === inputs.length ? "#16a34a" : "#f59e0b" }} />
                  </div>
                </div>
                {missingInputs.length > 0 && (
                  <p className="m-0 mt-[6px] text-[12px] text-[#94a3b8]">Missing: {missingInputs.join(", ")}</p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {cleanAreas.length > 0 && (
        <section>
          <SectionTitle>Came back clean</SectionTitle>
          <div className="flex flex-wrap gap-[8px]">
            {cleanAreas.map((a) => (
              <span key={a} className="inline-flex items-center gap-[6px] rounded-full border border-[#bbf7d0] bg-[#f0fdf4] px-[12px] py-[5px] text-[12.5px] font-[600] text-[#166534]">
                <span aria-hidden="true">✓</span>{a}
              </span>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionTitle note="tap a point to see what a broker saw that day">Score history</SectionTitle>
        <ScoreHistory dot={carrier?.dot_number} />
      </section>

      <p className="m-0 border-t border-[#eef1f6] pt-[14px] text-[12.5px] leading-[1.6] text-[#64748b]">
        Federal data behind this score can be disputed with FMCSA through <b className="text-[#374151]">DataQs</b>; corrections flow
        into the next refresh automatically. New to the score?{" "}
        <button type="button" onClick={seeHow} className="cursor-pointer border-none bg-transparent p-0 font-[700] text-[#15803d] underline underline-offset-2">
          See how the DT Trust Score works
        </button>
        .
      </p>
    </div>
  );
}
