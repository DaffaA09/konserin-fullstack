import { useRef, useState } from "react";

export default function Navbar({ page, go, session, logout }) {
  const [open, setOpen] = useState(false);
  const logoutDialog = useRef(null);
  const current = page.startsWith("show-") ? "konser" : page;

  function sectionLink(to, label) {
    return (
      <a
        href={"#" + to}
        aria-current={current === to ? "location" : undefined}
        onClick={(event) => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
            return;
          event.preventDefault();
          setOpen(false);
          go(to);
        }}
      >
        {label}
      </a>
    );
  }

  function link(to, label, style = "nav-tab") {
    return (
      <button
        className={style + (current === to ? " active" : "")}
        aria-current={
          current === to && style !== "brand brand-button" ? "page" : undefined
        }
        onClick={() => {
          go(to);
          setOpen(false);
        }}
      >
        {label}
      </button>
    );
  }
  return (
    <header
      className="navbar"
      onKeyDown={(e) => {
        if (e.key === "Escape" && !logoutDialog.current?.open) setOpen(false);
      }}
    >
      {link(
        "beranda",
        <>
          Konserin<span>.</span>
        </>,
        "brand brand-button",
      )}
      <button
        className="menu nav-tab"
        aria-expanded={open}
        aria-controls="navigation"
        aria-label="Menu navigasi"
        onClick={() => setOpen(!open)}
      >
        {open ? "×" : "☰"}
      </button>
      <div id="navigation" className={open ? "navigation open" : "navigation"}>
        <nav aria-label="Navigasi utama">
          <div className="nav-sections">
            {sectionLink("beranda", "Beranda")}
            {sectionLink("konser", "Daftar Konser")}
            {sectionLink("asisten", "Asisten AI")}
            {session && sectionLink("kelola", "Konser Saya")}
          </div>
          {link("tambah", "+ Tambah Konser", "nav-add")}
        </nav>
        <div className="account">
          {session ? (
            <>
              <strong className="profile">{session.name}</strong>
              <button
                className="submit-button"
                aria-haspopup="dialog"
                onClick={() => logoutDialog.current.showModal()}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              {["beranda", "konser"].includes(page) && link("tamu", "Tamu")}
              {link("login", "Login", "submit-button")}
              {link("daftar", "Daftar", "cancel-button")}
            </>
          )}
        </div>
      </div>
      {session && (
        <dialog
          ref={logoutDialog}
          className="account-dialog"
          aria-labelledby="logout-title"
          aria-describedby="logout-message"
        >
          <svg
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M10 12h11m-5-5 5 5-5 5" />
          </svg>
          <h2 id="logout-title">Yakin ingin logout?</h2>
          <p id="logout-message">
            {session.isGuest
              ? "Setelah logout, kamu tidak bisa membuka kembali konser yang dibuat dalam sesi tamu ini."
              : "Kamu perlu login lagi untuk menambah atau mengelola konser."}
          </p>
          <div>
            <button
              className="cancel-button"
              onClick={() => logoutDialog.current.close()}
            >
              Batal
            </button>
            <button
              className="submit-button"
              onClick={() => {
                logoutDialog.current.close();
                setOpen(false);
                logout();
              }}
            >
              Ya, logout
            </button>
          </div>
        </dialog>
      )}
    </header>
  );
}
