import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Secret Share — Partage sécurisé de secrets",
  description:
    "Partagez des mots de passe, clés API et informations sensibles de manière chiffrée et temporaire.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
