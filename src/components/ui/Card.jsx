export default function Card({ children, className = "", padded = true }) {
  return (
    <div
      className={`rounded-xl2 bg-surface-card shadow-card ${padded ? "p-5" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
