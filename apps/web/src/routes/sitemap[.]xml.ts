import { createFileRoute } from "@tanstack/react-router"

import { siteUrl } from "@/lib/seo"
import { readSitemap } from "@/lib/sitemap.server"

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const urls = (await readSitemap()).map(
          ({ path, updatedAt, photos }) =>
            `<url><loc>${siteUrl(path)}</loc>${updatedAt ? `<lastmod>${updatedAt.toISOString()}</lastmod>` : ""}${photos.map((photo) => `<image:image><image:loc>${siteUrl(photo)}</image:loc></image:image>`).join("")}</url>`
        )
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${urls.join("")}</urlset>`,
          { headers: { "Content-Type": "application/xml" } }
        )
      },
    },
  },
})
