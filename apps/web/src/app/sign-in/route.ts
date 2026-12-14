import { getSignInUrl } from "@workos-inc/authkit-nextjs";
import type { Route } from "next";
import { redirect } from "next/navigation";

// Also the "Initiate login URI" in the WorkOS dashboard.
export async function GET() {
	// typedRoutes only knows internal paths; the AuthKit URL is external
	redirect((await getSignInUrl()) as Route);
}
