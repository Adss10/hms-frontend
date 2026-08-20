export default function Card({ children, className = "", padded = true, hover = false }) {
  return (
    <div
      className={`rounded-xl2 bg-surface-card shadow-card ${padded ? "p-5" : ""} ${
        hover ? "transition duration-200 hover:-translate-y-0.5 hover:shadow-pop" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}
