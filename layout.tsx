import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Klippify Automation",
  description: "Verifica regole, crea e pubblica clip per Klippify",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="it">
      <body>
        <div className="shell">
          <header className="topbar">
            <Link href="/" className="brand">
              Klippify<span>Automation</span>
            </Link>
            <nav className="nav">
              <Link href="/">Job</Link>
              <Link href="/jobs/new">Nuovo job</Link>
              <Link href="/settings">Impostazioni</Link>
            </nav>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
