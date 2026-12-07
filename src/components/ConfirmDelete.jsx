import { ErrorMessage } from "./States";

// The inside of a "Delete …?" popup: what will happen, the server's answer
// if it refused, and Cancel / Delete buttons.
export default function ConfirmDelete({ children, error, pending, onConfirm, onCancel, label = "Delete" }) {
  return (
    <div className="form">
      <ErrorMessage error={error} />
      <p>{children}</p>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={pending}>
          {pending ? "Deleting…" : label}
        </button>
      </div>
    </div>
  );
}
