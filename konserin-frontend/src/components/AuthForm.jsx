import { useState } from "react";
export default function AuthForm({ locked, register, submit }) {
  const [signup, toggle] = useState(register);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await submit(
        signup ? "register" : "login",
        Object.fromEntries(new FormData(e.currentTarget)),
      );
    } catch (e) {
      setError(e.status ? e.message : "Tidak dapat terhubung ke server.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="form-section auth">
      <p className="eyebrow">AKUN KONSERIN</p>
      <h2>{signup ? "Buat akun" : "Login"}</h2>
      <p className="form-intro">
        {locked
          ? "Masuk untuk melanjutkan ke halaman konsermu."
          : "Bagikan jadwal konser dan kelola informasinya."}
      </p>
      <form className="concert-form" onSubmit={send}>
        {signup && (
          <label>
            Nama
            <input
              name="name"
              autoComplete="name"
              minLength={2}
              maxLength={80}
              required
            />
          </label>
        )}
        <label>
          Email
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Kata sandi
          <input
            type="password"
            name="password"
            autoComplete={signup ? "new-password" : "current-password"}
            minLength={8}
            maxLength={72}
            placeholder="Minimal 8 karakter"
            required
          />
        </label>
        {error && (
          <div role="alert" className="feedback error">
            {error}
          </div>
        )}
        <button className="submit-button" disabled={busy}>
          {busy ? "Memproses…" : signup ? "Daftar" : "Login"}
        </button>
        <button
          type="button"
          disabled={busy}
          className="nav-tab"
          onClick={() => {
            toggle(!signup);
            setError("");
          }}
        >
          {signup ? "Sudah punya akun? Login" : "Belum punya akun? Daftar"}
        </button>
      </form>
    </section>
  );
}
