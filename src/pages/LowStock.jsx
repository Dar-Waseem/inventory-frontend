import { useState } from "react";
import { Link } from "react-router";
import { useLowStock } from "../queries";
import { number } from "../format";
import Modal from "../components/Modal";
import StockForm from "../components/StockForm";
import { Loading, ErrorMessage, Empty } from "../components/States";

export default function LowStock() {
  const low = useLowStock();
  const [restocking, setRestocking] = useState(null);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Low stock</h1>
          <p className="muted">Products below their minimum stock, most urgent first.</p>
        </div>
      </div>

      <ErrorMessage error={low.error} onRetry={low.refetch} />
      {low.isPending && <Loading />}
      {low.data && (
        <div className="card table-card">
          {low.data.data.length === 0 ? (
            <Empty>Everything is above its minimum. 🎉</Empty>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="num">In stock</th>
                    <th className="num">Minimum</th>
                    <th className="num">Restock needed</th>
                    <th className="actions-col" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {low.data.data.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <Link to={`/products/${item.id}`} className="product-cell">
                          <strong>{item.name}</strong>
                          <span className="muted small">{item.sku}</span>
                        </Link>
                      </td>
                      <td className="num">
                        <span className={item.stock === 0 ? "badge badge-out" : "badge badge-low"}>{number(item.stock)}</span>
                      </td>
                      <td className="num muted">{number(item.min_stock)}</td>
                      <td className="num">
                        <strong>{number(item.restock_needed)}</strong>
                      </td>
                      <td className="actions-col">
                        <button type="button" className="btn btn-success btn-sm" onClick={() => setRestocking(item)}>
                          Restock
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal open={Boolean(restocking)} title={`Restock ${restocking?.name ?? ""}`} onClose={() => setRestocking(null)}>
        {restocking && (
          <StockForm
            product={restocking}
            direction="in"
            defaultQuantity={restocking.restock_needed}
            onCancel={() => setRestocking(null)}
            onDone={() => setRestocking(null)}
          />
        )}
      </Modal>
    </>
  );
}
