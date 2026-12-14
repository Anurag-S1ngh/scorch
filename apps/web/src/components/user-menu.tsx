"use client";

import { Button, buttonVariants } from "@scorch/ui/components/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@scorch/ui/components/dropdown-menu";
import { cn } from "@scorch/ui/lib/utils";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { LogOut } from "lucide-react";
import { useRef } from "react";

import { signOutAction } from "@/app/auth/actions";

export function UserMenu() {
	const { user, loading } = useAuth();
	const signOutForm = useRef<HTMLFormElement>(null);
	if (loading) return <span aria-hidden className="size-10" />;

	if (!user) {
		return (
			// plain <a>, not <Link>: prefetching must not start a sign-in
			<a href="/sign-in" className={cn(buttonVariants({ size: "sm" }), "h-10")}>
				Sign in
			</a>
		);
	}

	const name = user.firstName ?? user.email;
	const initials = (
		(user.firstName?.[0] ?? "") + (user.lastName?.[0] ?? "") ||
		user.email[0] ||
		"?"
	).toUpperCase();

	return (
		<>
			{/* The menu lives in a portal, so the sign-out form stays here and the item submits it. */}
			<form ref={signOutForm} action={signOutAction} hidden />
			<DropdownMenu>
				<DropdownMenuTrigger
					render={
						<Button
							variant="ghost"
							size="icon"
							// no border/padding so the 40px avatar fits the 40px button
							className="border-0 p-0"
							aria-label={`Account: ${name}`}
						/>
					}
				>
					<span
						aria-hidden
						className="bg-foreground text-background grid size-10 place-items-center rounded-full text-[13px] font-semibold"
					>
						{initials}
					</span>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="min-w-56">
					<DropdownMenuGroup>
						<DropdownMenuLabel className="grid gap-0.5">
							<span className="text-foreground text-sm font-medium">
								{name}
							</span>
							{user.firstName && <span className="truncate">{user.email}</span>}
						</DropdownMenuLabel>
					</DropdownMenuGroup>
					<DropdownMenuSeparator />
					<DropdownMenuItem
						className="min-h-10 text-sm"
						onClick={() => signOutForm.current?.requestSubmit()}
					>
						<LogOut aria-hidden />
						Sign out
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		</>
	);
}
