"use client";

import { cn } from "@scorch/ui/lib/utils";
import { useEffect, useRef, useState } from "react";

/**
 * Brings its children in the first time they scroll into view.
 * "pop" scales up from 0.8 with a small spring overshoot (cards, art);
 * "rise" fades and lifts a few pixels (text blocks).
 * Content is visible by default (no JS, reduced motion); the hidden start
 * state is only applied once the observer is attached.
 */
export function Reveal({
	children,
	className,
	delay = 0,
	variant = "pop",
	as: Tag = "div",
}: {
	children: React.ReactNode;
	className?: string;
	delay?: number;
	variant?: "pop" | "rise";
	as?: "div" | "section" | "li";
}) {
	const ref = useRef<HTMLDivElement>(null);
	const [state, setState] = useState<"idle" | "hidden" | "shown">("idle");

	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const rect = el.getBoundingClientRect();
		if (rect.top < window.innerHeight * 0.92) return; // already on screen
		setState("hidden");
		const io = new IntersectionObserver(
			([e]) => {
				if (e?.isIntersecting) {
					setState("shown");
					io.disconnect();
				}
			},
			{ rootMargin: "0px 0px -10% 0px" },
		);
		io.observe(el);
		return () => io.disconnect();
	}, []);

	return (
		<Tag
			ref={ref as React.Ref<never>}
			className={cn(
				"reveal",
				variant === "pop" ? "reveal-pop" : "reveal-rise",
				state === "hidden" && "reveal-hidden",
				className,
			)}
			style={delay ? { transitionDelay: `${delay}ms` } : undefined}
		>
			{children}
		</Tag>
	);
}
