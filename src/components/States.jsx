import { useSlow } from "../useSlow";

export function Loading() {
  const slow = useSlow(true);
  return (
    <div className="state" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>
        {slow ? "Waking up the server… on the free plan this can take up to a minute." : "Loading…"}
      </span>
    </div>
  );
}

export function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="alert alert-error" role="alert">
      <span>{error.message ?? String(error)}</span>
      {onRetry && (
        <button type="button" className="btn btn-sm" onClick={() => onRetry()}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}
