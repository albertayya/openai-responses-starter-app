import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "@xyflow/react/dist/style.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Responses starter app",
  description: "Starter app for the OpenAI Responses API",
  icons: {
    icon: "/openai_logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <div className="flex h-screen bg-gray-200 w-full flex-col  text-stone-900">
          <header className="flex items-center justify-between p-3 bg-white border-b">
            <div className="font-medium">Responses starter app</div>
            <nav className="flex items-center gap-3 text-sm">
              <a className="px-2 py-1 rounded hover:bg-gray-100" href="/">Chat</a>
              <a className="px-2 py-1 rounded bg-black text-white hover:opacity-80" href="/mindmap">Mind Map</a>
            </nav>
          </header>
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}
