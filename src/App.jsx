import { useEffect, useState } from 'react';
import { apiRequest } from './api/client';

export default function App() {
  const [tab, setTab] = useState('pesanans');
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('lokalkoneksi_user'));
    } catch {
      return null;
    }
  });
  const [kategoris, setKategoris] = useState([]);
  const [pesanans, setPesanans] = useState([]);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState('');

  // Auth form
  const [authMode, setAuthMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Order form
  const [editingId, setEditingId] = useState(null);
  const [kategoriId, setKategoriId] = useState('');
  const [namaPemesan, setNamaPemesan] = useState('');
  const [lokasiAlamat, setLokasiAlamat] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [estimasiTarif, setEstimasiTarif] = useState('75000');
  const [status, setStatus] = useState('Menunggu Konfirmasi');
  const [fotoFile, setFotoFile] = useState(null);

  async function loadAll() {
    try {
      const [kats, list] = await Promise.all([
        apiRequest('/kategoris'),
        apiRequest('/pesanans'),
      ]);
      setKategoris(kats);
      setPesanans(list);
      if (kats.length > 0 && !kategoriId) setKategoriId(String(kats[0].id));
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAuth(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setNotice('');
    try {
      if (authMode === 'register') {
        await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password }),
        });
        setNotice('Registrasi berhasil! Silakan login.');
        setAuthMode('login');
      } else {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        localStorage.setItem('lokalkoneksi_token', res.access_token);
        localStorage.setItem('lokalkoneksi_user', JSON.stringify(res.user));
        setUser(res.user);
        setNamaPemesan(res.user.name);
        setNotice(`Selamat datang, ${res.user.name}!`);
        setTab('pesanans');
      }
    } catch (e) {
      setError(e.message);
      if (e.errors) setFieldErrors(e.errors);
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {}
    localStorage.removeItem('lokalkoneksi_token');
    localStorage.removeItem('lokalkoneksi_user');
    setUser(null);
    setNotice('Berhasil logout.');
  }

  function startEdit(p) {
    setEditingId(p.id);
    setKategoriId(String(p.kategori_id));
    setNamaPemesan(p.nama_pemesan);
    setLokasiAlamat(p.lokasi_alamat);
    setKeterangan(p.keterangan);
    setEstimasiTarif(String(p.estimasi_tarif));
    setStatus(p.status);
    setFotoFile(null);
    setError('');
    setFieldErrors({});
    setTab('form');
  }

  async function handleSubmitPesanan(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setNotice('');
    const fd = new FormData();
    if (editingId) {
      fd.append('_method', 'PATCH');
      fd.append('lokasi_alamat', lokasiAlamat);
      fd.append('keterangan', keterangan);
      fd.append('estimasi_tarif', estimasiTarif);
      fd.append('status', status);
    } else {
      fd.append('kategori_id', kategoriId);
      fd.append('nama_pemesan', namaPemesan);
      fd.append('lokasi_alamat', lokasiAlamat);
      fd.append('keterangan', keterangan);
      fd.append('estimasi_tarif', estimasiTarif);
    }
    if (fotoFile) fd.append('foto', fotoFile);

    try {
      await apiRequest(editingId ? `/pesanans/${editingId}` : '/pesanans', {
        method: 'POST',
        body: fd,
      });
      setNotice(editingId ? 'Pesanan jasa berhasil diperbarui!' : 'Pesanan jasa berhasil dibuat!');
      setEditingId(null);
      setLokasiAlamat('');
      setKeterangan('');
      setFotoFile(null);
      await loadAll();
      setTab('pesanans');
    } catch (e) {
      setError(e.message);
      if (e.errors) setFieldErrors(e.errors);
    }
  }

  async function handleDelete(id) {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/pesanans/${id}`, { method: 'DELETE' });
      setNotice('Pesanan jasa berhasil dihapus.');
      await loadAll();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-3">
          <div className="text-xl font-bold">
            Lokal<span className="text-sky-400">Koneksi</span>{' '}
            <span className="text-xs font-medium text-orange-400 bg-orange-950/60 border border-orange-800/60 px-2 py-0.5 rounded ml-1">
              NestJS API
            </span>
          </div>
          <nav className="flex items-center gap-2 text-sm">
            <button
              onClick={() => setTab('pesanans')}
              className={`px-3 py-1.5 rounded-lg ${tab === 'pesanans' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              Daftar Pesanan
            </button>
            <button
              onClick={() => setTab('kategoris')}
              className={`px-3 py-1.5 rounded-lg ${tab === 'kategoris' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              Kategori Jasa ({kategoris.length})
            </button>
            {user && (
              <button
                onClick={() => {
                  setEditingId(null);
                  setTab('form');
                }}
                className={`px-3 py-1.5 rounded-lg ${tab === 'form' ? 'bg-emerald-600 text-white' : 'bg-emerald-700/80 text-white hover:bg-emerald-600'}`}
              >
                + Pesan Jasa
              </button>
            )}
            {user ? (
              <div className="flex items-center gap-3 ml-2">
                <span className="text-slate-400">Halo, {user.name}</span>
                <button onClick={handleLogout} className="border border-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-800">
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={() => setTab('auth')}
                className="bg-sky-600 hover:bg-sky-700 text-white px-3.5 py-1.5 rounded-lg ml-2"
              >
                Login / Daftar
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        {error && (
          <div className="mb-4 p-3.5 rounded-lg bg-red-950/70 border border-red-800 text-red-300 text-sm">
            Error: {error}
          </div>
        )}
        {notice && (
          <div className="mb-4 p-3.5 rounded-lg bg-emerald-950/70 border border-emerald-800 text-emerald-300 text-sm">
            {notice}
          </div>
        )}

        {tab === 'auth' && (
          <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-xl p-6 mt-4">
            <h1 className="text-xl font-bold mb-1">
              {authMode === 'login' ? 'Masuk ke Akun LokalKoneksi' : 'Registrasi Akun Baru'}
            </h1>
            <p className="text-xs text-slate-400 mb-5">Autentikasi REST API NestJS berbasis JWT Bearer Token</p>
            <form onSubmit={handleAuth} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nama Lengkap</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Budi Santoso"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs text-slate-400 mb-1">Alamat Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="budi@example.com"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Kata Sandi</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="********"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <button type="submit" className="w-full bg-sky-600 hover:bg-sky-700 text-white py-2.5 rounded-lg text-sm font-semibold">
                {authMode === 'login' ? 'Masuk Sekarang' : 'Daftar Akun'}
              </button>
            </form>
            <div className="text-center mt-4 text-xs text-slate-400">
              {authMode === 'login' ? (
                <button onClick={() => setAuthMode('register')} className="text-sky-400 hover:underline">
                  Belum punya akun? Daftar di sini
                </button>
              ) : (
                <button onClick={() => setAuthMode('login')} className="text-sky-400 hover:underline">
                  Sudah punya akun? Login di sini
                </button>
              )}
            </div>
          </div>
        )}

        {tab === 'kategoris' && (
          <div>
            <h1 className="text-2xl font-bold mb-1">Kategori Layanan Jasa Mitra</h1>
            <p className="text-sm text-slate-400 mb-6">Master kategori jasa keliling Bandung (GET /api/kategoris).</p>
            <div className="grid gap-4 md:grid-cols-3">
              {kategoris.map((k) => (
                <div key={k.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                  <div className="flex justify-between items-start gap-2">
                    <h2 className="font-bold text-lg text-white">{k.nama_kategori}</h2>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-sky-900/70 text-sky-300">{k.tingkat_prioritas}</span>
                  </div>
                  <p className="text-sm text-slate-400 mt-2">{k.deskripsi}</p>
                  <p className="text-sm font-semibold text-emerald-400 mt-3">
                    Mulai Rp {Number(k.tarif_mulai).toLocaleString('id-ID')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'pesanans' && (
          <div>
            <div className="mb-6">
              <h1 className="text-2xl font-bold">Layanan Jasa Tetangga &amp; Mitra Keliling</h1>
              <p className="text-slate-400 text-sm mt-1">
                Data pesanan jasa dan bukti foto disajikan langsung oleh REST API NestJS (http://localhost:3000/api/pesanans).
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {pesanans.map((p) => (
                <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
                  {p.foto_url ? (
                    <img src={p.foto_url} alt={p.nama_pemesan} className="w-full h-44 object-cover" />
                  ) : (
                    <div className="w-full h-44 bg-slate-800 flex items-center justify-center text-slate-500 text-sm">
                      Tanpa Foto Lampiran
                    </div>
                  )}
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-sky-900/70 text-sky-300 font-medium">
                        {p.kategori?.nama_kategori || 'Jasa Mitra'}
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-900/60 text-amber-300 font-medium">
                        {p.status}
                      </span>
                    </div>
                    <h2 className="font-bold text-lg text-white mt-2">{p.nama_pemesan}</h2>
                    <p className="text-xs text-slate-400 mt-0.5">{p.lokasi_alamat}</p>
                    <p className="text-sm text-slate-300 mt-2 flex-1">{p.keterangan}</p>
                    <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-800 text-xs text-slate-400">
                      <span className="font-semibold text-emerald-400">
                        Rp {Number(p.estimasi_tarif).toLocaleString('id-ID')}
                      </span>
                      <span>Oleh: {p.user?.name || 'Pengguna'}</span>
                    </div>
                    {user && (
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => startEdit(p)}
                          className="flex-1 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium py-2 rounded-lg"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="flex-1 bg-red-900/60 hover:bg-red-800 text-red-200 text-xs font-medium py-2 rounded-lg"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'form' && (
          <div className="max-w-lg mx-auto bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h1 className="text-xl font-bold mb-1">
              {editingId ? `Ubah Pesanan #${editingId}` : 'Buat Pesanan Jasa Baru'}
            </h1>
            <p className="text-xs text-slate-400 mb-5">
              Mengirim multipart/form-data ke NestJS {editingId ? '(_method=PATCH)' : '(POST /api/pesanans)'}
            </p>
            <form onSubmit={handleSubmitPesanan} className="space-y-4">
              {!editingId && (
                <>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Kategori Jasa</label>
                    <select
                      value={kategoriId}
                      onChange={(e) => setKategoriId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                    >
                      {kategoris.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.nama_kategori}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Nama Pemesan</label>
                    <input
                      value={namaPemesan}
                      onChange={(e) => setNamaPemesan(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs text-slate-400 mb-1">Alamat Lengkap</label>
                <input
                  value={lokasiAlamat}
                  onChange={(e) => setLokasiAlamat(e.target.value)}
                  placeholder="Jl. Buah Batu No. 10, Bandung"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Detail Kebutuhan</label>
                <textarea
                  rows={3}
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Jelaskan keluhan atau layanan yang dibutuhkan..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Estimasi Tarif (Rp)</label>
                  <input
                    type="number"
                    value={estimasiTarif}
                    onChange={(e) => setEstimasiTarif(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                {editingId && (
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="Menunggu Konfirmasi">Menunggu Konfirmasi</option>
                      <option value="Mitra Menuju Lokasi">Mitra Menuju Lokasi</option>
                      <option value="Selesai">Selesai</option>
                    </select>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Foto Kondisi / Lokasi (Opsional, maks 5 MB)</label>
                <input
                  type="file"
                  onChange={(e) => setFotoFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-300"
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 bg-sky-600 hover:bg-sky-700 text-white py-2.5 rounded-lg text-sm font-semibold">
                  {editingId ? 'Simpan Perubahan' : 'Kirim Pesanan'}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('pesanans')}
                  className="px-4 py-2.5 rounded-lg border border-slate-700 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
