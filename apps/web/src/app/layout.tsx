import { AuthKitProvider } from "@workos-inc/authkit-nextjs/components";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "../index.css";
import Header from "@/components/header";
import Providers from "@/components/providers";
import PwaRegistration from "@/components/pwa-registration";

const geistSans = Geist({
	variable: "--font-geist-sans",
	subsets: ["latin"],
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
		<html lang="en" suppressHydrationWarning>
			<body
				className={`${geistSans.variable} ${geistMono.variable} antialiased`}
			>
				<PwaRegistration />

				<AuthKitProvider>
					<Providers>
						<div className="grid min-h-svh grid-rows-[auto_1fr_auto]">
							<Header />
							{children}
							<footer className="text-muted-foreground border-t px-4 py-4 text-center text-xs print:hidden">
								Scorch is decision support for heat-safety rules, not medical
								advice. Estimates can differ from on-site readings.{" "}
								<a className="underline" href="/methodology">
									Methodology
								</a>
							</footer>
						</div>
					</Providers>
				</AuthKitProvider>
			</body>
		</html>
	);
}
