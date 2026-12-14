import { AuthKitProvider } from "@workos-inc/authkit-nextjs/components";
import type { Metadata } from "next";
import { DM_Sans, Geist_Mono, Inter, Inter_Tight } from "next/font/google";

import "../index.css";
import Footer from "@/components/footer";
import Header from "@/components/header";
import { HideOnAuth } from "@/components/hide-on-auth";
import Providers from "@/components/providers";
import PwaRegistration from "@/components/pwa-registration";

// Body text: Inter. Headings: DM Sans Medium, a round, friendly sans.
const inter = Inter({
	variable: "--font-inter",
	subsets: ["latin"],
});

const dmSans = DM_Sans({
	variable: "--font-dm-sans",
	subsets: ["latin"],
});

// The Scorch wordmark keeps its original face.
const interTight = Inter_Tight({
	variable: "--font-logo",
	subsets: ["latin"],
	weight: "600",
});

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
});

export const metadata: Metadata = {
	title: "Scorch · Heat-safe practices for Texas teams",
	description:
		"WBGT heat readings, UIL rules, break timer and automatic practice logs for Texas high school coaches and band directors.",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning className="scroll-pt-32">
			<body
				className={`${inter.variable} ${dmSans.variable} ${interTight.variable} ${geistMono.variable} text-foreground antialiased`}
			>
				<PwaRegistration />

				<AuthKitProvider>
					<Providers>
						<div className="grid min-h-svh grid-rows-[auto_1fr_auto]">
							<HideOnAuth>
								<Header />
							</HideOnAuth>
							{children}
							<HideOnAuth>
								<Footer />
							</HideOnAuth>
						</div>
					</Providers>
				</AuthKitProvider>
			</body>
		</html>
	);
}
