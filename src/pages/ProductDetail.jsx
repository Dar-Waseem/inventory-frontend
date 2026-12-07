import { useState } from "react";
import { Link, useParams } from "react-router";
import { useHistory, useProduct } from "../queries";
import { money, number, isLow } from "../format";
import Icon from "../components/Icon";
import Modal from "../components/Modal";
import ProductForm from "../components/ProductForm";
import StockForm from "../components/StockForm";
import { Loading, ErrorMessage } from "../components/States";
import { HistoryTable } from "./History";

const HISTORY_LIMIT = 10;

export default function ProductDetail() {
  const { id } = useParams();
  const product = useProduct(id);
  const [historyPage, setHistoryPage] = useState(1);
  const history = useHistory({ product_id: id, page: historyPage, limit: HISTORY_LIMIT });
  const [modal, setModal] = useState(null); // "in" | "out" | "edit"

  if (product.isPending) return <Loading />;
  if (!product.data) {
    return (
      <>
        <BackLink />
        <ErrorMessage error={product.error} onRetry={product.error.status === 404 ? null : product.refetch} />
      </>
    );
  }
  const p = product.data;

  // Saving marks this product and its history out of date, so they refetch by themselves.
  const close = () => setModal(null);

  return (
    <>
      <BackLink />
      <div className="page-header">
        <div>
          <h1>{p.name}</h1>
          <p className="muted">
            SKU {p.sku}
            {p.category && ` · ${p.category.name}`}
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-success" onClick={() => setModal("in")}>
            <Icon name="arrowDown" size={16} />
            Stock in
          </button>
          <button type="button" className="btn btn-danger" onClick={() => setModal("out")} disabled={p.stock === 0}>
            <Icon name="arrowUp" size={16} />
            Stock out
          </button>
          <button type="button" className="btn" onClick={() => setModal("edit")}>
            Edit
          </button>
        </div>
      </div>

      <div className="stats">
        <div className="card stat">
          <span className="stat-label">In stock</span>
          <span className="stat-value">{number(p.stock)}</span>
          {p.stock === 0 ? (
            <span className="badge badge-out">Out of stock</span>
          ) : isLow(p) ? (
            <span className="badge badge-low">Low stock</span>
          ) : (
            <span className="muted small">Above minimum</span>
          )}
        </div>
        <div className="card stat">
          <span className="stat-label">Minimum</span>
          <span className="stat-value">{number(p.min_stock)}</span>
          {p.stock < p.min_stock && <span className="muted small">Restock {number(p.min_stock - p.stock)} to reach it</span>}
        </div>
        <div className="card stat">
          <span className="stat-label">Price</span>
          <span className="stat-value">{money(p.price)}</span>
        </div>
        <div className="card stat">
          <span className="stat-label">Stock value</span>
          <span className="stat-value">{money(p.price * p.stock)}</span>
        </div>
        <div className="card stat">
          <span className="stat-label">Supplier</span>
          <span className="stat-value stat-text">{p.supplier?.name ?? "–"}</span>
          {p.supplier?.email && <span className="muted small">{p.supplier.email}</span>}
        </div>
      </div>

      <section className={`card table-card ${history.isPlaceholderData ? "refreshing" : ""}`}>
        <div className="card-header">
          <h2>Stock history</h2>
          <span className="muted small">Every change to this product's stock, newest first</span>
        </div>
        <ErrorMessage error={history.error} onRetry={history.refetch} />
        {history.data && (
          <HistoryTable
            data={history.data}
            page={historyPage}
            limit={HISTORY_LIMIT}
            onPageChange={setHistoryPage}
            showProduct={false}
          />
        )}
      </section>

      <Modal open={modal === "in" || modal === "out"} title={modal === "in" ? `Stock in: ${p.name}` : `Stock out: ${p.name}`} onClose={close}>
        <StockForm product={p} direction={modal} onCancel={close} onDone={close} />
      </Modal>
      <Modal open={modal === "edit"} title={`Edit ${p.name}`} onClose={close}>
        <ProductForm product={p} onCancel={close} onSaved={close} />
      </Modal>
    </>
  );
}

function BackLink() {
  return (
    <Link to="/products" className="back-link">
      <Icon name="back" size={16} />
      Products
    </Link>
  );
}
