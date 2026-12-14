import { createRemoteJWKSet } from "jose";

import { ENV } from "./env.server";
import { verifyAccessToken } from "./verify-token";

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;

/** WorkOS user id from an `Authorization: Bearer <AuthKit access token>` header, or null. */
export async function userIdFromRequest(
	request: Request,
): Promise<string | null> {
	const header = request.headers.get("authorization");
	if (!header?.startsWith("Bearer ")) return null;
	const clientId = ENV.WORKOS_CLIENT_ID;
	jwks ??= createRemoteJWKSet(
		new URL(`https://api.workos.com/sso/jwks/${clientId}`),
	);
	return verifyAccessToken(header.slice("Bearer ".length), clientId, jwks);
}
