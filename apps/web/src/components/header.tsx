"use client";
import { buttonVariants } from "@scorch/ui/components/button";
import { cn } from "@scorch/ui/lib/utils";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Logo } from "./logo";
import { ModeToggle } from "./mode-toggle";
import { UserMenu } from "./user-menu";

const LINKS = [
	{ to: "/practice", label: "Practice" },
	{ to: "/team", label: "Team" },
	{ to: "/methodology", label: "Methodology" },
] as const;

// 40px pills with 15px medium labels (size comes from the shared button)
const pill = "h-10 px-[18px]";

/**
 * Sticky top bar: logo and page links on the left, account actions on the
 * right. A hairline inside the container appears once the page scrolls.
 * Below 720px the links fold into a menu button.
 */
export default function Header() {
	const pathname = usePathname();
	const { user, loading } = useAuth();
	const [scrolled, setScrolled] = useState(false);
	const [open, setOpen] = useState(false);

	useEffect(() => {
		const onScroll = () => setScrolled(window.scrollY > 4);
		onScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => window.removeEventListener("scroll", onScroll);
	}, []);

	// close the mobile menu on navigation
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs on route change
	useEffect(() => setOpen(false), [pathname]);

	return (
		<header className="bg-background sticky top-0 z-40 print:hidden">
			<div className="mx-auto max-w-[67rem] px-5 min-[721px]:px-6">
				<div className="flex items-center justify-between gap-3 py-[18px] min-[721px]:gap-9 md:py-[30px]">
					<div className="flex items-center gap-9">
						<Link
							href="/"
							aria-label="Scorch home"
							className="-mx-3 rounded-md px-3 py-2"
						>
							<Logo />
						</Link>
						<nav aria-label="Main" className="hidden min-[721px]:block">
							<ul className="flex items-center gap-1">
								{LINKS.map(({ to, label }) => {
									const active = pathname.startsWith(to);
									return (
										<li key={to}>
											<Link
												href={to}
												aria-current={active ? "page" : undefined}
												className={cn(
													"hover:bg-tint hover:text-ink dark:text-foreground/80 block rounded-md px-2.5 py-[11px] text-[15px] leading-[10px] font-medium text-[#282624] transition-colors duration-200",
													active && "bg-tint text-ink",
												)}
											>
												{label}
											</Link>
										</li>
									);
								})}
							</ul>
						</nav>
					</div>

					<div className="flex items-center gap-1.5 min-[721px]:gap-4">
						{loading ? (
							<span aria-hidden className="h-10 w-40" />
						) : user ? (
							<>
								<Link
									href="/practice"
									className={cn(buttonVariants(), pill, "max-[380px]:hidden")}
								>
									Open practice
								</Link>
								<UserMenu />
							</>
						) : (
							<>
								{/* plain <a>, not <Link>: prefetching must not start a sign-in */}
								<a
									href="/sign-in"
									className={cn(
										buttonVariants({ variant: "secondary" }),
										pill,
										// same destination as "Get started"; drop it on small phones
										"max-[420px]:hidden",
									)}
								>
									Log in
								</a>
								<a href="/sign-in" className={cn(buttonVariants(), pill)}>
									Get started
								</a>
							</>
						)}
						<span className="hidden min-[721px]:block">
							<ModeToggle />
						</span>
						<button
							type="button"
							aria-expanded={open}
							aria-controls="mobile-menu"
							aria-label={open ? "Close menu" : "Open menu"}
							onClick={() => setOpen((o) => !o)}
							className="hover:bg-beige grid size-10 place-items-center rounded-lg min-[721px]:hidden"
						>
							<span
								aria-hidden
								className={cn(
									"relative block h-3.5 w-3.5 transition-transform duration-200",
									"before:bg-ink after:bg-ink before:absolute before:inset-x-0 before:top-[2px] before:h-0.5 before:rounded-full before:transition-transform after:absolute after:inset-x-0 after:bottom-[2px] after:h-0.5 after:rounded-full after:transition-transform",
									open &&
										"before:translate-y-[4px] before:rotate-45 after:-translate-y-[4px] after:-rotate-45",
								)}
							/>
						</button>
					</div>
				</div>

				{open && (
					<nav
						id="mobile-menu"
						aria-label="Main"
						className="border-border border-t pt-2 pb-4 min-[721px]:hidden"
					>
						<ul className="grid">
							{LINKS.map(({ to, label }) => (
								<li key={to}>
									<Link
										href={to}
										aria-current={pathname.startsWith(to) ? "page" : undefined}
										className="text-ink hover:bg-tint block rounded-md px-3 py-3 text-[17px] font-medium tracking-[-0.02em]"
									>
										{label}
									</Link>
								</li>
							))}
						</ul>
						<div className="flex items-center justify-between px-3 pt-2">
							<span className="text-muted-foreground text-sm">Theme</span>
							<ModeToggle />
						</div>
					</nav>
				)}

				<hr
					className={cn(
						"bg-border h-px border-0 transition-opacity duration-200",
						scrolled || open ? "opacity-100" : "opacity-0",
					)}
				/>
			</div>
		</header>
	);
}
