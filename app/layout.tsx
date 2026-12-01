import type { Metadata } from "next";
import { geistMono, geistSans } from "./lib/fonts"
import { Providers } from "./providers"
import "leaflet/dist/leaflet.css"
import "./globals.css";

export const metadata: Metadata = {
  title: "SIS Desarrollo Social - Data Social",
  description: "Sistema para la gestión integral de los programas sociales del municipio San Diego.",
  icons: { icon: '/logo.ico' }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      
      <head>
        {/* CSP, MIME sniffing, XSS protection, Referrer policy */}
        <meta httpEquiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.tile.openstreetmap.org;" />
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
        <meta httpEquiv="X-XSS-Protection" content="1; mode=block" />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      
      </head>

      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`} >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
