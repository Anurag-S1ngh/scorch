"use client";

import { Button, buttonVariants } from "@scorch/ui/components/button";
import { useAuth } from "@workos-inc/authkit-nextjs/components";

import { signOutAction } from "@/app/auth/actions";

export function UserMenu() {
	const { user, loading } = useAuth();
	if (loading) return null;

	if (!user) {
		return (
			// plain <a>, not <Link>: prefetching must not start a sign-in
			<a href="/sign-in" className={buttonVariants({ size: "sm" })}>
				Sign in
			</a>
		);
	}

	return (
		<form action={signOutAction} className="flex items-center gap-2">
			<span className="text-muted-foreground text-sm">
				{user.firstName ?? user.email}
			</span>
			<Button type="submit" variant="outline" size="sm">
				Sign out
			</Button>
		</form>
	);
}
