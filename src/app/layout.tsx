import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "Flux ComfyUI Dashboard",
    description: "Modern dashboard for ComfyUI workflows",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className="dark">
            <body>{children}</body>
        </html>
    );
}
