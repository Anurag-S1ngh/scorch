"use client";

import { buttonVariants } from "@scorch/ui/components/button";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import Link from "next/link";

export function HomeCta() {
	const { user, loading } = useAuth();
	if (loading) return <div className="h-11" />;
	return (
		<div className="flex flex-wrap gap-3">
			{user ? (
				<Link
					href="/practice"
					className={buttonVariants({
						size: "lg",
						className: "h-11 px-5 text-sm",
					})}
				>
					Go to practice
				</Link>
			) : (
				// plain <a>, not <Link>: prefetching must not start a sign-in
				<a
					href="/sign-in"
					className={buttonVariants({
						size: "lg",
						className: "h-11 px-5 text-sm",
					})}
				>
					Sign in to start
				</a>
			)}
			<span className="text-muted-foreground self-center text-sm">
				Free. Try it on a real 2026 heat day with Replay.
			</span>
		</div>
	);
}
