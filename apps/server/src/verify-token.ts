import { type JWTVerifyGetKey, jwtVerify } from "jose";

/** WorkOS user id (`sub`) if `token` is a valid AuthKit access token for `clientId`, else null. */
export async function verifyAccessToken(
	token: string,
	clientId: string,
	keys: JWTVerifyGetKey,
) {
	try {
		const { payload } = await jwtVerify(token, keys, {
			// default WorkOS issuer; change if a custom auth domain is configured
			issuer: `https://api.workos.com/user_management/${clientId}`,
		});
		// AuthKit tokens carry no `aud`; client_id binds the token to this application
		return payload.client_id === clientId && typeof payload.sub === "string"
			? payload.sub
			: null;
	} catch {
		return null;
	}
}
