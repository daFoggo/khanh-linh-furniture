import tailwindcss from "@tailwindcss/vite"
import viteReact from "@vitejs/plugin-react"
import { defineConfig, lazyPlugins } from "vite-plus"

export default defineConfig({
  root: import.meta.dirname,
  resolve: { tsconfigPaths: true },
  plugins: lazyPlugins(() => [tailwindcss(), viteReact()]),
  build: { outDir: "../dist/gallery", emptyOutDir: true },
})
