// Shown at once on every navigation while the server renders the page.
// The same shape as a v3 page: a compact head, a strip of four numbers, two panels side by side.
import "./numbers.css";

export default function Loading() {
  return (
    <div className="sk" aria-busy="true" aria-label="Loading">
      <div className="sk-block sk-title" />
      <div className="sk-block sk-sub" />
      <div className="sk-panel sk-strip">
        {[0, 1, 2, 3].map((i) => (
          <div className="sk-cell" key={i}>
            <div className="sk-block" />
            <div className="sk-block" />
          </div>
        ))}
      </div>
      <div className="sk-grid">
        <div className="sk-panel sk-rows">
          <div className="sk-block" />
          <div className="sk-block" />
          <div className="sk-block" />
          <div className="sk-block" />
          <div className="sk-block" />
        </div>
        <div className="sk-panel sk-rows">
          <div className="sk-block" />
          <div className="sk-block" />
          <div className="sk-block" />
        </div>
      </div>
    </div>
  );
}
