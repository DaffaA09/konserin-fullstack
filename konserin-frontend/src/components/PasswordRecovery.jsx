import { useState } from "react";
import "./PasswordRecovery.css";

export default function PasswordRecovery({ reset, token, send, onReset, go }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const invalid = reset && !/^[\w-]{43}$/.test(token ?? "");

  async function submit(event) {
    event.preventDefault();
    if (busy || invalid) return;
    const form = new FormData(event.currentTarget);
    const password = form.get("password");
    if (reset && password !== form.get("confirm")) {
      setError("Kedua kata sandi belum sama.");
      return;
    }
    if (
      reset &&
      (!password.trim() || new TextEncoder().encode(password).length > 72)
    ) {
      setError("Kata sandi tidak boleh kosong atau melebihi 72 byte.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (reset) {
        await send("reset-password", { token, password });
        onReset();
      } else {
        await send("forgot-password", { email: form.get("email").trim() });
      }
      setDone(true);
    } catch (e) {
      if (e.status === 429)
        setError("Terlalu banyak percobaan. Coba lagi dalam satu menit.");
      else if (e.status === 400 || e.status === 503) setError(e.message);
      else setError("Permintaan gagal diproses. Coba lagi nanti.");
    } finally {
      setBusy(false);
    }
  }

  const title = invalid
    ? "Tautan tidak valid"
    : done
      ? reset
        ? "Kata sandi berhasil diubah"
        : "Periksa emailmu"
      : reset
        ? "Buat kata sandi baru"
        : "Lupa kata sandi?";
  const description = invalid
    ? "Tautan tidak lengkap. Buka kembali tautan di email atau minta tautan baru."
    : done
      ? reset
        ? "Semua sesi sebelumnya sudah berakhir. Login dengan kata sandi barumu."
        : "Jika email terdaftar, kami akan mengirim tautan yang berlaku selama 15 menit. Cek juga folder spam. Tunggu satu menit sebelum meminta tautan lagi."
      : reset
        ? "Gunakan minimal 8 karakter. Setelah disimpan, kamu perlu login lagi di semua perangkat."
        : "Masukkan email akun Konserin untuk menerima tautan pengaturan ulang kata sandi.";

  return (
    <section
      className="form-section auth recovery"
      aria-labelledby="recovery-title"
    >
      <p className="eyebrow">AKUN KONSERIN</p>
      <h2 id="recovery-title">{title}</h2>
      <p className="form-intro" role="status">
        {description}
      </p>
      {done || invalid ? (
        <div className="recovery-actions">
          {invalid && (
            <button className="submit-button" onClick={() => go("lupa-sandi")}>
              Minta tautan baru
            </button>
          )}
          <button
            className={invalid ? "nav-tab" : "submit-button"}
            onClick={() => go("login")}
          >
            Kembali ke login
          </button>
          {done && !reset && (
            <button className="nav-tab" onClick={() => setDone(false)}>
              Kirim ulang atau ubah email
            </button>
          )}
        </div>
      ) : (
        <form
          className="concert-form"
          onSubmit={submit}
          onChange={() => setError("")}
        >
          {reset ? (
            <>
              <label>
                Kata sandi baru
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  placeholder="Minimal 8 karakter"
                />
              </label>
              <label>
                Konfirmasi kata sandi
                <input
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  placeholder="Ulangi kata sandi baru"
                />
              </label>
            </>
          ) : (
            <label>
              Email
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="nama@contoh.com"
                maxLength={254}
                required
              />
            </label>
          )}
          {error && (
            <div className="feedback error" role="alert">
              {error}
            </div>
          )}
          <button className="submit-button" disabled={busy}>
            {busy ? "Memproses…" : reset ? "Simpan kata sandi" : "Kirim tautan"}
          </button>
          {reset && error && (
            <button
              type="button"
              className="nav-tab"
              disabled={busy}
              onClick={() => go("lupa-sandi")}
            >
              Minta tautan baru
            </button>
          )}
          <button
            type="button"
            className="nav-tab"
            disabled={busy}
            onClick={() => go("login")}
          >
            Kembali ke login
          </button>
        </form>
      )}
    </section>
  );
}
