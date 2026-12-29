"use client";

import { useSyncExternalStore } from "react";
import { BROKER_APP_URL } from "@/carrier-profile/shims/router";
import LockOutlined from "@mui/icons-material/LockOutlined";

/*
| A section of the public carrier page that only an account sees. What it
| blurs is placeholder content (see pages/public/publicCarrier.js); the blur
| is the look, not what keeps the data private.
|
| The placeholder is drawn only in the browser, after the page loads: the
| server's HTML (what search engines and AI crawlers read) carries the lock
| message and nothing made up, so no sample row is ever quoted as fact.
*/
const noSubscribe = () => () => {};

export default function LockedArea({ locked = true, message, cta = "Sign up free", compact = false, children }) {
  // false on the server and while hydrating, true in the browser after.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);

  if (!locked) return children;

  return (
    <div className={`relative overflow-hidden rounded-[16px] ${compact ? "" : "min-h-[220px]"}`}>
      <div aria-hidden="true" className="pointer-events-none select-none blur-[6px]" data-nosnippet="">
        {mounted ? children : <div className={compact ? "h-[72px]" : "h-[220px]"} />}
      </div>
      {/* Centred on a short section; on a long list, pinned near the top so
          the message stays in view. */}
      <div className={`absolute inset-0 flex justify-center bg-white/40 p-[16px] ${compact ? "items-center" : "pt-[min(18%,96px)]"}`}>
        <div className={`flex h-fit flex-col items-center gap-[12px] text-center ${compact ? "sm:flex-row sm:gap-[16px] sm:text-left" : "sticky top-[120px]"}`}>
        <span className="grid h-[40px] w-[40px] shrink-0 place-items-center rounded-full bg-[#005EA4] shadow-[0_6px_16px_rgba(0,94,164,0.3)]">
          <LockOutlined className="!text-[18px] !text-white" />
        </span>
        {message && (
          <p className="m-0 max-w-[420px] text-[13px] font-[600] leading-[1.5] text-[#1f2937]">{message}</p>
        )}
        <a
          href={`${BROKER_APP_URL}/signup`}
          rel="nofollow"
          className="shrink-0 whitespace-nowrap rounded-[10px] border-none bg-[#1d4ed8] px-[18px] py-[10px] text-[12px] font-[700] text-white no-underline hover:bg-[#1e40af]"
        >
          {cta}
        </a>
        </div>
      </div>
    </div>
  );
}

/** Stand-in rows to blur where a locked section has nothing to draw. */
export function LockedPlaceholder({ rows = 4 }) {
  return (
    <div className="space-y-[12px] rounded-[16px] border border-[#d9e1ee] bg-white p-[20px]">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-[16px] border-b border-[#f1f5f9] pb-[12px] last:border-b-0">
          <div>
            <p className="m-0 text-[13px] font-[700] text-[#111827]">Sample change recorded {i + 1}</p>
            <p className="m-0 mt-[4px] text-[12px] text-[#64748b]">1400 Commerce Blvd, Springfield · (555) 014-2290</p>
          </div>
          <span className="text-[11px] font-[700] text-[#94a3b8]">Jan {10 + i}, 2026</span>
        </div>
      ))}
    </div>
  );
}
