import { authkitProxy } from "@workos-inc/authkit-nextjs";

// Keeps the AuthKit session cookie fresh on every page; pages decide what needs sign-in.
export default authkitProxy();

export const config = {
	// skip static assets so styles and the service worker are never intercepted
	matcher: [
		"/((?!_next/static|_next/image|favicon|sw.js|offline.html|manifest).*)",
	],
};
