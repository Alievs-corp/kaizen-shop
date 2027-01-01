import type { Metadata } from "next";

import { fontVariables } from "@/app/fonts";
import { AdminProviders } from "@/components/admin/admin-providers";
import { ThemeSync } from "@/components/theme/theme-sync";
import { themeScript } from "@/lib/theme";

import "@/styles/admin.css";

export const metadata: Metadata = {
  title: { default: "Kaizen Shop Admin", template: "%s | Kaizen Shop Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="az" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AdminProviders>{children}</AdminProviders>
        <ThemeSync />
      </body>
    </html>
  );
}
