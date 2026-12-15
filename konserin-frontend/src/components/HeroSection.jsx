export default function HeroSection({ go }) {
  return (
    <section className="hero" id="beranda">
      <div className="container">
        <p className="eyebrow">JADWAL KONSER INDONESIA</p>
        <h1>
          Temukan konser
          <br />
          favoritmu<span>.</span>
        </h1>
        <p className="hero-text">
          Cari jadwal, lokasi, dan harga tiket dalam satu tempat.
        </p>

        <div className="hero-actions">
          <button className="submit-button" onClick={() => go("konser")}>
            Lihat konser ↓
          </button>
          <button className="hero-add" onClick={() => go("tambah")}>
            + Tambah Konser
          </button>
        </div>
      </div>
    </section>
  );
}
