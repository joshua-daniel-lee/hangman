import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Snowman Hangman! | Winter Zoo Word Game",
  description:
    "Bright Light-Mode Phaser 3 Winter Zoo Hangman adventure with 9 Animal Avatars, selectable Low/Med/Hard Rounds, a 6-part Snowman, Auto-Hints, Music, and Pass-and-Play Multiplayer.",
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
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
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
