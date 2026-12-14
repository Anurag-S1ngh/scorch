"use client";

import { buttonVariants } from "@scorch/ui/components/button";
import { cn } from "@scorch/ui/lib/utils";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import Link from "next/link";

import { LogoMark } from "./logo";

// 40px black pill, 15px medium label, small leading icon. The press squash
// and spring release come from the shared button styles.
const pill = "h-10 gap-2 pr-[18px] pl-4";

export function HomeCta({ className }: { className?: string }) {
	const { user, loading } = useAuth();
	// Reserve the button + note height so the hero doesn't jump.
	if (loading) return <div className={cn("h-[76px]", className)} />;

	return (
		<div className={cn("grid justify-items-center gap-3", className)}>
			{user ? (
				<Link href="/practice" className={cn(buttonVariants(), pill)}>
					<LogoMark className="size-4" />
					Go to practice
				</Link>
			) : (
				// plain <a>, not <Link>: prefetching must not start a sign-in
				<a href="/sign-in" className={cn(buttonVariants(), pill)}>
					<LogoMark className="size-4" />
					Sign in to start
				</a>
			)}
			<span className="bg-beige text-ink inline-flex min-h-8 items-center rounded-[18px] px-3.5 py-1 text-[13px] leading-[1.4] text-balance">
				Free. Try it on a real 2026 heat day with Replay.
			</span>
		</div>
	);
}
