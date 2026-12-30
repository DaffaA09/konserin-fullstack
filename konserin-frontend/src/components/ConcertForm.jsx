import { useEffect, useRef, useState } from "react";

const formAwal = {
  venue: "",
  posterUrl: "",
  ticketUrl: "",
  name: "",
  artist: "",
  category: "Lokal",
  date: "",
  time: "",
  location: "",
  ticketPrice: "",
  preSale: "",
  generalSale: "",
  status: "Tersedia",
  description: "",
};

function PosterPreview({ url }) {
  const dialog = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 350);
    return () => clearTimeout(timer);
  }, []);
  if (!ready) return null;
  if (failed)
    return (
      <small role="status" className="poster-error">
        Poster tidak bisa dimuat. Periksa URL gambar.
      </small>
    );
  return (
    <>
      <button
        type="button"
        className="poster-thumb"
        aria-label="Perbesar poster"
        title="Perbesar poster"
        aria-haspopup="dialog"
        onClick={() => dialog.current.showModal()}
      >
        <img
          src={url}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      </button>
      <dialog
        ref={dialog}
        className="poster-dialog"
        aria-label="Pratinjau poster"
      >
        <button
          type="button"
          className="cancel-button"
          onClick={() => dialog.current.close()}
        >
          Tutup ×
        </button>
        <img alt="Pratinjau poster" src={url} referrerPolicy="no-referrer" />
      </dialog>
    </>
  );
}

function ConcertForm({ onTambahKonser, concert, onCancel }) {
  const [form, setForm] = useState({ ...formAwal, ...concert });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);

    const payload = {
      name: form.name.trim(),
      artist: form.artist.trim(),
      category: form.category,
      date: form.date,
      location: form.location.trim(),
      ticketPrice: Number(form.ticketPrice),
      status: form.status,
    };
    for (const field of [
      "time",
      "preSale",
      "generalSale",
      "description",
      "venue",
      "posterUrl",
      "ticketUrl",
    ]) {
      payload[field] = form[field].trim() || null;
    }
    setError("");
    try {
      await onTambahKonser(payload);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="form-section" id="tambah-konser">
      <p className="eyebrow">PUNYA INFO KONSER?</p>
      <h2>{concert ? "Ubah konser" : "Tambah ke jadwal"}</h2>
      <p className="form-intro">
        Isi informasi dasar konser untuk ditampilkan di daftar.
      </p>
      <form className="concert-form" onSubmit={handleSubmit}>
        <label>
          Nama konser
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            minLength={3}
            required
          />
        </label>
        <label>
          Artis atau band
          <input
            name="artist"
            value={form.artist}
            onChange={handleChange}
            minLength={2}
            required
          />
        </label>
        <label>
          Kategori
          <select name="category" value={form.category} onChange={handleChange}>
            <option>Lokal</option>
            <option>Internasional</option>
          </select>
        </label>
        <label>
          Tanggal
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            required
          />
        </label>
        <label>
          Waktu
          <input
            type="time"
            name="time"
            value={form.time}
            onChange={handleChange}
          />
        </label>
        <label>
          Lokasi dan kota
          <input
            name="location"
            value={form.location}
            onChange={handleChange}
            minLength={3}
            required
          />
        </label>
        <label>
          Nama venue
          <input
            name="venue"
            value={form.venue}
            onChange={handleChange}
            maxLength={200}
          />
        </label>
        <label>
          Link pembelian tiket
          <input
            type="url"
            pattern="https?://.+"
            name="ticketUrl"
            value={form.ticketUrl}
            onChange={handleChange}
            placeholder="https://"
          />
        </label>
        <div className="poster-field">
          <label>
            URL poster
            <input
              type="url"
              pattern="https?://.+"
              name="posterUrl"
              value={form.posterUrl}
              onChange={handleChange}
              placeholder="https://"
            />
          </label>
          {/^https?:\/\/\S+/i.test(form.posterUrl.trim()) && (
            <PosterPreview key={form.posterUrl} url={form.posterUrl.trim()} />
          )}
        </div>
        <label>
          Harga tiket mulai (Rp)
          <input
            type="number"
            name="ticketPrice"
            min="0"
            max="2147483647"
            placeholder="Contoh: 250000"
            value={form.ticketPrice}
            onChange={handleChange}
            required
          />
        </label>
        <label>
          Jadwal pre-sale
          <input
            type="date"
            name="preSale"
            value={form.preSale}
            onChange={handleChange}
          />
        </label>
        <label>
          Jadwal general sale
          <input
            type="date"
            name="generalSale"
            value={form.generalSale}
            onChange={handleChange}
          />
        </label>
        <label>
          Status tiket
          <select name="status" value={form.status} onChange={handleChange}>
            <option>Tersedia</option>
            <option>Segera hadir</option>
            <option>Habis</option>
          </select>
        </label>
        <label className="full-width">
          Deskripsi
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows="3"
            maxLength={5000}
          />
        </label>
        {error && (
          <div className="full-width feedback error" role="alert">
            {error}
          </div>
        )}
        {concert && (
          <button className="cancel-button" type="button" onClick={onCancel}>
            Batal
          </button>
        )}
        <button className="submit-button" type="submit" disabled={submitting}>
          {submitting
            ? "Menyimpan..."
            : concert
              ? "Simpan perubahan"
              : "Tambah konser"}
        </button>
      </form>
    </section>
  );
}

export default ConcertForm;
