import { describe, expect, it } from "vitest";
import { envProblems } from "./env";

const valid = {
  OPENAI_API_KEY: "sk-test",
  DATABASE_URL: "postgresql://u:p@host/db",
  AUTH_SECRET: "secret",
  AUTH_GOOGLE_ID: "id",
  AUTH_GOOGLE_SECRET: "secret",
};

describe("envProblems", () => {
  it("accepts a complete environment", () => {
    expect(envProblems(valid)).toEqual([]);
  });

  it("names every missing variable", () => {
    const problems = envProblems({ ...valid, OPENAI_API_KEY: undefined, AUTH_SECRET: undefined });
    expect(problems.join("\n")).toMatch(/OPENAI_API_KEY/);
    expect(problems.join("\n")).toMatch(/AUTH_SECRET/);
  });

  it("rejects a malformed database URL", () => {
    expect(envProblems({ ...valid, DATABASE_URL: "not a url" })[0]).toMatch(/DATABASE_URL/);
  });
});
