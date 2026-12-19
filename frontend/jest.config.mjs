import nextJest from "next/jest.js";

// next/jest loads next.config.ts and .env, compiles TypeScript with SWC, and
// resolves the "@/" alias from tsconfig.json.
const createJestConfig = nextJest({ dir: "./" });

/** @type {import('jest').Config} */
const config = {
  testEnvironment: "jsdom",
};

export default createJestConfig(config);
