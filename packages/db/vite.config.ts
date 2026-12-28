import { defineConfig } from "vite-plus"

const speed = "src/__tests__/shop-speed.test.ts"
const test = {
  globalSetup: "./src/__tests__/global-setup.ts",
  testTimeout: 30_000,
  hookTimeout: 30_000,
}

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          ...test,
          name: "db",
          exclude: ["**/node_modules/**", speed],
          sequence: { groupOrder: 0 },
        },
      },
      {
        test: {
          ...test,
          name: "speed",
          include: [speed],
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
})
