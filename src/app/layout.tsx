import type { Metadata } from "next";
import { Inter, Cormorant, Playfair_Display, Space_Grotesk } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "./providers";

const hilmar = localFont({
  src: "../../public/fonts/Hilmar-ExtraLight.otf",
  variable: "--font-hilmar",
  display: "swap",
});

/** Vorkurs font file is optional in repo; fall back to Inter for the same CSS variable */
const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
});

const interAsVorkurs = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-vorkurs",
});

const cormorant = Cormorant({
  subsets: ["latin"],
  weight: ["300", "400"],
  variable: "--font-serif",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-playfair",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: "Needs - AI that answers your guests so you don't have to",
  description:
    "Needs AI handles guest questions 24/7 for short-term rental hosts. Your knowledge, instant delivery.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${interAsVorkurs.variable} ${hilmar.variable} ${inter.variable} ${cormorant.variable} ${playfair.variable} ${spaceGrotesk.variable} antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
