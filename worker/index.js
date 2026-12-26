// Router statis kecil (bukan backend): menyajikan entry admin untuk /admin/*.
// Autentikasi admin TIDAK dilakukan di sini; itu tugas Cloudflare Access.
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/admin/assets/')) return env.ASSETS.fetch(request)
    return env.ASSETS.fetch(new Request(new URL('/admin/', url), request))
  },
}
