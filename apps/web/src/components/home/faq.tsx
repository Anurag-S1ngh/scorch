import { ArrowRight } from "lucide-react";
import Link from "next/link";

const FAQS = [
	{
		q: "Does Scorch replace a WBGT meter?",
		a: "No. Scorch estimates WBGT for the forecast grid cell around your field. Turf, shade and local wind matter, so an on-site meter is better when you have one. Scorch fills the gap when you don't, and keeps the log either way.",
	},
	{
		q: "How accurate is the estimate?",
		a: "We compared Scorch hour by hour with the UNC/SERCC WBGT tool that UIL links to. Scorch read about 1°F low, so it adds a +1°F safety margin before picking a zone. The chart is on the methodology page.",
	},
	{
		q: "Which UIL rules does it follow?",
		a: "The UIL WBGT Activity Guidelines for Class 2 and Class 3 regions: work/rest breaks, maximum practice time, football equipment limits, the cooling-zone requirement and the no-outdoor-practice level. Every zone boundary is unit-tested.",
	},
	{
		q: "Can I try it in December?",
		a: "Yes. Replay runs a practice on any past day with that day's real weather, sped up, so you can watch the zone climb, the rules tighten and the log fill in.",
	},
];

export function Faq() {
	return (
		<div className="mx-auto grid max-w-[640px] gap-8 md:gap-12">
			<h2 className="font-display text-ink text-center text-[32px] leading-[1.12] font-medium tracking-[-0.02em] md:text-[44px] md:leading-[1.1]">
				Frequently asked
				<br />
				questions
			</h2>
			<div>
				<ul className="border-border border-t">
					{FAQS.map(({ q, a }) => (
						<li key={q} className="border-border border-b">
							<details className="group">
								<summary className="text-ink flex min-h-14 cursor-pointer list-none items-center gap-4 rounded-[14px] py-4 text-[17px] leading-[1.4] font-medium [&::-webkit-details-marker]:hidden">
									<span
										aria-hidden
										className="text-fam-orange relative size-3.5 shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-open:rotate-[135deg] before:absolute before:inset-x-0 before:top-1/2 before:h-[2px] before:-translate-y-1/2 before:rounded before:bg-current after:absolute after:inset-y-0 after:left-1/2 after:w-[2px] after:-translate-x-1/2 after:rounded after:bg-current motion-reduce:transition-none"
									/>
									{q}
								</summary>
								<p className="text-muted-foreground -mt-1 pr-4 pb-5 pl-[30px] text-[15px] leading-[1.5]">
									{a}
								</p>
							</details>
						</li>
					))}
				</ul>
				<div className="mt-6 text-center">
					<Link
						href="/methodology"
						className="text-fam-orange-text inline-flex h-10 items-center gap-2 rounded-full px-4 text-[15px] font-medium transition-[background-color,scale] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:bg-[#ff3f00]/10 active:scale-x-[1.04] active:scale-y-[0.92] active:duration-100"
					>
						Read the methodology
						<ArrowRight aria-hidden className="size-[18px]" />
					</Link>
				</div>
			</div>
		</div>
	);
}
