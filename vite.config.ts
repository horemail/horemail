import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url))

/** Di server lokal, arahkan setiap navigasi /admin* ke entry admin. */
function adminSpaFallback(): Plugin {
  const rewrite = (req: { url?: string; headers: Record<string, unknown> }, _res: unknown, next: () => void) => {
    const url = (req.url ?? '').split('?')[0]
    const isPage = String(req.headers.accept ?? '').includes('text/html')
    if (isPage && (url === '/admin' || url.startsWith('/admin/'))) req.url = '/admin/index.html'
    next()
  }
  return {
    name: 'horemail-admin-fallback',
    configureServer: (server) => void server.middlewares.use(rewrite),
    configurePreviewServer: (server) => void server.middlewares.use(rewrite),
  }
}

/** Kode khusus admin dikeluarkan ke /admin/assets agar ikut dilindungi Cloudflare Access. */
const isAdminOnly = (ids: readonly string[]) =>
  ids.length > 0 && ids.every((id) => /src\/(pages\/admin|layouts\/AdminLayout|entries\/admin|routes\/adminRoutes|components\/(Charts|AddressLimitForm))|admin\/index\.html/.test(id))

export default defineConfig(({ mode }) => {
  const preview = mode === 'preview' // satu file HTML mandiri untuk pratinjau
  const mock = preview || mode === 'mock' // data contoh di browser, untuk pratinjau dan uji
  return {
    plugins: [react(), tailwindcss(), adminSpaFallback(), ...(preview ? [viteSingleFile()] : [])],
    resolve: {
      alias: {
        // Build produksi selalu memakai API. Data contoh tidak ikut ke bundle produksi.
        '@backend': path(mock ? './src/backend/mock/index.ts' : './src/backend/http.ts'),
        '@': path('./src'),
      },
    },
    build: preview
      ? { outDir: 'dist-preview', rollupOptions: { input: path('./preview.html') } }
      : {
          outDir: mock ? 'dist-mock' : 'dist',
          rollupOptions: {
            input: { main: path('./index.html'), admin: path('./admin/index.html') },
            output: {
              entryFileNames: (c) => (c.name === 'admin' ? 'admin/assets/[name]-[hash].js' : 'assets/[name]-[hash].js'),
              chunkFileNames: (c) => (isAdminOnly(c.moduleIds) ? 'admin/assets/[name]-[hash].js' : 'assets/[name]-[hash].js'),
            },
          },
        },
  }
})
