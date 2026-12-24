import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const space = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "BIDOSSESSI — Import Chine & Boutique en ligne à Porto-Novo, Bénin",
  description:
    "BIDOSSESSI à Porto-Novo (Quartier Hounsa) : électroménager, sacs, chaussures, beauté et high-tech importés directement de Chine. Commandez en ligne en toute sécurité.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${jakarta.variable} ${space.variable}`}>
      <body className="min-h-screen bg-[#F4F6FA] text-slate-900 antialiased pb-24 md:pb-0">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
