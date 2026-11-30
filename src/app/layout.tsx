import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aella & Meara Build a Snowman | Winter Zoo Word Game",
  description:
    "Aella & Meara Build a Snowman — a bright Light-Mode Phaser 3 Winter Zoo word adventure with 9 Animal Avatars, 24 collectible Game Badges, selectable Low/Med/Hard Rounds, Auto-Hints, and Pass-and-Play Multiplayer.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <a href="#main-content" className="skip-link visually-hidden">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
