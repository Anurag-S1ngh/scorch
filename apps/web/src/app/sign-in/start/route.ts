import { getSignInUrl, getSignUpUrl } from "@workos-inc/authkit-nextjs";
import type { Route } from "next";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

// Buttons on /sign-in name a provider; WorkOS then skips its own picker
// and goes straight to that provider's consent screen.
const PROVIDERS: Record<string, string> = {
	google: "GoogleOAuth",
	apple: "AppleOAuth",
	github: "GitHubOAuth",
	microsoft: "MicrosoftOAuth",
};

/**
 * Starts the AuthKit flow (PKCE cookie + redirect).
 *   ?provider=google|apple|github|microsoft  go straight to that provider
 *   ?email=...                               AuthKit with the email filled in
 *   ?screen=sign-up                          AuthKit's sign-up screen
 */
export async function GET(request: NextRequest) {
	const params = request.nextUrl.searchParams;
	const loginHint = params.get("email")?.trim() || undefined;
	const authUrl =
		params.get("screen") === "sign-up"
			? await getSignUpUrl({ loginHint })
			: await getSignInUrl({ loginHint });

	const key = params.get("provider") ?? "";
	const provider = Object.hasOwn(PROVIDERS, key) ? PROVIDERS[key] : undefined;
	if (!provider) redirect(authUrl as Route);

	const url = new URL(authUrl);
	url.searchParams.set("provider", provider);
	url.searchParams.delete("screen_hint"); // only valid for the AuthKit screen
	// typedRoutes only knows internal paths; the AuthKit URL is external
	redirect(url.toString() as Route);
}
