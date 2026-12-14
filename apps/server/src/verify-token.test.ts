import { expect, test } from "bun:test";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";

import { verifyAccessToken } from "./verify-token";

const CLIENT = "client_TEST";
const ISSUER = `https://api.workos.com/user_management/${CLIENT}`;

const { publicKey, privateKey } = await generateKeyPair("RS256");
const other = await generateKeyPair("RS256");
const keys = createLocalJWKSet({
	keys: [{ ...(await exportJWK(publicKey)), alg: "RS256", kid: "k1" }],
});

function token(
	claims: Record<string, unknown>,
	opts: { issuer?: string; key?: CryptoKey; exp?: string } = {},
) {
	return new SignJWT(claims)
		.setProtectedHeader({ alg: "RS256", kid: "k1" })
		.setIssuer(opts.issuer ?? ISSUER)
		.setSubject("user_123")
		.setIssuedAt()
		.setExpirationTime(opts.exp ?? "5m")
		.sign(opts.key ?? privateKey);
}

test("accepts a valid AuthKit access token", async () => {
	expect(
		await verifyAccessToken(await token({ client_id: CLIENT }), CLIENT, keys),
	).toBe("user_123");
});

test("rejects wrong client, issuer, signer, expired and garbage tokens", async () => {
	expect(
		await verifyAccessToken(
			await token({ client_id: "client_OTHER" }),
			CLIENT,
			keys,
		),
	).toBeNull();
	expect(await verifyAccessToken(await token({}), CLIENT, keys)).toBeNull();
	expect(
		await verifyAccessToken(
			await token({ client_id: CLIENT }, { issuer: "https://evil.example" }),
			CLIENT,
			keys,
		),
	).toBeNull();
	expect(
		await verifyAccessToken(
			await token({ client_id: CLIENT }, { key: other.privateKey }),
			CLIENT,
			keys,
		),
	).toBeNull();
	expect(
		await verifyAccessToken(
			await token({ client_id: CLIENT }, { exp: "-1m" }),
			CLIENT,
			keys,
		),
	).toBeNull();
	expect(await verifyAccessToken("not-a-jwt", CLIENT, keys)).toBeNull();
});
