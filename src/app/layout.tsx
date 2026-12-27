import type { Metadata } from "next";
import { Suspense } from "react";
import { SkipLink } from "@/components/atoms/skip-link/skip-link";
import {
  AccountBar,
  AccountBarFallback,
} from "@/components/organisms/member-navigation/member-navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: "Blog officiel de l'ESTM",
  description: "Actualités, projets et discussions de la communauté ESTM.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>
        <SkipLink />
        <Suspense fallback={<AccountBarFallback />}>
          <AccountBar />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
