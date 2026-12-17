import type { Metadata } from "next";
import { cookies } from "next/headers";
import "@fontsource-variable/manrope";
import "@fontsource-variable/newsreader";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource-variable/noto-sans-arabic";
import "./globals.css";
import "./atelier.css";

export const metadata: Metadata = {
  title: "Riad Nour — Marrakech",
  description: "Du patio aux terrasses, découvrez les douze chambres et suites de Riad Nour à Marrakech en film et en visite à 360°.",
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
