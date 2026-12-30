import { useRef, useState } from "react";
import ConcertForm from "./ConcertForm";
function ConcertManageSection({ konser, onUpdateKonser, onDeleteKonser }) {
  const [editingConcert, setEditingConcert] = useState(null);
  const [confirmDeleteConcert, setConfirmDeleteConcert] = useState(null);
  const deleteDialog = useRef(null);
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
    if (!confirmDeleteConcert || deleting) return;
    setDeleting(true);
    try {
      await onDeleteKonser(confirmDeleteConcert);
      deleteDialog.current?.close();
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
                    setEditingConcert(item);
                    window.scrollTo(0, 0);
                  }}
                >
                  Ubah
                </button>
                <button
                  type="button"
                  className="action-button delete"
                  aria-haspopup="dialog"
                  onClick={() => {
                    setError("");
                    setConfirmDeleteConcert(item);
                    deleteDialog.current.showModal();
                  }}
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <dialog
        ref={deleteDialog}
        className="account-dialog delete-dialog"
        aria-labelledby="confirm-delete-title"
        aria-describedby="delete-description"
        onCancel={(event) => {
          if (deleting) event.preventDefault();
        }}
        onClose={() => setConfirmDeleteConcert(null)}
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
          <path d="M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7" />
        </svg>
        <h2 id="confirm-delete-title">Hapus konser ini?</h2>
        <p id="delete-description">
          Konser <strong>“{confirmDeleteConcert?.name}”</strong> akan dihapus
          dari jadwal. Tindakan ini tidak dapat dibatalkan.
        </p>
        {error && <p role="alert">{error}</p>}
        <div>
          <button
            type="button"
            className="cancel-button"
            onClick={() => deleteDialog.current.close()}
            disabled={deleting}
          >
            Batal
          </button>
          <button
            type="button"
            className="submit-button"
            onClick={handleConfirmDelete}
            disabled={deleting}
          >
            {deleting ? "Menghapus..." : "Ya, hapus"}
          </button>
        </div>
      </dialog>
    </section>
  );
}

export default ConcertManageSection;
