import { useState, useEffect, useEffectEvent } from "react";
import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";
import ConcertList from "./components/ConcertList";
import ConcertAssistant from "./components/ConcertAssistant";
import ConcertForm from "./components/ConcertForm";
import ConcertManageSection from "./components/ConcertManageSection";
import AuthForm from "./components/AuthForm";
import PasswordRecovery from "./components/PasswordRecovery";
import "./App.css";

const concerts = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:3000/concerts" : "/concerts")
).replace(/\/$/, "");
const api = concerts.replace(/\/concerts$/, "");
const auth = api + "/auth/";
const saved = JSON.parse(sessionStorage.getItem("session") || "null");
function readRoute() {
  const [page, params] = location.hash.slice(1).split("?");
  return {
    page: page || "beranda",
    resetToken: page === "reset-password" ? new URLSearchParams(params).get("token") : null,
  };
}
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

async function authenticate(mode, payload, signal) {
  try {
    if (mode === "guest") {
      const timeout = AbortSignal.timeout(15000);
      signal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    }
    const result = await request(auth + mode, { method: "POST", payload, signal });
    return { ...result, expires: Date.now() + result.expiresIn * 1000 };
  } catch (error) {
    if (mode !== "guest") throw error;
    throw new Error(
      error.status === 429
        ? "Terlalu banyak permintaan. Coba lagi dalam satu menit."
        : "Gagal masuk sebagai tamu. Periksa koneksi atau coba lagi nanti.",
    );
  }
}

function GuestEntry({ session, onSuccess }) {
  const [error, setError] = useState("");
  const finish = useEffectEvent(onSuccess);
  useEffect(() => {
    if (error) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const current =
          session ?? (await authenticate("guest", undefined, controller.signal));
        if (!controller.signal.aborted) finish(current);
      } catch (e) {
        if (!controller.signal.aborted) setError(e.message);
      }
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [session, error]);
  return (
    <section className="form-section auth">
      <p className="eyebrow">AKUN KONSERIN</p>
      {error ? (
        <>
          <p role="alert" className="feedback error">{error}</p>
          <button className="submit-button" onClick={() => setError("")}>
            Coba lagi
          </button>{" "}
          <a className="forgot-link" href="#login">Login dengan email</a>
        </>
      ) : (
        <h2 role="status">{session ? "Membuka Konserin…" : "Masuk sebagai tamu…"}</h2>
      )}
    </section>
  );
}

export default function App() {
  const [session, setSession] = useState(() =>
    saved?.expires > Date.now() ? saved : null,
  );
  const [{ page, resetToken }, setRoute] = useState(readRoute);
  const [search, setSearch] = useState(getSearch);
  const [category, setCategory] = useState("Semua");
  const [status, setStatus] = useState("Semua");
  const [sort, setSort] = useState("default");
  const [response, setResponse] = useState(null);
  const [version, refresh] = useState(0);
  const [notice, notify] = useState("");
  const mine = page === "kelola";
  const locked = mine || page === "tambah";
  const assistant = page === "asisten";
  const recovery = page === "lupa-sandi" || page === "reset-password";
  const browse = !locked && !recovery && !["login", "daftar", "tamu"].includes(page);
  const home = browse && !assistant;
  const query = home ? search.trim() : "";
  const resource = JSON.stringify([mine, query, version]);
  const loading = response?.resource !== resource;
  const items = loading ? [] : response.items;
  const error = loading ? "" : response.error;
  function navigate(to) {
    notify("");
    location.hash = to;
    setRoute(readRoute());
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
      setRoute(readRoute());
      setSearch(getSearch());
    }
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  useEffect(() => {
    if (page === "reset-password" && location.hash.includes("?")) {
      history.replaceState(null, "", "#reset-password");
    }
  }, [page, resetToken]);
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(logout, session.expires - Date.now());
    return () => clearTimeout(timer);
  }, [session]);
  useEffect(() => {
    if (!browse && !(mine && session)) return;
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
              token: mine || session?.isGuest ? session.accessToken : null,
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
  }, [browse, mine, query, session, resource]);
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
  function startSession(current) {
    sessionStorage.setItem("session", JSON.stringify(current));
    setSession(current);
    refresh((n) => n + 1);
    if (page === "tamu") history.replaceState(null, "", "#beranda");
    navigate(locked || assistant ? page : "beranda");
  }
  async function generateCriteria(description, signal) {
    try {
      return await request(api + "/api/ai/concert-assistant", {
        method: "POST",
        payload: { description },
        token: session.accessToken,
        signal,
      });
    } catch (error) {
      if (error.status === 401) logout();
      throw error;
    }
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
        {session?.isGuest && (locked || home) && (
          <p className="guest-note">
            <strong>Mode tamu</strong> · Konser yang kamu buat hanya terlihat di
            sesi ini. Sesi berakhir saat logout, tab ditutup, atau setelah 24 jam.
          </p>
        )}
        {page === "tamu" ? (
          <GuestEntry session={session} onSuccess={startSession} />
        ) : recovery ? (
          <PasswordRecovery
            key={page}
            reset={page === "reset-password"}
            token={resetToken}
            send={(path, payload) => request(auth + path, { method: "POST", payload })}
            onReset={logout}
            go={navigate}
          />
        ) : assistant ? (
          <ConcertAssistant
            concerts={items}
            state={state}
            generate={session ? generateCriteria : null}
            authenticate={authenticate}
            onLogin={startSession}
          />
        ) : (!session && locked) || (!locked && !browse) ? (
          <AuthForm
            key={page}
            locked={locked}
            register={page === "daftar"}
            allowGuest={!session}
            submit={authenticate}
            onSuccess={startSession}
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
