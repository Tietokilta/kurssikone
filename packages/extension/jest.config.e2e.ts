import type { Config } from 'jest'

/** Puppeteer + live Sisu; run via `pnpm --filter ./packages/extension test:e2e`. */
const config: Config = {
  preset: 'jest-puppeteer',
  testMatch: ['<rootDir>/src/e2e/**/*.test.ts'],
}

export default config
