import { IBM_Plex_Mono, IBM_Plex_Sans, Space_Grotesk } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { InstallProvider } from "@/context/InstallContext";
import "./globals.css";

const space = Space_Grotesk({ subsets: ["latin"], variable: "--font-space", display: "swap" });
const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex",
  display: "swap",
});
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata = {
  title: "FinTrack – Personal Finance",
  description: "Track income, expenses, budgets and goals",
  applicationName: "FinTrack",
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "FinTrack", statusBarStyle: "black-translucent" },
};

// Colors the phone's top bar to match the app
export const viewport = {
  themeColor: "#0b0f14",
  width: "device-width",
  initialScale: 1,
};

// Runs before the page is drawn: applies the saved theme (dark if none saved)
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("fintrack_theme");document.documentElement.setAttribute("data-theme",t==="light"?"light":"dark")}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${space.variable} ${plex.variable} ${plexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body suppressHydrationWarning className="font-sans antialiased">
        
  <AuthProvider>
     <InstallProvider>{children}</InstallProvider>
  </AuthProvider>
      </body>
    </html>
  );
}