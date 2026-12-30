import { useEffect, useMemo, useRef, useState } from "react";
import { filterConcerts, months, readCriteria } from "../concertFilters";
import AuthForm from "./AuthForm";
import ConcertCard from "./ConcertCard";
import "./ConcertAssistant.css";

const examples = [
  "K-Pop di Jakarta",
  "Rock bulan Januari 2027",
  "Purwokerto, maksimal 300 ribu",
];

function Sparkles() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6" />
    </svg>
  );
}

function Preview({ draft, onApply, reset }) {
  const empty = !(
    draft.genre ||
    draft.artist ||
    draft.location ||
    draft.year ||
    draft.month ||
    draft.maxBudget != null ||
    draft.keywords?.length
  );
  return (
    <form
      className="concert-form assistant-preview"
      aria-labelledby="preview-title"
      onSubmit={(event) => {
        event.preventDefault();
        onApply(readCriteria(event.currentTarget));
      }}
    >
      <div className="full-width">
        <h2 id="preview-title">Pratinjau kriteria</h2>
        <p role="status">
          {empty && draft.keywords && "AI belum menemukan kriteria. "}
          Periksa atau ubah draf ini. Kosongkan kolom yang ingin diabaikan.
        </p>
      </div>
      <label>
        Genre
        <input
          name="genre"
          maxLength={40}
          defaultValue={draft.genre}
          placeholder="Semua genre"
        />
      </label>
      <label>
        Artis
        <input
          name="artist"
          maxLength={100}
          defaultValue={draft.artist}
          placeholder="Semua artis"
        />
      </label>
      <label>
        Lokasi
        <input
          name="location"
          maxLength={100}
          defaultValue={draft.location}
          placeholder="Kota atau venue"
        />
      </label>
      <label>
        Bulan
        <select name="month" defaultValue={draft.month}>
          <option value="">Semua bulan</option>
          {months.map((month) => (
            <option key={month}>{month}</option>
          ))}
        </select>
      </label>
      <label>
        Tahun
        <input
          name="year"
          type="number"
          min="1000"
          max="9999"
          defaultValue={draft.year || ""}
          placeholder="Semua tahun"
        />
      </label>
      <label>
        Anggaran maksimal (Rp)
        <input
          name="maxBudget"
          type="number"
          min="0"
          max="2147483647"
          defaultValue={draft.maxBudget ?? ""}
          placeholder="Tanpa batas"
        />
      </label>
      <label className="full-width">
        Kata kunci tambahan
        <input
          name="keywords"
          maxLength={400}
          defaultValue={draft.keywords?.join(", ")}
          placeholder="Pisahkan dengan koma"
        />
      </label>
      <div className="form-actions full-width">
        <button className="submit-button">Terapkan Pencarian</button>
        <button type="button" className="nav-tab" onClick={reset}>
          Reset
        </button>
      </div>
    </form>
  );
}

function Results({ concerts, criteria, state, edit }) {
  const matches = useMemo(
    () => filterConcerts(concerts, criteria),
    [concerts, criteria],
  );
  const summary = [
    criteria.genre,
    criteria.artist,
    criteria.location,
    criteria.month,
    criteria.year,
    criteria.maxBudget !== null &&
      "Maks. Rp" + criteria.maxBudget.toLocaleString("id-ID"),
    ...criteria.keywords,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <section aria-labelledby="results-title" className="assistant-results">
      <div className="section-heading">
        <div>
          <h2 id="results-title">Hasil pencarian</h2>
          <p role="status">
            {!state && matches.length + " konser · "}
            {summary || "Semua kriteria"}
          </p>
        </div>
        <button type="button" className="action-button" onClick={edit}>
          Ubah kriteria
        </button>
      </div>
      {state ||
        (matches.length ? (
          <div className="concert-grid">
            {matches.map((concert) => (
              <ConcertCard key={concert.id} konser={concert} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>Belum ada konser yang cocok</h3>
            <p>
              Coba kosongkan genre, perluas lokasi, atau naikkan batas harga
              tiket.
            </p>
          </div>
        ))}
    </section>
  );
}

const errors = {
  400: "Isi deskripsi konser antara 1 dan 500 karakter.",
  401: "Sesi berakhir. Login lagi untuk menggunakan AI.",
  429: "Batas permintaan AI untuk tamu tercapai. Coba lagi dalam satu menit atau isi manual.",
  502: "AI gagal memproses deskripsi. Coba lagi atau isi kriteria secara manual.",
  503: "Layanan AI belum tersedia. Kamu tetap bisa mengisi kriteria secara manual.",
  504: "Waktu tunggu AI habis. Coba lagi atau isi kriteria secara manual.",
};

export default function ConcertAssistant({
  concerts,
  state,
  generate,
  authenticate,
  onLogin,
}) {
  const [description, setDescription] = useState("");
  const [draft, setDraft] = useState(null);
  const [applied, setApplied] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const pending = useRef(null);
  const input = useRef(null);
  const preview = useRef(null);
  const results = useRef(null);

  useEffect(() => () => pending.current?.abort(), []);

  function reset() {
    pending.current?.abort();
    setBusy(false);
    setError("");
    setDescription("");
    setDraft(null);
    setApplied(null);
    requestAnimationFrame(() => input.current?.focus());
  }

  function showDraft(criteria) {
    setDraft(criteria);
    requestAnimationFrame(() => preview.current?.focus());
  }

  async function submit(event) {
    event.preventDefault();
    if (!generate) {
      setNeedsLogin(true);
      window.scrollTo(0, 0);
      return;
    }
    if (!description.trim() || busy) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    setDraft(null);
    try {
      const criteria = await generate(description.trim(), controller.signal);
      if (!controller.signal.aborted) showDraft(criteria);
    } catch (e) {
      if (!controller.signal.aborted) {
        setError(
          errors[e.status] ||
            "Tidak dapat terhubung ke server. Periksa koneksi dan coba lagi.",
        );
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  if (needsLogin)
    return (
      <>
        <button
          className="nav-tab assistant-back"
          onClick={() => setNeedsLogin(false)}
        >
          ← Kembali ke Asisten AI
        </button>
        <AuthForm
          locked
            intro="Login atau masuk sebagai tamu untuk menggunakan AI. Deskripsi konsermu akan tetap tersedia."
          submit={authenticate}
          onSuccess={(session) => {
            setNeedsLogin(false);
            onLogin(session);
          }}
        />
      </>
    );

  return (
    <section className="assistant" aria-labelledby="assistant-title">
      <div className="assistant-banner">
        <p className="eyebrow">
          <Sparkles /> ASISTEN KONSERIN
        </p>
        <h1 id="assistant-title">
          AI Concert Assistant<span>.</span>
        </h1>
        <p>
          Ceritakan konser yang kamu cari. Periksa draf dari AI sebelum
          menerapkan pencarian.
        </p>
      </div>
      <form className="assistant-prompt" onSubmit={submit}>
        <label htmlFor="concert-description">
          Konser seperti apa yang ingin kamu tonton?
        </label>
        <textarea
          ref={input}
          id="concert-description"
          rows={3}
          maxLength={500}
          required
          disabled={busy}
          placeholder="Misalnya, saya ingin menonton konser pop di Jakarta dengan budget maksimal 500 ribu."
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            setError("");
          }}
        />
        <div className="assistant-examples">
          {examples.map((example) => (
            <button
              key={example}
              type="button"
              className="filter-pill"
              disabled={busy}
              onClick={() => {
                setDescription(example);
                setError("");
                input.current.focus();
              }}
            >
              {example}
            </button>
          ))}
          <span>{description.length}/500</span>
        </div>
        <div className="assistant-actions">
          <button
            className="submit-button"
            disabled={busy || !description.trim()}
            aria-live="polite"
          >
            {busy ? <span className="assistant-spinner" /> : <Sparkles />}
            {busy ? "Memproses…" : "Generate dengan AI"}
          </button>
          <button
            type="button"
            className="cancel-button"
            disabled={busy}
            onClick={() => {
              setError("");
              if (draft) preview.current.focus();
              else showDraft({});
            }}
          >
            {draft ? "Lihat draf" : "Isi manual"}
          </button>
          <button type="button" className="nav-tab" onClick={reset}>
            Reset
          </button>
        </div>
        {!generate && (
          <p>
            Login atau masuk sebagai tamu untuk menggunakan AI. Kamu juga bisa
            mengisi kriteria sendiri tanpa login.
          </p>
        )}
        {error && (
          <div className="feedback error" role="alert">
            {error}
          </div>
        )}
      </form>
      {draft && (
        <div className="assistant-anchor" ref={preview} tabIndex={-1}>
          <Preview
            draft={draft}
            reset={reset}
            onApply={(criteria) => {
              setApplied(criteria);
              requestAnimationFrame(() => results.current?.focus());
            }}
          />
        </div>
      )}
      {applied && (
        <div className="assistant-anchor" ref={results} tabIndex={-1}>
          <Results
            concerts={concerts}
            state={state}
            criteria={applied}
            edit={() => (draft ? preview.current.focus() : showDraft(applied))}
          />
        </div>
      )}
    </section>
  );
}
