import { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";
import ConcertList from "./components/ConcertList";
import ConcertForm from "./components/ConcertForm";
import ConcertManageSection from "./components/ConcertManageSection";
import AuthForm from "./components/AuthForm";
import "./App.css";

const concerts = (
  import.meta.env.VITE_API_URL || "http://localhost:3000/concerts"
).replace(/\/$/, "");
const auth = concerts.replace(/\/concerts$/, "") + "/auth/";
const saved = JSON.parse(sessionStorage.getItem("session") || "null");
const getPage = () => location.hash.slice(1) || "beranda";
const getSearch = () =>
  new URLSearchParams(location.search).get("search") || "";

async function request(url, { method = "GET", payload, token, signal } = {}) {
  const response = await fetch(url, {
    method,
    signal,
    headers: {
      ...(payload && { "Content-Type": "application/json" }),
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok)
    throw Object.assign(
      new Error([data.message].flat().join(", ") || "Permintaan gagal"),
      { status: response.status },
    );
  return data;
}

export default function App() {
  const [session, setSession] = useState(() =>
    saved?.expires > Date.now() ? saved : null,
  );
  const [page, setPage] = useState(getPage);
  const [search, setSearch] = useState(getSearch);
  const [category, setCategory] = useState("Semua");
  const [status, setStatus] = useState("Semua");
  const [sort, setSort] = useState("default");
  const [response, setResponse] = useState(null);
  const [version, refresh] = useState(0);
  const [notice, notify] = useState("");
  const mine = page === "kelola";
  const locked = mine || page === "tambah";
  const home = !locked && !["login", "daftar"].includes(page);
  const query = home ? search.trim() : "";
  const resource = JSON.stringify([mine, query, version]);
  const loading = response?.resource !== resource;
  const items = loading ? [] : response.items;
  const error = loading ? "" : response.error;
  function navigate(to) {
    notify("");
    location.hash = to;
    setPage(to);
    window.scrollTo(0, 0);
    if (to === "konser")
      requestAnimationFrame(() =>
        document.getElementById("konser")?.scrollIntoView(),
      );
  }
  function logout() {
    sessionStorage.removeItem("session");
    setSession(null);
    setResponse(null);
  }
  useEffect(() => {
    function sync() {
      setPage(getPage());
      setSearch(getSearch());
    }
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(logout, session.expires - Date.now());
    return () => clearTimeout(timer);
  }, [session]);
  useEffect(() => {
    if (!home && !(mine && session)) return;
    const controller = new AbortController();

    const timer = setTimeout(
      async () => {
        try {
          const results = await request(
            concerts +
              (mine
                ? "/mine"
                : query
                  ? "?search=" + encodeURIComponent(query)
                  : ""),
            {
              signal: controller.signal,
              token: mine ? session.accessToken : null,
            },
          );
          if (!controller.signal.aborted) {
            setResponse({ resource, items: results });
          }
        } catch (e) {
          if (!controller.signal.aborted) {
            if (e.status === 401) logout();
            else
              setResponse({
                resource,
                items: [],
                error: "Gagal memuat konser. Periksa koneksi dan coba lagi.",
              });
          }
        }
      },
      query ? 350 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [home, mine, query, session, resource]);
  function changeSearch(value) {
    setSearch(value);
    const url = new URL(location.href);
    if (value) url.searchParams.set("search", value);
    else url.searchParams.delete("search");
    history.replaceState(null, "", url);
  }
  function reset() {
    changeSearch("");
    setCategory("Semua");
    setStatus("Semua");
    setSort("default");
  }
  async function authenticate(mode, payload) {
    const result = await request(auth + mode, { method: "POST", payload });
    const current = {
      ...result,
      expires: Date.now() + result.expiresIn * 1000,
    };
    sessionStorage.setItem("session", JSON.stringify(current));
    setSession(current);
    refresh((n) => n + 1);
    navigate(locked ? page : "beranda");
  }
  async function save(method, id, payload) {
    try {
      await request(concerts + (id ? "/" + id : ""), {
        method,
        payload,
        token: session.accessToken,
      });
      refresh((n) => n + 1);
      if (method === "POST") {
        reset();
        navigate("kelola");
      }
      notify(
        "Konser berhasil " +
          { POST: "ditambahkan", PATCH: "diperbarui", DELETE: "dihapus" }[
            method
          ] +
          ".",
      );
      return true;
    } catch (e) {
      if (e.status === 401) logout();
      throw new Error(
        e.status ? e.message : "Tidak dapat terhubung ke server.",
      );
    }
  }
  const visible = items.filter(
    (i) =>
      (category === "Semua" || i.category === category) &&
      (status === "Semua" || i.status === status),
  );
  if (sort !== "default")
    visible.sort((a, b) =>
      sort === "date-asc"
        ? a.date.localeCompare(b.date)
        : (a.ticketPrice - b.ticketPrice) * (sort === "price-asc" ? 1 : -1),
    );
  const state = loading ? (
    <p className="empty-state" role="status">
      Memuat konser…
    </p>
  ) : error ? (
    <div className="empty-state" role="alert">
      {error}{" "}
      <button className="action-button" onClick={() => refresh((n) => n + 1)}>
        Coba lagi
      </button>
    </div>
  ) : null;
  return (
    <>
      <Navbar
        page={page}
        session={session}
        go={navigate}
        logout={() => {
          logout();
          navigate("beranda");
        }}
      />
      {home && <HeroSection go={navigate} />}
      <main className="container">
        {notice && (
          <div className="feedback success" role="status">
            {notice}
            <button
              className="feedback-close"
              aria-label="Tutup"
              onClick={() => notify("")}
            >
              ×
            </button>
          </div>
        )}
        {(!session && locked) || (!locked && !home) ? (
          <AuthForm
            key={page}
            locked={locked}
            register={page === "daftar"}
            submit={authenticate}
          />
        ) : mine ? (
          state || (
            <ConcertManageSection
              konser={items}
              onUpdateKonser={(id, data) => save("PATCH", id, data)}
              onDeleteKonser={(item) => save("DELETE", item.id)}
            />
          )
        ) : locked ? (
          <ConcertForm onTambahKonser={(data) => save("POST", null, data)} />
        ) : (
          <>
            <ConcertList
              state={state}
              konser={visible}
              totalKonser={items.length}
              searchQuery={search}
              onSearchChange={changeSearch}
              categoryFilter={category}
              statusFilter={status}
              sortBy={sort}
              onCategoryChange={setCategory}
              onStatusChange={setStatus}
              onSortChange={setSort}
              onResetFilters={reset}
            />
            {!state && items.length > 0 && (
              <section className="stats-grid">
                {[
                  "Total konser",
                  "Lokal",
                  "Internasional",
                  "Tiket tersedia",
                ].map((label, i) => (
                  <div className="stat-card" key={label}>
                    <span className="stat-label">{label}</span>
                    <strong>
                      {
                        items.filter(
                          (x) =>
                            [
                              true,
                              x.category === "Lokal",
                              x.category === "Internasional",
                              x.status === "Tersedia",
                            ][i],
                        ).length
                      }
                    </strong>
                  </div>
                ))}
              </section>
            )}
          </>
        )}
      </main>
      <footer className="footer">
        <b>Konserin.</b> © 2026 · Informasi konser musik di Indonesia{" "}
        <a href="#beranda">Beranda</a> <a href="#konser">Daftar Konser</a>
      </footer>
    </>
  );
}
