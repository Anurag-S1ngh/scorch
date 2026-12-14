import Link from "next/link";

import { LogoMark } from "./logo";

const COLUMNS = [
	{
		title: "Product",
		links: [
			{ href: "/practice", label: "Practice" },
			{ href: "/team", label: "Team setup" },
			{ href: "/practice", label: "Replay" },
		],
	},
	{
		title: "Science",
		links: [
			{ href: "/methodology", label: "Methodology" },
			{ href: "/methodology", label: "WBGT validation" },
			{ href: "/methodology", label: "UIL rules" },
		],
	},
	{
		title: "Project",
		links: [
			{ href: "https://github.com/Anurag-S1ngh/scorch", label: "GitHub" },
			{ href: "/sign-in", label: "Sign in" },
		],
	},
] as const;

function GitHubIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden className="size-4" fill="currentColor">
			<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8" />
		</svg>
	);
}

export default function Footer() {
	return (
		<footer className="print:hidden">
			<div className="mx-auto max-w-[67rem] px-6">
				<div className="flex flex-col justify-between gap-12 pt-6 pb-12 text-[14px] md:flex-row md:pt-[4.25rem] md:pb-24">
					<div className="text-muted-foreground flex flex-col-reverse justify-between gap-12 md:flex-row md:gap-[3.75rem]">
						<div className="grid content-start gap-3 md:max-w-[15rem]">
							<LogoMark className="text-[#848281]" />
							<p className="text-[13px] leading-[19px]">
								Scorch is decision support for heat-safety rules, not medical
								advice. Estimates can differ from on-site readings.
							</p>
						</div>
						<nav aria-label="Footer">
							<ul className="grid grid-cols-2 gap-8 md:grid-cols-3 md:gap-20">
								{COLUMNS.map((col) => (
									<li key={col.title} className="grid content-start gap-1.5">
										<span className="text-ink font-medium">{col.title}</span>
										<ul className="grid gap-1.5">
											{col.links.map((l) => (
												<li key={l.label}>
													{l.href.startsWith("http") ||
													l.href === "/sign-in" ? (
														<a
															href={l.href}
															className="hover:text-ink font-normal transition-colors"
														>
															{l.label}
														</a>
													) : (
														<Link
															href={l.href}
															className="hover:text-ink font-normal transition-colors"
														>
															{l.label}
														</Link>
													)}
												</li>
											))}
										</ul>
									</li>
								))}
							</ul>
						</nav>
					</div>
					<div className="text-muted-foreground flex flex-col items-start gap-3 md:items-end">
						<span className="text-[13px]">© 2026 Scorch</span>
						<a
							href="https://github.com/Anurag-S1ngh/scorch"
							aria-label="Scorch on GitHub"
							className="hover:text-ink -m-0.5 p-0.5 transition-colors"
						>
							<GitHubIcon />
						</a>
					</div>
				</div>
			</div>
		</footer>
	);
}
