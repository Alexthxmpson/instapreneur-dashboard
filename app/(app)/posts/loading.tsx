// Posts loading: a compact head, a row of covers, then the list panel.
import "../numbers.css";

export default function Loading() {
  return (
    <div className="sk" aria-busy="true" aria-label="Loading posts">
      <div className="sk-block sk-title" />
      <div className="sk-block sk-sub" />
      <div className="sk-tiles">
        {[0, 1, 2, 3].map((i) => (
          <div className="sk-block sk-tile" key={i} />
        ))}
      </div>
      <div className="sk-panel sk-rows">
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
