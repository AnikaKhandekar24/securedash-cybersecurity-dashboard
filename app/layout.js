import { Manrope, DM_Mono } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-sans" });
const mono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });

export const metadata = {
  title: "SecureDash - Cybersecurity Command Center",
  description: "A unified cybersecurity dashboard for scanning passwords, emails, links, privacy policies, and AI prompts."
};

export default function RootLayout({ children }) {
  return <html lang="en"><body className={`${manrope.variable} ${mono.variable}`}>{children}</body></html>;
}
