// VRSA loading: a compact head, the summary strip, then the table panel.
import "../numbers.css";

export default function Loading() {
  return (
    <div className="sk" aria-busy="true" aria-label="Loading VRSA">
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
      <div className="sk-panel sk-rows">
        <div className="sk-block" />
        <div className="sk-block" />
        <div className="sk-block" />
        <div className="sk-block" />
        <div className="sk-block" />
        <div className="sk-block" />
        <div className="sk-block" />
      </div>
    </div>
  );
}
