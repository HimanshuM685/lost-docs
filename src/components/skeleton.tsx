/** Placeholder while a per-user or per-query page loads. */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <>
      <p className="sr" role="status">{label}</p>
      <div className="sk-page" aria-hidden="true">
        <span className="sk sk-title" />
        <span className="sk sk-box" />
        {[0, 1, 2].map((i) => <div className="sk-row" key={i}><div><span className="sk sk-line sk-w30" /><span className="sk sk-line" /><span className="sk sk-line sk-w70" /></div></div>)}
      </div>
    </>
  );
}
