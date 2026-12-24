import { useState } from "react";

const COLORS = ["#1f4e5f", "#7a2e3a", "#2f5d3a", "#4b3f72", "#8a5a14", "#243b6b"];

export default function Cover({ title = "", author = "", src }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed)
    return <img className="cover" src={src} alt={`Korice: ${title}`} loading="lazy" onError={() => setFailed(true)} />;
  const n = [...title].reduce((s, c) => s + c.charCodeAt(0), 0);
  return (
    <div className="cover" style={{ background: COLORS[n % COLORS.length] }}>
      <strong>{title}</strong>
      <span>{author}</span>
    </div>
  );
}
