"use client";

import { usePathname } from "next/navigation";

/** Renders its children everywhere except the full-screen sign-in page. */
export function HideOnAuth({ children }: { children: React.ReactNode }) {
	const pathname = usePathname();
	if (pathname === "/sign-in") return null;
	return children;
}
