"use client";

import { cn } from "@scorch/ui/lib/utils";
import { useEffect, useRef, useState } from "react";

const reducedMotion = () =>
	typeof window !== "undefined" &&
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------- TiltCard */

/**
 * Card that tilts toward the pointer on a damped spring and settles back
 * when the pointer leaves. Only on fine, hover-capable pointers.
 */
export function TiltCard({
	children,
	className,
	max = 6,
}: {
	children: React.ReactNode;
	className?: string;
	/** maximum tilt in degrees */
	max?: number;
}) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const el = ref.current;
		if (!el || reducedMotion()) return;
		if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches)
			return;

		// state: [x, y] rotation, velocity and target
		const pos = { x: 0, y: 0 };
		const vel = { x: 0, y: 0 };
		const target = { x: 0, y: 0 };
		const stiffness = 170;
		const damping = 14;
		let raf = 0;
		let last = 0;

		const step = (t: number) => {
			const dt = Math.min((t - (last || t)) / 1000, 1 / 30);
			last = t;
			for (const k of ["x", "y"] as const) {
				const force = -stiffness * (pos[k] - target[k]) - damping * vel[k];
				vel[k] += force * dt;
				pos[k] += vel[k] * dt;
			}
			el.style.transform = `perspective(900px) rotateX(${pos.x.toFixed(3)}deg) rotateY(${pos.y.toFixed(3)}deg)`;
			const settled =
				Math.abs(pos.x - target.x) < 0.01 &&
				Math.abs(pos.y - target.y) < 0.01 &&
				Math.abs(vel.x) < 0.01 &&
				Math.abs(vel.y) < 0.01;
			if (settled) {
				raf = 0;
				last = 0;
				if (target.x === 0 && target.y === 0) el.style.transform = "";
				return;
			}
			raf = requestAnimationFrame(step);
		};
		const kick = () => {
			if (!raf) raf = requestAnimationFrame(step);
		};
		const onMove = (e: PointerEvent) => {
			const r = el.getBoundingClientRect();
			const px = (e.clientX - r.left) / r.width - 0.5;
			const py = (e.clientY - r.top) / r.height - 0.5;
			target.x = -py * max * 2;
			target.y = px * max * 2;
			kick();
		};
		const onLeave = () => {
			target.x = 0;
			target.y = 0;
			kick();
		};
		el.addEventListener("pointermove", onMove);
		el.addEventListener("pointerleave", onLeave);
		return () => {
			cancelAnimationFrame(raf);
			el.removeEventListener("pointermove", onMove);
			el.removeEventListener("pointerleave", onLeave);
		};
	}, [max]);

	return (
		<div
			ref={ref}
			className={cn(
				"will-change-transform [transform-style:preserve-3d]",
				className,
			)}
		>
			{children}
		</div>
	);
}

/* --------------------------------------------------------- RollingNumber */

const DIGITS = "0123456789";

/**
 * Text whose digits roll into place one after another (spring easing) the
 * first time it scrolls into view. Non-digit characters stay static.
 * Screen readers get the plain value.
 */
export function RollingNumber({
	value,
	className,
}: {
	value: string;
	className?: string;
}) {
	const ref = useRef<HTMLSpanElement>(null);
	const [rolled, setRolled] = useState(false);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		if (reducedMotion()) {
			setRolled(true);
			return;
		}
		const io = new IntersectionObserver(
			([e]) => {
				if (e?.isIntersecting) {
					setRolled(true);
					io.disconnect();
				}
			},
			{ rootMargin: "0px 0px -15% 0px" },
		);
		io.observe(el);
		return () => io.disconnect();
	}, []);

	let digitIndex = 0;
	return (
		<span ref={ref} className={cn("tabular-nums", className)}>
			<span className="sr-only">{value}</span>
			<span
				aria-hidden
				className="inline-flex h-[1.15em] items-start align-baseline leading-[1.15em]"
			>
				{[...value].map((ch, i) => {
					const d = DIGITS.indexOf(ch);
					if (d < 0)
						return (
							<span key={i} className="block h-[1.15em] whitespace-pre">
								{ch}
							</span>
						);
					const order = digitIndex++;
					return (
						<span
							key={i}
							className="relative inline-block h-[1.15em] overflow-hidden leading-[1.15em]"
						>
							<span
								className="roll-strip block"
								style={{
									transform: `translateY(${rolled ? -d * 1.15 : 0}em)`,
									transitionDelay: `${order * 70}ms`,
								}}
							>
								{[...DIGITS].map((n) => (
									<span key={n} className="block h-[1.15em]">
										{n}
									</span>
								))}
							</span>
						</span>
					);
				})}
			</span>
		</span>
	);
}
