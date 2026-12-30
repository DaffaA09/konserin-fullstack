import { useEffect, useRef, useState } from "react";
export default function AuthForm({ locked, register, submit, onSuccess, intro, allowGuest = true }) {
  const dialog = useRef(null);
  const pending = useRef(null);
  useEffect(() => () => pending.current?.abort(), []);
  const [login, setLogin] = useState(null);
  useEffect(() => {
    if (!login) return;
    const popup = dialog.current;
    popup.showModal();
    const timer = setTimeout(() => popup.close(), 2000);
    return () => clearTimeout(timer);
  }, [login]);
  const [signup, toggle] = useState(register);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function send(mode, data) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(mode);
    setError("");
    try {
      const result = await submit(mode, data, controller.signal);
      if (controller.signal.aborted) return;
      if (mode === "login") setLogin(result);
      else onSuccess(result);
    } catch (e) {
      if (!controller.signal.aborted)
        setError(mode === "guest" || e.status ? e.message : "Tidak dapat terhubung ke server.");
    } finally {
      pending.current = null;
      setBusy("");
    }
  }
  return (
    <section className="form-section auth">
      <p className="eyebrow">AKUN KONSERIN</p>
      <h2>{signup ? "Buat akun" : "Login"}</h2>
      <p className="form-intro">
        {intro ?? (locked
          ? "Masuk untuk melanjutkan ke halaman konsermu."
          : "Bagikan jadwal konser dan kelola informasinya.")}
      </p>
      <form className="concert-form" onSubmit={(e) => {
        e.preventDefault();
        send(signup ? "register" : "login", Object.fromEntries(new FormData(e.currentTarget)));
      }}>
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
        {!signup && (
          <a href="#lupa-sandi" className="forgot-link">
            Lupa kata sandi?
          </a>
        )}
        {error && (
          <div role="alert" className="feedback error">
            {error}
          </div>
        )}
        <button className="submit-button" disabled={!!busy}>
          {busy && busy !== "guest" ? "Memproses…" : signup ? "Daftar" : "Login"}
        </button>
        {allowGuest && (
          <div className="guest-access">
            <span>atau</span>
            <button
              type="button"
              className="cancel-button"
              disabled={!!busy}
              onClick={() => send("guest")}
            >
              {busy === "guest" ? "Menyiapkan sesi…" : "Masuk sebagai tamu"}
            </button>
            <small>Tanpa email atau kata sandi. Konser uji hanya terlihat di sesi ini.</small>
          </div>
        )}
        <button
          type="button"
          disabled={!!busy}
          className="nav-tab"
          onClick={() => {
            toggle(!signup);
            setError("");
          }}
        >
          {signup ? "Sudah punya akun? Login" : "Belum punya akun? Daftar"}
        </button>
      </form>
      {login && (
        <dialog
          className="account-dialog login-success"
          ref={dialog}
          aria-labelledby="login-success-title"
          aria-describedby="login-success-message"
          onClose={() => onSuccess(login)}
        >
          <svg
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m5 12 4 4L19 6" />
          </svg>
          <h2 id="login-success-title">Login berhasil!</h2>
          <p id="login-success-message">
            Selamat datang kembali, {login.name}!
          </p>
          <button
            className="submit-button"
            onClick={() => dialog.current.close()}
          >
            {locked ? "Lanjutkan" : "Ke Beranda"}
          </button>
        </dialog>
      )}
    </section>
  );
}
