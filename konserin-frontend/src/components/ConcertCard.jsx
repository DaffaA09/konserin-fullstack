import { useState } from "react";
import ConcertDetail from "./ConcertDetail";
import cover from "../assets/concert-hero-bg.jpg";
function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function ConcertCard({ konser }) {
  const [showDetail, setShowDetail] = useState(false);
  const date = new Date(konser.date + "T00:00:00").toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const poster = (
    <img
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      src={konser.posterUrl || cover}
      onError={(e) => {
        if (e.target.src !== cover) e.target.src = cover;
      }}
    />
  );
  const details = (
    <>
      <h3>{konser.name}</h3>
      <p className="artist">{konser.artist}</p>
      <div className="details">
        <p>
          {date} {konser.time && " · " + konser.time}
        </p>
        <p>{[konser.venue, konser.location].filter(Boolean).join(" · ")}</p>
      </div>
    </>
  );
  return (
    <article className="concert-card" id={"show-" + konser.id}>
      <div className="poster">
        {poster}
        {!konser.posterUrl && <span>{konser.artist}</span>}
      </div>
      <div className="card-top">
        <span className="category">{konser.category}</span>
        <span className="status">{konser.status}</span>
      </div>
      {details}
      <div className="price">
        {formatRupiah(konser.ticketPrice)}
        <button
          className="action-button"
          aria-haspopup="dialog"
          onClick={() => setShowDetail(true)}
        >
          Detail
        </button>
      </div>
      {showDetail && (
        <ConcertDetail
          concert={konser}
          price={formatRupiah(konser.ticketPrice)}
          onDismiss={() => setShowDetail(false)}
        />
      )}
    </article>
  );
}
export default ConcertCard;
