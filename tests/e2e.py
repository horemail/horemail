"""Uji fungsional end-to-end. Berjalan di atas data contoh: `npm run build:mock && npm run preview:mock`, lalu `python3 tests/e2e.py`."""
import os, re, sys
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get('BASE', 'http://localhost:4173')
SHOTS = os.environ.get('SHOTS', '')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
errors, results = [], []
expect.set_options(timeout=5000)

def watch(page):
    page.on('console', lambda m: m.type in ('error', 'warning') and errors.append(f'{page.url} {m.type}: {m.text}'))
    page.on('pageerror', lambda e: errors.append(f'{page.url} pageerror: {e}'))

def step(name, fn):
    try:
        fn(); results.append((True, name))
    except Exception as e:
        results.append((False, f'{name}: {str(e).splitlines()[0][:220]}'))
        if SHOTS: page.screenshot(path=f'{SHOTS}/FAIL-{len(results)}.png')
        page.keyboard.press('Escape'); page.keyboard.press('Escape')

def shot(name):
    if SHOTS:
        page.wait_for_timeout(600)
        page.screenshot(path=f'{SHOTS}/{name}.png')

def go(path):
    page.goto(BASE + path); page.wait_for_load_state('networkidle')

def btn(name, exact=True):
    return page.get_by_role('button', name=name, exact=exact)

def toast(text):
    expect(page.locator('[data-toast]').filter(has_text=text).first).to_be_visible()

def login(email='dimas@horemail.com', pw='demo1234'):
    go('/login')
    page.evaluate('sessionStorage.clear(); localStorage.removeItem("horemail:session")'); go('/login')
    page.get_by_label('Alamat email').fill(email)
    page.get_by_label('Password', exact=True).fill(pw)
    btn('Masuk').click()

def db():
    return page.evaluate("JSON.parse(localStorage.getItem('horemail:db'))")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': 1366, 'height': 820}, locale='id-ID')
    page = ctx.new_page(); watch(page)

    def t_guard():
        go('/app'); expect(page).to_have_url(re.compile('/login'))
        shot('01-login')
        btn('Masuk').click(); expect(page.get_by_text('Alamat email wajib diisi.')).to_be_visible()
        login(pw='salahsekali'); toast('Password salah')
        btn('Tampilkan password').click(); expect(page.get_by_label('Password', exact=True)).to_have_attribute('type', 'text')
    step('guard, validasi login, password salah', t_guard)

    def t_login():
        login(); expect(page).to_have_url(BASE + '/app'); toast('Berhasil masuk')
        expect(page.get_by_role('heading', name=re.compile('Selamat .*, Dimas'))).to_be_visible()
        shot('02-dashboard')
        page.reload(); expect(page.get_by_role('heading', name=re.compile('Dimas'))).to_be_visible()
    step('login demo, dashboard, sesi bertahan setelah refresh', t_login)

    def t_address():
        go('/app/addresses'); cards = page.locator('[data-address]'); expect(cards).to_have_count(7)
        btn('Tambah alamat').click()
        page.get_by_label('Username').fill('admin'); expect(page.get_by_text('dicadangkan untuk sistem')).to_be_visible()
        page.get_by_label('Username').fill('dimas.lari')
        expect(page.get_by_text('Alamat ini sudah dipakai.')).to_be_visible()
        page.get_by_label('Username').fill('warung.dimas'); page.get_by_label('Nama tampilan').fill('Warung Dimas')
        expect(page.get_by_text('warung.dimas@horemail.com')).to_be_visible()
        btn('Tambahkan').click(); toast('berhasil ditambahkan'); expect(cards).to_have_count(8)
        shot('03-alamat')
        btn('Edit warung.dimas@horemail.com').click()
        page.get_by_role('dialog').get_by_label('Nama tampilan').fill('Warung Baru'); btn('Simpan').click(); toast('diperbarui')
        card = page.locator('[data-address="warung.dimas@horemail.com"]')
        expect(card).to_contain_text('Warung Baru')
        card.get_by_role('button', name='Jadikan utama').click(); expect(card).to_contain_text('Utama')
        btn('Hapus warung.dimas@horemail.com').click(); toast('Alamat utama tidak bisa dihapus')
        page.locator('[data-address="dimas@horemail.com"]').get_by_role('button', name='Jadikan utama').click()
        btn('Hapus warung.dimas@horemail.com').click(); btn('Hapus alamat').click(); expect(cards).to_have_count(7)
    step('tambah, validasi, edit, jadikan utama, hapus alamat', t_address)

    rows = lambda: page.locator('li[data-email]')

    def t_inbox():
        go('/app/inbox'); expect(rows().first).to_be_visible()
        before = sum(1 for e in db()['emails'] if not e['read'])
        rows().first.get_by_role('button', name=re.compile('Buka ')).click()
        expect(page.get_by_role('article')).to_be_visible()
        page.wait_for_timeout(200)
        assert sum(1 for e in db()['emails'] if not e['read']) == before - 1, 'unread tidak berkurang'
        shot('04-inbox')
        art = page.get_by_role('article')
        art.get_by_role('button', name='Tandai belum dibaca').click(); page.wait_for_timeout(200)
        assert sum(1 for e in db()['emails'] if not e['read']) == before
        first = rows().first.get_attribute('data-email')
        star = rows().first.get_by_role('button', name=re.compile('bintang'))
        was = star.get_attribute('aria-pressed'); star.click(); expect(star).not_to_have_attribute('aria-pressed', was)
        total = lambda: page.get_by_text(re.compile(r'^\d+ email$'))
        n = int(total().inner_text().split()[0])
        art.get_by_role('button', name='Arsipkan').click(); expect(total()).to_have_text(f'{n - 1} email')
        btn('Urungkan').last.click(); expect(total()).to_have_text(f'{n} email')
    step('buka, baca/belum, bintang, arsip + urungkan', t_inbox)

    def t_search_bulk():
        go('/app/inbox'); expect(rows().first).to_be_visible(); n = rows().count()
        page.get_by_label('Cari pengirim, subjek, isi…').fill('bakpia'); expect(rows()).to_have_count(1)
        page.get_by_label('Cari pengirim, subjek, isi…').fill('zzzz'); expect(page.get_by_text('Tidak ada yang cocok')).to_be_visible()
        btn('Bersihkan pencarian').click()
        btn('Filter: Semua').click(); page.get_by_role('menuitemradio', name='Ada lampiran').click(); assert rows().count() < n
        btn('Filter: Ada lampiran').click(); page.get_by_role('menuitemradio', name='Semua').click()
        btn('Urutkan: Terbaru').click(); page.get_by_role('menuitemradio', name='Terlama').click()
        btn('Urutkan: Terlama').click(); page.get_by_role('menuitemradio', name='Terbaru').click()
        total = len([e for e in db()['emails'] if e['folder'] == 'trash'])
        rows().nth(0).get_by_role('checkbox').check(); rows().nth(1).get_by_role('checkbox').check()
        page.get_by_role('toolbar', name='Aksi massal').get_by_role('button', name='Hapus').click(); toast('berhasil dihapus')
        assert len([e for e in db()['emails'] if e['folder'] == 'trash']) == total + 2
        go('/app/trash'); expect(rows().first).to_be_visible(); c = rows().count()
        rows().nth(0).get_by_role('checkbox').check(); btn('Pulihkan').click(); expect(rows()).to_have_count(c - 1)
        rows().nth(0).get_by_role('checkbox').check(); btn('Hapus permanen').click()
        page.get_by_role('dialog').get_by_role('button', name='Hapus permanen').click(); expect(rows()).to_have_count(c - 2)
    step('cari, filter, urutkan, aksi massal, pulihkan, hapus permanen', t_search_bulk)

    def t_compose():
        go('/app/inbox'); page.get_by_role('button', name='Tulis email').first.click()
        dlg = page.get_by_role('dialog')
        dlg.get_by_role('button', name='Kirim').click(); toast('minimal satu penerima')
        dlg.get_by_label('Kepada').fill('dimas.kerja@horemail.com'); dlg.get_by_label('Subjek').fill('Uji antar alamat')
        dlg.get_by_role('textbox', name='Isi email').click(); page.keyboard.press('Control+Home'); page.keyboard.type('Halo dari kotak utama')
        dlg.locator('input[type=file]').set_input_files({'name': 'catatan.txt', 'mimeType': 'text/plain', 'buffer': b'isi'})
        expect(dlg.get_by_text('catatan.txt')).to_be_visible()
        dlg.locator('input[type=file]').set_input_files({'name': 'besar.bin', 'mimeType': 'application/octet-stream', 'buffer': b'0' * (11 * 1024 * 1024)})
        toast('Total lampiran maksimal 10 MB'); expect(dlg.get_by_text('besar.bin')).to_have_count(0)
        shot('05-compose')
        dlg.get_by_role('button', name='Kirim').click(); toast('email tercatat')
        mails = [e for e in db()['emails'] if e['subject'] == 'Uji antar alamat']
        assert sorted(e['folder'] for e in mails) == ['inbox', 'sent'], mails
        page.get_by_role('button', name='Tulis email').first.click()
        dlg.get_by_label('Subjek').fill('Draft percobaan'); dlg.get_by_role('button', name='Simpan draft').click(); toast('Draft disimpan')
        go('/app/drafts'); rows().filter(has_text='Draft percobaan').get_by_role('button', name=re.compile('Buka')).click()
        expect(dlg.get_by_label('Subjek')).to_have_value('Draft percobaan')
        dlg.get_by_role('button', name='Buang').click(); page.get_by_role('dialog', name='Buang draft ini?').get_by_role('button', name='Buang').click()
        expect(rows().filter(has_text='Draft percobaan')).to_have_count(0)
    step('kirim antar alamat, simpan/buka/buang draft', t_compose)

    def t_reply_keys():
        go('/app/inbox'); expect(rows().first).to_be_visible()
        page.keyboard.press('j'); expect(page.get_by_role('article')).to_be_visible()
        page.get_by_role('article').get_by_role('button', name='Balas').click()
        expect(page.get_by_role('dialog').get_by_label('Subjek')).to_have_value(re.compile('^Re:'))
        page.keyboard.press('Escape'); expect(page.get_by_role('dialog')).to_have_count(0)
        expect(btn('Simulasi masuk')).to_have_count(0)
        btn(re.compile('^Notifikasi,'), False).click(); expect(page.get_by_role('menu')).to_be_visible()
        btn('Tandai semua dibaca', False).click(); expect(btn(re.compile('Notifikasi, 0 belum'))).to_be_visible()
    step('pintasan j, balas, Esc, email masuk, pusat notifikasi', t_reply_keys)

    def t_settings():
        go('/app/settings'); page.get_by_label('Nama', exact=True).fill('Dimas P.'); btn('Simpan perubahan').click(); toast('disimpan')
        page.get_by_role('tab', name='Tampilan').click(); page.get_by_role('radio', name='Gelap').click()
        expect(page.locator('html')).to_have_class(re.compile('dark')); page.reload(); expect(page.locator('html')).to_have_class(re.compile('dark'))
        shot('06-settings-dark')
        go('/app'); shot('07-dashboard-dark')
        go('/app/inbox'); rows().first.get_by_role('button', name=re.compile('Buka')).click(); shot('08-inbox-dark')
        go('/app/settings?tab=security')
        page.get_by_label('Password saat ini').fill('demo1234'); page.get_by_label('Password baru', exact=True).fill('Rahasia#2026'); page.get_by_label('Konfirmasi password baru').fill('Rahasia#2026')
        btn('Ubah password').click(); toast('Password berhasil diperbarui')
        assert 'Rahasia#2026' not in page.evaluate('JSON.stringify(localStorage) + JSON.stringify(sessionStorage)')
        rec = page.get_by_label('Email pemulihan', exact=True)
        rec.fill('saya@horemail.com'); expect(page.get_by_text('Pakai alamat di luar horemail.com.')).to_be_visible()
        rec.fill('Baru@Example.com'); page.get_by_label('Password akunmu').fill('salahsekali'); btn('Simpan email pemulihan').click(); toast('Password saat ini salah')
        page.get_by_label('Password akunmu').fill('demo1234'); btn('Simpan email pemulihan').click(); toast('Email pemulihan disimpan')
        assert [u for u in db()['users'] if u['id'] == 'USR-001'][0]['recoveryEmail'] == 'baru@example.com'
        page.get_by_role('tab', name='Email').click(); page.get_by_role('radio', name='Comfortable').click(); toast('disimpan')
        page.get_by_role('tab', name='Privasi').click(); page.get_by_text('Di mana data pratinjau disimpan?').click()
    step('profil, tema gelap persisten, ubah password tanpa disimpan, preferensi', t_settings)

    def t_full():
        page.evaluate('localStorage.clear(); sessionStorage.clear()')
        login('sari@horemail.com'); expect(page).to_have_url(BASE + '/app')
        go('/app/addresses'); expect(page.locator('[data-address]')).to_have_count(15)
        expect(btn('Tambah alamat')).to_be_disabled(); expect(page.get_by_text('Batas maksimal tercapai: 15 dari 15')).to_be_visible()
    step('akun penuh 15/15: tombol tambah nonaktif', t_full)

    def t_register():
        page.evaluate('localStorage.clear(); sessionStorage.clear()')
        go('/register'); btn('Daftar').click(); expect(page.get_by_text('Nama lengkap wajib diisi.')).to_be_visible()
        page.get_by_label('Nama lengkap').fill('Uji Coba'); page.get_by_label('Username').fill('ujicoba')
        expect(page.get_by_text('Alamatmu: ujicoba@horemail.com')).to_be_visible()
        page.get_by_label('Username').fill('postmaster'); expect(page.get_by_text('dicadangkan untuk sistem')).to_be_visible()
        page.get_by_label('Username').fill('ujicoba')
        page.get_by_label('Email pemulihan (opsional)').fill('x@horemail.com'); expect(page.get_by_text('Pakai alamat di luar horemail.com.')).to_be_visible()
        page.get_by_label('Email pemulihan (opsional)').fill('')
        page.get_by_label('Password', exact=True).fill('Kuat#12345'); page.get_by_label('Konfirmasi password').fill('Kuat#1234')
        expect(page.get_by_text('Konfirmasi password belum sama.')).to_be_visible()
        page.get_by_label('Konfirmasi password').fill('Kuat#12345'); page.locator('#agree').check()
        shot('09-register')
        btn('Daftar').click(); expect(page).to_have_url(BASE + '/app')
        expect(page.get_by_role('heading', name=re.compile('Uji'))).to_be_visible()
    step('registrasi membuat akun dan masuk', t_register)

    def t_forgot():
        page.evaluate('sessionStorage.clear(); localStorage.removeItem("horemail:session")')
        go('/forgot-password'); btn('Kirim link pemulihan').click(); expect(page.get_by_text('email yang valid')).to_be_visible()
        page.get_by_label('Alamat email').fill('ujicoba@horemail.com'); btn('Kirim link pemulihan').click()
        page.get_by_role('link', name='Buka link reset (pratinjau)').click()
        page.get_by_label('Password baru', exact=True).fill('Baru#98765'); page.get_by_label('Konfirmasi password baru').fill('Baru#98765')
        btn('Simpan password baru').click(); expect(page).to_have_url(BASE + '/login'); toast('diperbarui')
        go('/reset-password'); expect(page.get_by_text('Link tidak berlaku')).to_be_visible()
    step('lupa dan reset password', t_forgot)

    def t_admin():
        page.evaluate('localStorage.clear(); sessionStorage.clear(); localStorage.setItem("horemail:theme","light")')
        go('/admin'); expect(page).to_have_url(BASE + '/admin')
        expect(page.get_by_role('heading', name='Dashboard')).to_be_visible(); expect(page.get_by_label('Password')).to_have_count(0)
        expect(page.get_by_text('Protected by Cloudflare Access')).to_have_count(0)
        shot('10-admin-dashboard')
        go('/admin/users'); table = page.locator('table'); expect(table.locator('tbody tr')).to_have_count(10)
        btn('Halaman berikutnya').click(); expect(table.locator('tbody tr')).to_have_count(8)
        page.get_by_label('Cari nama, username, email, ID').fill('putri'); expect(table.locator('tbody tr')).to_have_count(1)
        btn('Detail Putri Ayuningtyas').click(); expect(page.get_by_role('dialog', name='Detail pengguna')).to_contain_text('studio.putri@horemail.com')
        shot('11-admin-user-detail')
        btn('Tutup detail').click()
        btn('Nonaktifkan Putri Ayuningtyas').click(); page.get_by_role('dialog').get_by_role('button', name='Nonaktifkan').click(); toast('dinonaktifkan')
        btn('Aktifkan Putri Ayuningtyas').click(); toast('diaktifkan')
        btn('Edit Putri Ayuningtyas').click(); page.get_by_label('Nama lengkap').fill('Putri A.'); btn('Simpan').click(); toast('disimpan')
        page.get_by_label('Cari nama, username, email, ID').fill('galih')
        btn('Hapus Galih Prakoso').click(); btn('Hapus pengguna').click(); toast('dihapus')
        assert not any(u['username'] == 'galih' for u in db()['users'])
    step('admin: dashboard tanpa login, kelola pengguna', t_admin)

    def t_admin_addr():
        go('/admin/addresses'); page.get_by_label('Maksimal alamat per pengguna').fill('7'); btn('Simpan batas').click(); toast('Batas alamat sekarang 7')
        assert len([a for a in db()['addresses'] if a['userId'] == 'USR-002']) == 15, 'alamat tidak boleh terhapus'
        page.get_by_label('Cari alamat, nama, ID').fill('dimas.lari')
        btn('Tangguhkan dimas.lari@horemail.com').click(); page.get_by_role('dialog').get_by_role('button', name='Tangguhkan').click(); toast('ditangguhkan'); expect(page.get_by_role('dialog')).to_have_count(0)
        btn('Detail dimas.lari@horemail.com').click(); expect(page.get_by_role('dialog')).to_contain_text('Dimas Pratama'); page.keyboard.press('Escape')
        shot('12-admin-addresses')
        login(); page.wait_for_url(BASE + '/app'); go('/app/addresses'); expect(btn('Tambah alamat')).to_be_disabled(); expect(page.get_by_text('7 dari 7').first).to_be_visible()
    step('admin: batas 7 langsung berlaku di area pengguna', t_admin_addr)

    def t_admin_rest():
        go('/admin/emails'); expect(page.locator('table tbody tr')).to_have_count(10)
        page.get_by_label('Cari subjek atau alamat').fill('faktur'); page.locator('table tbody tr').first.get_by_role('button').click()
        expect(page.get_by_role('dialog')).to_contain_text('Pengirim')
        expect(page.get_by_role('dialog')).to_contain_text('tidak ditampilkan kepada admin'); expect(page.get_by_role('dialog').locator('.rich-body')).to_have_count(0)
        page.keyboard.press('Escape')
        go('/admin/activity'); expect(page.locator('table tbody tr').first).to_be_visible()
        btn('Jenis aktivitas: Semua aktivitas').click(); page.get_by_role('menuitemradio', name='Admin: pengaturan').click()
        expect(page.locator('table')).to_contain_text('Batas alamat diubah')
        page.get_by_label('Dari').fill('2030-01-01'); expect(page.get_by_text('Tidak ada data yang cocok')).to_be_visible()
        go('/admin/settings'); page.get_by_label('Nama platform').fill('horemail uji'); page.get_by_role('button', name='Simpan', exact=True).first.click(); toast('disimpan')
        shot('13-admin-settings')
        btn('Reset data contoh').click(); page.get_by_role('dialog').get_by_role('button', name='Batal').click(); expect(page.get_by_role('dialog')).to_have_count(0)
        assert db()['settings']['platformName'] == 'horemail uji'
        btn('Reset data contoh').click(); page.get_by_role('dialog').get_by_role('button', name='Reset data').click(); toast('dikembalikan ke awal')
        assert db()['settings']['maxAddresses'] == 15 and len(db()['users']) == 18
        go('/admin/login'); expect(page.get_by_text('Halaman tidak ditemukan')).to_be_visible()
    step('admin: email, log, pengaturan, reset dengan konfirmasi', t_admin_rest)

    # Bagian berikut memakai emulasi layar sentuh, seperti ponsel dan tablet sungguhan.
    page = browser.new_context(viewport={'width': 375, 'height': 760}, is_mobile=True, has_touch=True, locale='id-ID').new_page(); watch(page)

    # Responsif: tidak boleh ada overflow horizontal di ponsel dan tablet.
    routes = ['/login', '/register', '/forgot-password', '/reset-password', '/app', '/app/inbox', '/app/starred', '/app/sent', '/app/drafts', '/app/archive', '/app/spam', '/app/trash',
              '/app/addresses', '/app/notifications', '/app/settings', '/app/settings?tab=security', '/app/settings?tab=email', '/admin', '/admin/users', '/admin/users/USR-002', '/admin/addresses', '/admin/emails', '/admin/activity', '/admin/settings']
    for width, height in [(320, 700), (375, 760), (768, 900), (1024, 768)]:
        def t_resp(width=width, height=height):
            page.set_viewport_size({'width': width, 'height': height}); bad = []
            for r in routes:
                if r == '/app': login(); page.wait_for_url(BASE + '/app')
                go(r); page.wait_for_timeout(420)
                over = page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
                if over > 0: bad.append(f'{r} +{over}px')
                # elemen yang terpotong di luar layar (tanpa wadah gulir)
                clipped = page.evaluate('''() => [...document.querySelectorAll('main button, main input, header button')].filter(e => { const r = e.getBoundingClientRect(); if (!r.width || r.right <= innerWidth + 1) return false; for (let p = e.parentElement; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowX)) return false; return true }).map(e => e.getAttribute('aria-label') || e.textContent).slice(0, 3)''')
                if clipped: bad.append(f'{r} terpotong {clipped}')
                if width == 375 and r in ('/app', '/app/inbox', '/app/addresses', '/app/settings', '/admin', '/admin/users', '/login'):
                    shot(f'm-{r.strip("/").replace("/", "-")}')
                if width in (768, 1024) and r in ('/app/inbox', '/admin/addresses', '/admin/emails'):
                    shot(f't{width}-{r.strip("/").replace("/", "-")}')
            page.evaluate('sessionStorage.clear(); localStorage.removeItem("horemail:session")')
            assert not bad, '; '.join(bad)
        step(f'tanpa overflow pada {width}px', t_resp)

    def overflow():
        return page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')

    nav = lambda name: page.get_by_role('navigation', name='Navigasi utama').get_by_role('link', name=re.compile(name)).tap()
    dialog = lambda name: page.get_by_role('dialog', name=name)

    def fresh():
        page.set_viewport_size({'width': 375, 'height': 760}); go('/login')
        page.evaluate('localStorage.clear(); sessionStorage.clear()')
        login(); page.wait_for_url(BASE + '/app')

    def t_mobile_mail():
        fresh()
        nav('Email'); expect(page).to_have_url(BASE + '/app/inbox'); expect(rows().first).to_be_visible()
        rows().first.get_by_role('button', name=re.compile('Buka ')).tap()
        art = page.get_by_role('article'); expect(art).to_be_visible(); expect(rows()).to_have_count(0)
        expect(page.get_by_role('navigation', name='Navigasi utama')).to_have_count(0)
        assert overflow() <= 0; shot('m-detail')
        art.get_by_role('button', name='Aksi lainnya').tap(); dialog('Aksi email').get_by_role('button', name='Tandai belum dibaca').tap()
        expect(rows().first).to_be_visible()
        # ganti folder lewat judul
        page.get_by_role('button', name=re.compile('^Ganti folder')).tap(); shot('m-folder')
        dialog('Folder').get_by_role('button', name='Sent').tap(); expect(page).to_have_url(BASE + '/app/sent'); expect(page.get_by_role('dialog')).to_have_count(0)
        nav('Email'); expect(page).to_have_url(BASE + '/app/inbox')
        # pindah alamat
        btn('Pindah alamat').tap(); shot('m-switcher')
        dialog('Pilih alamat').get_by_role('button', name=re.compile('^Kerja')).tap(); expect(page.get_by_role('dialog')).to_have_count(0)
        expect(btn('Pindah alamat')).to_contain_text('dimas.kerja@')
        btn('Pindah alamat').tap(); dialog('Pilih alamat').get_by_role('button', name=re.compile('^Semua alamat')).tap(); expect(page.get_by_role('dialog')).to_have_count(0)
        # cari
        btn('Cari email').tap(); page.get_by_label('Cari pengirim, subjek, isi…').fill('bakpia'); expect(rows()).to_have_count(1)
        btn('Tutup pencarian').tap(); expect(rows().nth(1)).to_be_visible()
        # filter
        n = rows().count(); btn('Filter dan urutkan').tap(); dialog('Tampilan daftar').get_by_role('button', name='Ada lampiran').tap()
        dialog('Tampilan daftar').get_by_role('button', name='Tutup').tap(); expect(page.get_by_role('dialog')).to_have_count(0)
        assert rows().count() < n
        btn('Filter dan urutkan').tap(); dialog('Tampilan daftar').get_by_role('button', name='Semua', exact=True).tap()
        dialog('Tampilan daftar').get_by_role('button', name='Tutup').tap(); expect(page.get_by_role('dialog')).to_have_count(0)
    step('ponsel: detail terpisah, folder, pindah alamat, cari, filter', t_mobile_mail)

    def t_mobile_select():
        go('/app/inbox'); expect(rows().first).to_be_visible()
        trash = lambda: len([e for e in db()['emails'] if e['folder'] == 'trash'])
        before = trash()
        # tekan lama memulai mode pilih, ketukan berikutnya menambah pilihan
        box = rows().nth(0).get_by_role('button', name=re.compile('Buka ')).bounding_box()
        page.mouse.move(box['x'] + 80, box['y'] + 20); page.mouse.down(); page.wait_for_timeout(650); page.mouse.up()
        expect(page.get_by_text('1 dipilih')).to_be_visible(); expect(page.get_by_role('article')).to_have_count(0)
        rows().nth(1).get_by_role('button', name=re.compile('Buka ')).tap(); expect(page.get_by_text('2 dipilih')).to_be_visible(); shot('m-select')
        page.get_by_role('toolbar', name='Aksi massal').get_by_role('button', name='Hapus').tap(); toast('berhasil dihapus')
        assert trash() == before + 2
        # lewat avatar (kotak centang)
        rows().nth(0).get_by_role('checkbox').tap(); expect(page.get_by_text('1 dipilih')).to_be_visible()
        btn('Batalkan pilihan').tap(); expect(page.get_by_text('1 dipilih')).to_have_count(0)
    step('ponsel: tekan lama dan avatar untuk memilih, aksi massal', t_mobile_select)

    def t_mobile_compose():
        go('/app/inbox'); btn('Tulis email').tap(); dlg = dialog('Tulis email')
        dlg.get_by_label('Kepada').fill('dimas.kerja@horemail.com'); dlg.get_by_label('Subjek').fill('Dari ponsel')
        with page.expect_file_chooser() as chooser:
            dlg.get_by_role('button', name='Lampiran').tap()
        chooser.value.set_files({'name': 'foto.jpg', 'mimeType': 'image/jpeg', 'buffer': b'x' * 2048})
        expect(dlg.get_by_text('foto.jpg')).to_be_visible()
        assert overflow() <= 0; shot('m-compose')
        dlg.get_by_role('button', name='Kirim').tap(); toast('email tercatat'); expect(page.get_by_role('dialog')).to_have_count(0)
        assert sorted(e['folder'] for e in db()['emails'] if e['subject'] == 'Dari ponsel') == ['inbox', 'sent']
        btn('Tulis email').tap(); dlg.get_by_label('Subjek').fill('Draft ponsel')
        dlg.get_by_role('button', name='Opsi draft').tap(); dialog('Draft').get_by_role('button', name='Simpan draft').tap(); toast('Draft disimpan')
        expect(page.get_by_role('dialog')).to_have_count(0)
    step('ponsel: tulis layar penuh, lampiran, kirim, simpan draft', t_mobile_compose)

    def t_mobile_other():
        go('/app'); expect(page.get_by_role('group', name='Aksi cepat').get_by_role('button')).to_have_count(5); shot('m-dashboard')
        nav('Alamat'); expect(page.locator('[data-address]')).to_have_count(7)
        btn('Menu dimas.kerja@horemail.com').tap(); dialog('Kerja').get_by_role('button', name='Jadikan utama').tap(); toast('alamat utama')
        btn('Tambah alamat').tap(); expect(dialog('Tambah alamat email')).to_be_visible(); page.keyboard.press('Escape'); expect(page.get_by_role('dialog')).to_have_count(0)
        page.get_by_role('link', name=re.compile('^Notifikasi,')).tap(); expect(page).to_have_url(BASE + '/app/notifications')
        items = page.get_by_role('button', name=re.compile('^Menu notifikasi')); expect(items.first).to_be_visible(); n = items.count()
        items.first.tap(); page.get_by_role('dialog').get_by_role('button', name='Hapus notifikasi').tap(); expect(items).to_have_count(n - 1)
        nav('Akun'); page.get_by_role('tab', name='Tampilan').tap(); page.get_by_role('radio', name='Gelap').tap()
        expect(page.locator('html')).to_have_class(re.compile('dark')); go('/app'); shot('m-dashboard-dark')
        go('/app/inbox'); shot('m-inbox-dark'); go('/app/settings'); btn('Logout').tap(); expect(page).to_have_url(BASE + '/login')
    step('ponsel: beranda, menu alamat, notifikasi, tema, logout', t_mobile_other)

    def t_mobile_admin():
        page.evaluate('localStorage.clear(); sessionStorage.clear()')
        go('/admin'); page.get_by_role('radio', name='Alamat').tap(); expect(page.get_by_role('heading', name='Jumlah alamat email')).to_be_visible(); shot('m-admin')
        btn('Buka menu admin').tap(); dialog('Menu admin').get_by_role('link', name='Pengguna').tap(); expect(page).to_have_url(BASE + '/admin/users'); expect(page.get_by_role('dialog')).to_have_count(0)
        page.get_by_label('Cari nama, username, email, ID').fill('putri'); page.get_by_role('button', name=re.compile('Putri Ayuningtyas')).tap()
        det = dialog('Detail pengguna'); det.get_by_role('button', name='Nonaktifkan').tap()
        page.get_by_role('dialog', name='Nonaktifkan pengguna?').get_by_role('button', name='Nonaktifkan').tap(); toast('dinonaktifkan')
        det.get_by_role('button', name='Tutup detail').tap(); expect(page.get_by_role('dialog')).to_have_count(0)
        go('/admin/addresses'); btn('Ubah').tap(); dialog('Batas alamat').get_by_label('Maksimal alamat per pengguna').fill('10')
        btn('Simpan batas').tap(); toast('Batas alamat sekarang 10'); assert db()['settings']['maxAddresses'] == 10
        go('/admin/activity'); btn('Filter dan urutkan').tap(); sheet = dialog('Filter dan urutkan')
        sheet.get_by_label('Status').select_option('failed'); shot('m-admin-filter'); sheet.get_by_role('button', name=re.compile('^Tampilkan')).tap()
        expect(page.get_by_role('button', name='Filter dan urutkan, 1 aktif')).to_be_visible(); assert overflow() <= 0
        go('/admin/emails'); page.locator('main li button').first.tap(); expect(dialog('Detail email')).to_contain_text('Pengirim')
    step('ponsel: admin grafik bertab, menu, pengguna, batas, filter, detail', t_mobile_admin)
    browser.close()

for ok, name in results: print('LULUS' if ok else 'GAGAL', name)
print(f'\n{sum(o for o, _ in results)}/{len(results)} lulus')
print('Console error/warning:', len(errors))
for e in sorted(set(errors))[:15]: print('  ', e[:300])
sys.exit(0 if all(o for o, _ in results) and not errors else 1)
