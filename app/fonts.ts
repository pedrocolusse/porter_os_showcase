import { Geist, Geist_Mono, Gelasio, Young_Serif, Unbounded, DM_Sans, Space_Mono } from 'next/font/google'

// 1. Initialize all fonts at the top level (Module Scope)
const geist = Geist({ subsets: ["latin"] });
const geistMono = Geist_Mono({ subsets: ["latin"] });
const gelasio = Gelasio({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"]
});
const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["400", "700"]
});

const youngSerif = Young_Serif({
  subsets: ["latin"],
  weight: "400",
});

// Tweakcn theme fonts
const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-mono",
});

// 2. Now you can group them into objects for your exports
export const variableFonts = {
  geist,
  geistMono,
  gelasio,
  unbounded,
  dmSans,
  spaceMono,
}

export const staticFonts = {
  youngSerif,
}

// ============================================
// GUIA DE USO (Remains the same)
// ============================================
// ... your existing comments ...