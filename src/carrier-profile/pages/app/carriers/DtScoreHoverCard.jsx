import React, { useState, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "@/carrier-profile/shims/router";
import WhyThisScore from "./WhyThisScore";
import LockedArea from "../../../profileComponents/LockedArea";
import { fakeWhyCarrier } from "../../public/publicCarrier";

// Plain-language names for the engine's flags (DtTrustScoreV3 $g['flags']).
const FLAG_LABELS = {
  insurance_feed_inconsistency: "Insurance records disagree",
  dual_authority: "Dual authority",
  fatal_crash_24mo: "Fatal crash in 24 months",
  reinstated_after_revocation: "Reinstated after revocation",
  authority_record_missing: "Authority record missing",
  senior_approval_required: "Senior approval required",
};

function flagLabel(flag) {
  return (
    FLAG_LABELS[flag] ||
    String(flag)
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

function scoreFlags(trustScore) {
  return {
    needsReview: !!(trustScore?.needs_manual_review ?? trustScore?.v3?.needs_manual_review),
    flags: trustScore?.v3?.flags || trustScore?.flags || [],
  };
}

/**
 * Review badge and flag chips for a carrier's DT score, so a flagged 83 never
 * reads the same as a clean one. Renders nothing for a clean score.
 */
const noSubscribe = () => () => {};

export function DtScoreFlags({ carrier }) {
  const { needsReview, flags } = scoreFlags(carrier?.computed?.carrier_trust_score);
  // Public page: the API sends how many flags there are, not what they say.
  const lockedFlags = flags.length === 0 ? Number(carrier?.computed?.carrier_trust_score?.flag_count) || 0 : 0;
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);

  if (!needsReview && flags.length === 0 && lockedFlags === 0) return null;

  return (
    <div className="mt-[6px] flex max-w-[260px] flex-wrap items-center gap-[4px]">
      {needsReview && (
        <span
          title="The engine flagged this carrier for manual review. Check the details before booking."
          className="inline-flex items-center gap-[4px] rounded-full border border-[#f2b632] bg-[#fff4e0] px-[8px] py-[2px] text-[10px] font-[800] uppercase tracking-tight text-[#7a4a00]"
        >
          <span className="inline-block h-[6px] w-[6px] rounded-full bg-[#e07a1f]" />
          Needs review
        </span>
      )}
      {inBrowser && Array.from({ length: lockedFlags }, (_, i) => (
        <span
          key={`locked-${i}`}
          aria-hidden="true"
          data-nosnippet=""
          className="pointer-events-none select-none rounded-full border border-[#e4e7ec] bg-white px-[8px] py-[2px] text-[10px] font-[700] text-[#475467] blur-[3px]"
        >
          {["Sample flag", "Members only"][i % 2]}
        </span>
      ))}
      {flags.map((flag) => (
        <span
          key={flag}
          className="rounded-full border border-[#e4e7ec] bg-white px-[8px] py-[2px] text-[10px] font-[700] text-[#475467]"
        >
          {flagLabel(flag)}
        </span>
      ))}
    </div>
  );
}

const SCORE_STATUS_BANDS = [
  { min: 85, bg: "#16a34a" },
  { min: 70, bg: "#10b981" },
  { min: 55, bg: "#fbbf24" },
  { min: 19, bg: "#f97316" },
  { min: 0, bg: "#dc2626" },
];

function fallbackScoreColor(score) {
  const s = Number(score) || 0;
  return (
    SCORE_STATUS_BANDS.find((band) => s >= band.min)?.bg ||
    SCORE_STATUS_BANDS[SCORE_STATUS_BANDS.length - 1].bg
  );
}

// "good_to_go" -> "Good To Go"
function formatVerdict(verdict) {
  if (!verdict) return "";
  return verdict
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function ScoreStatusPill({ label, color }) {
  if (!label) return null;

  return (
    <span
      className="mt-[8px] inline-flex w-fit shrink-0 items-center rounded-full px-[14px] py-[6px] text-[13px] font-[800] tracking-tight text-white"
      style={{ background: color }}
    >
      {label}
    </span>
  );
}

const HOW_IT_WORKS_PATH = "/dt-score/how-it-works";

export default function DtScoreHoverCard({ carrier, score, onSeeHowItWorks, locked = false, children }) {
  const navigate = useNavigate();

  const handleSeeHowItWorks =
    onSeeHowItWorks || (() => navigate(HOW_IT_WORKS_PATH));

  const [showIcon, setShowIcon] = useState(false);
  const [open, setOpen] = useState(false);
  const iconCloseTimer = useRef(null);

  const trustScore = carrier?.computed?.carrier_trust_score;
  const whyThisScore = trustScore?.why_this_score;

  const resolvedScore = score ?? whyThisScore?.score ?? trustScore?.overall_score ?? 0;

  const scoreColor = whyThisScore?.color || fallbackScoreColor(resolvedScore);

  const grade = whyThisScore?.grade || trustScore?.grade;
  const verdictLabel = formatVerdict(whyThisScore?.verdict);

  const engineVersion = whyThisScore?.model_version || trustScore?.model_version;


  function handleTriggerEnter() {
    if (iconCloseTimer.current) clearTimeout(iconCloseTimer.current);
    setShowIcon(true);
  }

  function handleTriggerLeave() {
    if (open) return;
    iconCloseTimer.current = setTimeout(() => setShowIcon(false), 150);
  }

  function handleIconClick() {
    setOpen((v) => !v);
  }

  function closeCard() {
    setOpen(false);
    setShowIcon(false);
  }

  React.useEffect(() => {
    if (!open) return;

    function handleKeyDown(e) {
      if (e.key === "Escape") closeCard();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  React.useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <div
      className="relative inline-flex items-center"
      onMouseEnter={handleTriggerEnter}
      onMouseLeave={handleTriggerLeave}
    >
      {children}

      <button
        type="button"
        aria-label="View DT Score breakdown"
        onClick={handleIconClick}
        tabIndex={showIcon || open ? 0 : -1}
        className={`ml-[8px] inline-flex shrink-0 items-center gap-[3px] rounded-full border border-[#c7d9f5] bg-[#eef4ff] px-[10px] py-[4px] text-[10.5px] font-[800] uppercase tracking-tight text-[#1c5dbe] shadow-sm transition-all duration-150 ease-out hover:border-[#1c5dbe] hover:bg-[#e0ecff] ${
          showIcon || open
            ? "translate-x-0 scale-100 opacity-100"
            : "pointer-events-none -translate-x-[6px] scale-90 opacity-0"
        }`}
      >
        Details
        <svg
          viewBox="0 0 24 24"
          width="11"
          height="11"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 6l6 6-6 6" />
        </svg>
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/45 p-[16px]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeCard();
            }}
          >
            <div className="flex h-[620px] max-h-[88vh] w-[520px] max-w-[94vw] flex-col overflow-hidden rounded-[18px] border border-[#e2e8f0] bg-white shadow-2xl">
              <div className="flex shrink-0 items-center justify-between border-b border-[#eef1f6] px-[24px] py-[18px]">
                <div>
                  <p className="m-0 text-[12px] font-[800] uppercase tracking-tight text-[#64748b]">
                    Why this score
                  </p>
                  <p className="m-0 mt-[3px] text-[12px] text-[#94a3b8]">
                    {grade ? `Grade ${grade}` : null}
                    {grade && engineVersion ? " · " : null}
                    {engineVersion ? `engine ${engineVersion}` : null}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-[8px]">
                  <div className="flex items-center gap-[14px]">
                    <span
                      className="text-[30px] font-[800] leading-none"
                      style={{ color: scoreColor }}
                    >
                      {resolvedScore}
                    </span>
                    <button
                      type="button"
                      aria-label="Close"
                      onClick={closeCard}
                      className="flex h-[28px] w-[28px] items-center justify-center rounded-full text-[#94a3b8] transition-colors hover:bg-[#f1f5f9] hover:text-[#334155]"
                    >
                      ✕
                    </button>
                  </div>
                  <ScoreStatusPill label={verdictLabel} color={scoreColor} />
                </div>
              </div>


              <div
                className="min-h-0 flex-1 overflow-y-auto px-[24px] py-[16px]"
                style={{ scrollbarWidth: "thin", scrollbarColor: "#cbd5e1 transparent" }}
              >
                {locked ? (
                  // The public page: the reasons are for an account, and the
                  // API does not send them; what is blurred is made up.
                  <LockedArea
                    message="The findings behind this score and how it has changed are for DollarTraq members."
                    cta="Sign up to see why"
                  >
                    <WhyThisScore carrier={fakeWhyCarrier(resolvedScore)} onSeeHowItWorks={() => {}} showHeader={false} />
                  </LockedArea>
                ) : (
                  <WhyThisScore carrier={carrier} onSeeHowItWorks={handleSeeHowItWorks} showHeader={false} />
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}