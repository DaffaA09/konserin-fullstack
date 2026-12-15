import { useEffect, useId, useRef, useState } from "react";
import "./ConcertDetail.css";

const paths = {
  calendar:
    "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M8 15h2m4 0h2",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2",
  location:
    "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  venue: "M2 21h20M4 21V7l8-4 8 4v14M9 21v-6h6v6M8 10h1m6 0h1",
  ticket: "M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4ZM15 5v2m0 4v2m0 4v2",
  close: "M6 6l12 12M6 18 18 6",
  arrow: "M6 18 18 6M6 6h12v12",
};

function Icon({ name }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function dateLabel(value, full = false) {
  if (!value) return "Belum diumumkan";
  return new Date(value + "T00:00:00").toLocaleDateString("id-ID", {
    ...(full && { weekday: "long" }),
    day: "numeric",
    month: full ? "long" : "short",
    year: "numeric",
  });
}

function Description({ text }) {
  const paragraph = useRef(null);
  const [long, setLong] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const el = paragraph.current;
    if (expanded) return;
    const observer = new ResizeObserver(() =>
      setLong(el.scrollHeight > el.clientHeight + 1),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [expanded]);
  return (
    <section className="cd-about">
      <h3>Tentang Konser</h3>
      <p ref={paragraph} className={expanded ? "" : "cd-clamped"}>
        {text || "Deskripsi konser belum tersedia."}
      </p>
      {long && (
        <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Tampilkan lebih sedikit" : "Tampilkan selengkapnya"}
        </button>
      )}
    </section>
  );
}

export default function ConcertDetail({ concert, price, onDismiss }) {
  const modal = useRef(null);
  const title = useId();
  const [poster, setPoster] = useState(concert.posterUrl);
  useEffect(() => {
    modal.current.showModal();
  }, []);
  const info = [
    ["calendar", "Tanggal", dateLabel(concert.date, true)],
    ["clock", "Jam konser", concert.time],
    ["location", "Lokasi", concert.location],
    ["venue", "Venue", concert.venue],
  ];
  return (
    <dialog
      className="concert-detail"
      ref={modal}
      aria-labelledby={title}
      onClose={onDismiss}
      onClick={(e) => {
        if (e.target === e.currentTarget) modal.current.close();
      }}
    >
      <button
        className="cd-close"
        aria-label="Tutup detail konser"
        onClick={() => modal.current.close()}
      >
        <Icon name="close" />
      </button>
      <div className="cd-scroll">
        <header className="cd-hero">
          {poster ? (
            <img
              src={poster}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setPoster(null)}
            />
          ) : (
            <div className="cd-vinyl" aria-hidden="true" />
          )}
          <div className="cd-badges">
            <span>{concert.category}</span>
            {concert.status && (
              <span>Tiket {concert.status.toLowerCase()}</span>
            )}
          </div>
          <h2 id={title}>{concert.name}</h2>
          <p>{concert.artist}</p>
        </header>
        <div className="cd-body">
          <dl className="cd-facts">
            {info.map(([icon, label, value]) => (
              <div key={icon}>
                <dt>
                  <span>
                    <Icon name={icon} />
                  </span>
                  {label}
                </dt>
                <dd>{value || "Belum diumumkan"}</dd>
              </div>
            ))}
          </dl>
          <Description text={concert.description} />
          <section className="cd-ticket" aria-label="Informasi tiket">
            <div className="cd-price">
              <h3>
                <Icon name="ticket" />
                Harga tiket mulai
              </h3>
              <strong>{price}</strong>
              <span data-status={concert.status}>{concert.status}</span>
            </div>
            <dl>
              <div>
                <dt>Pre-sale</dt>
                <dd>{dateLabel(concert.preSale)}</dd>
              </div>
              <div>
                <dt>General sale</dt>
                <dd>{dateLabel(concert.generalSale)}</dd>
              </div>
            </dl>
          </section>
          {/^https?:\/\//i.test(concert.ticketUrl) && (
            <a
              className="cd-buy"
              href={concert.ticketUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Beli Tiket <Icon name="arrow" />
            </a>
          )}
        </div>
      </div>
    </dialog>
  );
}
