import { useState } from "react";
import { Link } from "react-router";
import { useHistory, useProducts } from "../queries";
import { dateTime, number, signed } from "../format";
import Pagination from "../components/Pagination";
import { Loading, ErrorMessage, Empty } from "../components/States";

const LIMIT = 20;
const TYPE_LABELS = { INITIAL: "Starting stock", IN: "Stock in", OUT: "Stock out" };
const NO_FILTERS = { product_id: "", type: "", from: "", to: "" };

export default function History() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const history = useHistory({ ...filters, page, limit: LIMIT });
  const products = useProducts({ limit: 100 }); // for the product filter

  const set = (field) => (e) => {
    setFilters({ ...filters, [field]: e.target.value });
    setPage(1);
  };
  const filtered = Object.values(filters).some(Boolean);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Stock history</h1>
          <p className="muted">Every stock change, who made it and why.</p>
        </div>
      </div>

      <div className="toolbar">
        <select value={filters.product_id} onChange={set("product_id")} aria-label="Product">
          <option value="">All products</option>
          {products.data?.data.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.sku})
            </option>
          ))}
        </select>
        <select value={filters.type} onChange={set("type")} aria-label="Type">
          <option value="">All types</option>
          <option value="IN">Stock in</option>
          <option value="OUT">Stock out</option>
          <option value="INITIAL">Starting stock</option>
        </select>
        <label className="inline-field">
          <span className="muted small">From</span>
          <input type="date" value={filters.from} onChange={set("from")} />
        </label>
        <label className="inline-field">
          <span className="muted small">To</span>
          <input type="date" value={filters.to} onChange={set("to")} />
        </label>
        {filtered && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setFilters(NO_FILTERS);
              setPage(1);
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      <ErrorMessage error={history.error} onRetry={history.refetch} />
      {history.isPending && <Loading />}
      {history.data && (
        <div className={`card table-card ${history.isPlaceholderData ? "refreshing" : ""}`}>
          <HistoryTable data={history.data} page={page} limit={LIMIT} onPageChange={setPage} showProduct />
        </div>
      )}
    </>
  );
}

export function HistoryTable({ data, page, limit, onPageChange, showProduct }) {
  if (data.data.length === 0) return <Empty>No stock changes found.</Empty>;
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>When</th>
              {showProduct && <th>Product</th>}
              <th>Type</th>
              <th className="num">Change</th>
              <th className="num">Stock</th>
              <th>Note</th>
              <th>By</th>
            </tr>
          </thead>
          <tbody>
            {data.data.map((m) => (
              <tr key={m.id}>
                <td className="nowrap">{dateTime(m.created_at)}</td>
                {showProduct && (
                  <td>
                    {m.product ? (
                      <Link to={`/products/${m.product.id}`} className="product-cell">
                        <strong>{m.product.name}</strong>
                        <span className="muted small">{m.product.sku}</span>
                      </Link>
                    ) : (
                      `#${m.product_id}`
                    )}
                  </td>
                )}
                <td>
                  <TypeBadge type={m.type} />
                </td>
                <td className={`num qty ${m.quantity > 0 ? "text-success" : "text-danger"}`}>{signed(m.quantity)}</td>
                <td className="num nowrap">
                  <span className="muted">{number(m.stock_before)} → </span>
                  <strong>{number(m.stock_after)}</strong>
                </td>
                <td>{m.note || <span className="muted">–</span>}</td>
                <td>{m.performed_by || <span className="muted">–</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} limit={limit} total={data.total} onChange={onPageChange} />
    </>
  );
}

export function TypeBadge({ type }) {
  return <span className={`badge badge-${type.toLowerCase()}`}>{TYPE_LABELS[type] ?? type}</span>;
}
