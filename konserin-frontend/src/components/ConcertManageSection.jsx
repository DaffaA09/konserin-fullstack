import { useState } from "react";
import ConcertForm from "./ConcertForm";
function ConcertManageSection({ konser, onUpdateKonser, onDeleteKonser }) {
  const [editingConcert, setEditingConcert] = useState(null);
  const [confirmDeleteConcert, setConfirmDeleteConcert] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  if (editingConcert)
    return (
      <ConcertForm
        concert={editingConcert}
        onCancel={() => setEditingConcert(null)}
        onTambahKonser={(data) => onUpdateKonser(editingConcert.id, data)}
      />
    );
  async function handleConfirmDelete() {
    if (!confirmDeleteConcert) return;
    setDeleting(true);
    try {
      await onDeleteKonser(confirmDeleteConcert);
      setConfirmDeleteConcert(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="manage-section" id="kelola-konser">
      <p className="eyebrow">KELOLA DATA KONSER</p>
      <h2>Konser Saya</h2>
      <p className="form-intro">
        Pilih konser dari daftar di bawah ini untuk memperbarui informasi atau
        menghapusnya.
      </p>

      {konser.length === 0 ? (
        <p className="empty-state">Belum ada data konser untuk dikelola.</p>
      ) : (
        <div className="manage-list">
          {konser.map((item) => (
            <div key={item.id} className="manage-item">
              <div className="manage-info">
                <strong>{item.name}</strong>
                <span>
                  {item.artist} · {item.date} · {item.status}
                </span>
              </div>
              <div className="manage-actions">
                <button
                  type="button"
                  className="action-button"
                  onClick={() => {
                    setConfirmDeleteConcert(null);
                    setEditingConcert(item);
                    window.scrollTo(0, 0);
                  }}
                >
                  Ubah
                </button>
                <button
                  type="button"
                  className="action-button delete"
                  onClick={() => {
                    setEditingConcert(null);
                    setError("");
                    setConfirmDeleteConcert(item);
                    requestAnimationFrame(() =>
                      document.querySelector(".confirm-box")?.scrollIntoView(),
                    );
                  }}
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {confirmDeleteConcert && (
        <div
          className="confirm-box"
          role="alertdialog"
          aria-labelledby="confirm-delete-title"
        >
          <p id="confirm-delete-title">
            Apakah kamu yakin ingin menghapus konser{" "}
            <strong>&ldquo;{confirmDeleteConcert.name}&rdquo;</strong>? Tindakan
            ini tidak dapat dibatalkan.
          </p>
          {error && <p role="alert">{error}</p>}
          <div className="form-actions">
            <button
              type="button"
              className="confirm-delete-button"
              onClick={handleConfirmDelete}
              disabled={deleting}
            >
              {deleting ? "Menghapus..." : "Ya, hapus konser"}
            </button>
            <button
              type="button"
              className="cancel-button"
              onClick={() => setConfirmDeleteConcert(null)}
              disabled={deleting}
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default ConcertManageSection;
