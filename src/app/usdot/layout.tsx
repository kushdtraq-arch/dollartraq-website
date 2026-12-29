import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";

import "@/carrier-profile/carrier-profile.css";

// The broker app's fonts: DM Sans for text, Plus Jakarta Sans for titles and big numbers.
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const plusJakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-plus-jakarta", display: "swap" });

export default function CarrierPagesLayout({ children }: { children: React.ReactNode }) {
    return (
        <AppRouterCacheProvider>
            <div className={`carrier-profile-root ${dmSans.variable} ${plusJakarta.variable}`}>{children}</div>
        </AppRouterCacheProvider>
    );
}
