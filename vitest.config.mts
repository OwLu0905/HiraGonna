import { defineConfig } from "vitest/config"
import react from "@vitejs/plugin-react"
import tsconfigPaths from "vite-tsconfig-paths"

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    // Node 25+ ships a global localStorage that shadows jsdom's and throws
    // without --localstorage-file; turn it off so tests get jsdom's storage.
    execArgv: ["--no-experimental-webstorage"],
  },
})
