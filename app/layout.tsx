import type { Metadata } from "next";
import { Figtree, Gabarito } from "next/font/google";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const gabarito = Gabarito({ variable: "--font-gabarito", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Off Record", template: "%s | Off Record" },
  description: "Anonymous confessions, and friends who think they can guess who wrote them.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} ${gabarito.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
