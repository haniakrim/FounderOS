import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CrewOS",
  description: "Agents that work your inbox, outreach and deals while you steer.",
};

const themeScript = `
(function () {
  try {
    var stored = localStorage["founderos.clone.theme"];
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
        {children}
      </body>
    </html>
  );
}
