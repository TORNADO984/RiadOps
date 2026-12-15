import type { Metadata } from "next";
import { cookies } from "next/headers";
import "@fontsource-variable/manrope";
import "@fontsource-variable/newsreader";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource-variable/noto-sans-arabic";
import "./globals.css";
import "./atelier.css";

export const metadata: Metadata = {
  title: "RiadOps",
  description: "L’espace de travail des maisons d’hôtes marocaines.",
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ar = (await cookies()).get("riadops-language")?.value === "ar";
  return (
    <html
      lang={ar ? "ar" : "fr"}
      dir={ar ? "rtl" : "ltr"}
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  );
}
