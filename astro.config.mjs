import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'

export default defineConfig({
  site: process.env.ASTRO_SITE_ORIGIN || 'https://example.com',
  base: process.env.ASTRO_BASE_PATH || '/',
  integrations: [
    starlight({
      title: 'Documentation',
      disable404Route: true,
      sidebar: [
        {
          label: 'Documentation',
          items: [{ autogenerate: { directory: 'docs' } }],
        },
      ],
    }),
  ],
})
