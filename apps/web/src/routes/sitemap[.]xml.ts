import { createFileRoute } from "@tanstack/react-router"

import { siteUrl } from "@/lib/seo"
import { readSitemap } from "@/lib/sitemap.server"

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const urls = (await readSitemap(new Date())).map(
          (path) => `<url><loc>${siteUrl(`/${path}`)}</loc></url>`
        )
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`,
          { headers: { "Content-Type": "application/xml" } }
        )
      },
    },
  },
})
