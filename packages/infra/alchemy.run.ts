import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import "varlock/auto-load";

export const server = Cloudflare.Worker("server", {
  main: "../../apps/server/src/index.ts",
  compatibility: {
    flags: ["nodejs_compat"],
  },
  env: {
    DATABASE_URL: Config.Redacted("DATABASE_URL"),
    CORS_ORIGIN: Config.String("CORS_ORIGIN"),
    WORKOS_CLIENT_ID: Config.String("WORKOS_CLIENT_ID"),
    VAPID_PUBLIC_KEY: Config.String("VAPID_PUBLIC_KEY"),
    VAPID_PRIVATE_KEY: Config.Redacted("VAPID_PRIVATE_KEY"),
    VAPID_CONTACT: Config.String("VAPID_CONTACT").pipe(Config.withDefault("https://scorch.invalid")),
  },
  // pre-practice alerts
  crons: ["*/5 * * * *"],
  dev: {
    port: 3100,
  },
});

export type ServerEnv = Cloudflare.InferEnv<typeof server>;

export default Alchemy.Stack(
  "scorch",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const serverWorker = yield* server;
    const webWorker = yield* Cloudflare.Website.StaticSite("site", {
      name: "scorch",
      cwd: "../../apps/web",
      command: "bun run build:cloudflare",
      // Rebuild shared workspace dependencies until Alchemy has a workspace-aware default memo.
      memo: false,
      outdir: ".open-next/assets",
      main: "../../apps/web/.open-next/worker.js",
      bundle: true,
      compatibility: {
        flags: ["nodejs_compat", "global_fetch_strictly_public"],
      },
      env: {
        IMAGES: Cloudflare.Images.Images(),
        NEXT_PUBLIC_SERVER_URL: serverWorker.url.as<string>(),
        WORKOS_CLIENT_ID: Config.String("WORKOS_CLIENT_ID"),
        WORKOS_COOKIE_PASSWORD: Config.Redacted("WORKOS_COOKIE_PASSWORD"),
        NEXT_PUBLIC_WORKOS_REDIRECT_URI: Config.String("NEXT_PUBLIC_WORKOS_REDIRECT_URI"),
      },
      dev: {
        command: "bun run dev:bare",
        url: "http://localhost:3101",
      },
    });

    return {
      web: webWorker.url,
      server: serverWorker.url,
    };
  }),
);
