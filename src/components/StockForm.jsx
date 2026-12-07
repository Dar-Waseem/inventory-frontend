import { useState } from "react";
import { useStockChange } from "../queries";
import { number } from "../format";
import { ErrorMessage } from "./States";

// Stock in (goods arrived) or stock out (goods sold).
// direction is "in" or "out".
export default function StockForm({ product, direction, defaultQuantity = "", onDone, onCancel }) {
  const [quantity, setQuantity] = useState(defaultQuantity);
  const [note, setNote] = useState(direction === "in" ? "Purchase" : "Sale");
  const change = useStockChange(direction);

  const qty = Number(quantity) || 0;
  const after = direction === "in" ? product.stock + qty : product.stock - qty;
  const tooMany = direction === "out" && qty > product.stock;

  function submit(e) {
    e.preventDefault();
    change.mutate({ product_id: product.id, quantity: qty, note }, { onSuccess: onDone });
  }

  return (
    <form onSubmit={submit} className="form">
      <ErrorMessage error={change.error} />
      <div className="stock-preview">
        <div>
          <span className="muted small">Now</span>
          <strong>{number(product.stock)}</strong>
        </div>
        <span className="muted">→</span>
        <div>
          <span className="muted small">After</span>
          <strong className={tooMany ? "text-danger" : ""}>{qty ? number(after) : "–"}</strong>
        </div>
      </div>
      <div className="form-grid">
        <label className="field">
          <span>Quantity</span>
          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
            min="1"
            step="1"
            autoFocus
          />
          {tooMany && <small className="text-danger">Only {number(product.stock)} in stock.</small>}
        </label>
        <label className="field">
          <span>Note</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </label>
      </div>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button
          type="submit"
          className={direction === "in" ? "btn btn-success" : "btn btn-danger"}
          disabled={change.isPending || tooMany || qty < 1}
        >
          {change.isPending
            ? "Saving…"
            : direction === "in"
              ? `Add ${qty || ""} to stock`
              : `Remove ${qty || ""} from stock`}
        </button>
      </div>
    </form>
  );
}
