// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/eslint', '@nuxt/ui', '@nuxtjs/supabase', '@pinia/nuxt'],

  imports: {
    dirs: ['composables/**']
  },

  devtools: {
    enabled: false
  },

  css: ['~/assets/css/main.css'],

  routeRules: {
    // Páginas públicas podem usar SSR
    '/': { ssr: true },
    '/login': { ssr: true },
    '/confirm': { ssr: true },

    // Páginas autenticadas com dados dinâmicos
    '/settings': { ssr: true },
    '/portfolio': { ssr: true },
    '/transactions': { ssr: true },
    '/insights': { ssr: true }
  },

  compatibilityDate: '2025-01-15',

  vite: {
    optimizeDeps: {
      include: ['echarts', 'vue-echarts']
    },
    build: {
      chunkSizeWarningLimit: 1500,
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            echarts: ['echarts', 'vue-echarts']
          }
        }
      }
    }
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },

  supabase: {
    redirect: true,
    redirectOptions: {
      login: '/login',
      callback: '/confirm',
      exclude: ['/login', '/confirm']
    },
    types: '~/types/database.types.ts'
  }
})
