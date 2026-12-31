import { IBM_Plex_Sans } from "next/font/google";
import styles from "./section.module.css";

// The templates section is mostly forms and reading text, so it uses a sans face for body
// text. Headings stay in Playfair and small labels in JetBrains Mono, as on the rest of the site.
const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-plex",
  display: "swap",
  weight: ["400", "500", "600"],
});

export default function TemplatesLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${sans.variable} ${styles.section}`}>{children}</div>;
}
