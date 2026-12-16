// Server-side environment, validated with zod. Import `env()` instead of
// reading process.env directly. `instrumentation.ts` calls `assertEnv()` at
// boot so a missing variable fails fast with a clear message.

import { z } from "zod";

const schema = z.object({
  OPENAI_API_KEY: z.string().min(1, "OpenAI API key"),
  DATABASE_URL: z.string().url("pooled Neon connection string"),
  DIRECT_URL: z.string().url("direct Neon connection string").optional(),
  AUTH_SECRET: z.string().min(1, "generate with `npx auth secret`"),
  AUTH_GOOGLE_ID: z.string().min(1, "Google OAuth client id"),
  AUTH_GOOGLE_SECRET: z.string().min(1, "Google OAuth client secret"),
  AUTH_URL: z.string().url().optional(),
  CRON_SECRET: z.string().min(16, "at least 16 characters").optional(),
});

export type Env = z.infer<typeof schema>;

/** Returns a readable list of problems, or an empty array when the env is valid. */
export function envProblems(source: Record<string, string | undefined>): string[] {
  const result = schema.safeParse(source);
  if (result.success) return [];
  return result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
}

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const problems = envProblems(process.env);
  if (problems.length > 0) {
    throw new Error(
      `Veritas cannot start: missing or invalid environment variables.\n  - ${problems.join("\n  - ")}\nSee .env.example.`,
    );
  }
  cached = schema.parse(process.env);
  return cached;
}

export function assertEnv(): void {
  env();
}
