import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";
import { ToastRegion } from "@/components/ui/ToastRegion";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: BRAND.name,
    template: `%s · ${BRAND.name}`,
  },
  description: BRAND.shortPitch,
};

const themeScript = `
(function () {
  try {
    var stored = localStorage[${JSON.stringify(BRAND.themeStorageKey)}];
    var mode = stored === "dark" || stored === "light" || stored === "system" ? stored : "dark";
    if (mode === "system") {
      mode = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    document.documentElement.dataset.theme = mode;
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <ToastRegion />
        {children}
      </body>
    </html>
  );
}
