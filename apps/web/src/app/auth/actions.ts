"use server";

import { signOut } from "@workos-inc/authkit-nextjs";

export async function signOutAction() {
	// back to this deployment's home page (must be listed as a Sign-out URI in WorkOS)
	const returnTo = `${new URL(process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI as string).origin}/`;
	await signOut({ returnTo });
}
