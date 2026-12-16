// Runs once when the Next.js server starts. Fails fast if the environment is
// incomplete, instead of failing later inside a request.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { assertEnv } = await import("./lib/env");
    assertEnv();
  }
}
