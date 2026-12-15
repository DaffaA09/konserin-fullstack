import { useState } from "react";

export default function Navbar({ page, go, session, logout }) {
  const [open, setOpen] = useState(false);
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
        if (e.key === "Escape") setOpen(false);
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
            {session && sectionLink("kelola", "Konser Saya")}
          </div>
          {link("tambah", "+ Tambah Konser", "nav-add")}
        </nav>
        <div className="account">
          {session ? (
            <>
              <strong className="profile">{session.name}</strong>
              <button
                className="nav-tab"
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              {link("login", "Login", "submit-button")}
              {link("daftar", "Daftar", "cancel-button")}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
