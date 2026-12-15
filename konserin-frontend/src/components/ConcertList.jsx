import { useState, useSyncExternalStore } from "react";
import ConcertCard from "./ConcertCard";

const compactSearch = window.matchMedia("(max-width: 399px)");
function subscribeToWidth(callback) {
  compactSearch.addEventListener("change", callback);
  return () => compactSearch.removeEventListener("change", callback);
}
function ConcertList({
  konser,
  totalKonser,
  state,
  searchQuery,
  onSearchChange,
  categoryFilter,
  statusFilter,
  sortBy,
  onCategoryChange,
  onStatusChange,
  onSortChange,
  onResetFilters,
}) {
  const compact = useSyncExternalStore(
    subscribeToWidth,
    () => compactSearch.matches,
  );
  const [today] = useState(() =>
    new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" }),
  );
  const featured = konser
    .filter((item) => item.status === "Tersedia" && item.date >= today)
    .slice(0, 3);
  const hasActiveFilter =
    Boolean(searchQuery) ||
    categoryFilter !== "Semua" ||
    statusFilter !== "Semua";

  return (
    <section className="concert-section" id="konser">
      <div className="section-heading">
        <div>
          <p className="eyebrow">JADWAL PILIHAN</p>
          <h2>{searchQuery ? "Hasil pencarian" : "Daftar Konser"}</h2>
        </div>
        <div className="section-meta">
          {hasActiveFilter && (
            <button
              type="button"
              className="reset-search"
              onClick={onResetFilters}
            >
              Reset filter
            </button>
          )}
          <span className="count">
            {hasActiveFilter
              ? `${konser.length} dari ${totalKonser} konser`
              : `${konser.length} konser`}
          </span>
        </div>
      </div>

      <form
        className="concert-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          document.getElementById("konser").scrollIntoView();
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
        <input
          aria-label="Cari konser"
          enterKeyHint="search"
          maxLength={120}
          placeholder={
            compact
              ? "Konser, artis, atau kota"
              : "Cari konser, artis, atau lokasi favoritmu..."
          }
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            className="feedback-close"
            aria-label="Hapus pencarian"
            onClick={() => onSearchChange("")}
          >
            ×
          </button>
        )}
        <button className="submit-button">Cari</button>
      </form>
      {!state && !hasActiveFilter && featured.length > 0 && (
        <aside className="featured">
          <b>Konser pilihan</b>
          {featured.map((item) => (
            <a key={item.id} href={"#show-" + item.id}>
              {item.name}
            </a>
          ))}
        </aside>
      )}
      <div className="filter-bar">
        <div className="filter-pills" role="group" aria-label="Filter kategori">
          {["Semua", "Lokal", "Internasional"].map((category) => (
            <button
              key={category}
              type="button"
              className={`filter-pill ${categoryFilter === category ? "active" : ""}`}
              onClick={() => onCategoryChange(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="filter-controls">
          <select
            aria-label="Filter status tiket"
            value={statusFilter}
            onChange={(event) => onStatusChange(event.target.value)}
          >
            <option value="Semua">Semua status</option>
            <option value="Tersedia">Tersedia</option>
            <option value="Segera hadir">Segera hadir</option>
            <option value="Habis">Habis</option>
          </select>

          <select
            aria-label="Urutkan konser"
            value={sortBy}
            onChange={(event) => onSortChange(event.target.value)}
          >
            <option value="default">Urutan default</option>
            <option value="date-asc">Tanggal terdekat</option>
            <option value="price-asc">Harga termurah</option>
            <option value="price-desc">Harga termahal</option>
          </select>
        </div>
      </div>

      {state ? (
        state
      ) : konser.length === 0 ? (
        <p className="empty-state">
          {hasActiveFilter
            ? "Konser yang kamu cari belum ditemukan. Coba gunakan kata kunci atau filter lain."
            : "Belum ada data konser"}
        </p>
      ) : (
        <div className="concert-grid">
          {konser.map((item) => (
            <ConcertCard key={item.id} konser={item} />
          ))}
        </div>
      )}
    </section>
  );
}

export default ConcertList;
