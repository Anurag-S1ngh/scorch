"use server";

import { signOut } from "@workos-inc/authkit-nextjs";

export async function signOutAction() {
	// redirects to the default Sign-out URI configured in WorkOS
	await signOut();
}
