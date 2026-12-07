import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { useCategories, useDeleteProduct, useProducts } from "../queries";
import { money, number, isLow } from "../format";
import Icon from "../components/Icon";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import ProductForm from "../components/ProductForm";
import BillImport from "../components/BillImport";
import { Loading, ErrorMessage, Empty } from "../components/States";

const LIMIT = 20;

export default function Products() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryId, setCategoryId] = useState(params.get("category_id") ?? "");
  const [page, setPage] = useState(1);
  // The dashboard's "Add product" button arrives with state { addProduct: true }.
  const [modal, setModal] = useState(() => (location.state?.addProduct ? { type: "create" } : null)); // { type: "create" | "edit" | "delete" | "bill", product }

  // Forget that request once the form is open, so refreshing the page doesn't open it again.
  useEffect(() => {
    if (location.state?.addProduct) {
      navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
    }
  }, [location, navigate]);

  // Wait until typing pauses for 500 ms before searching.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const products = useProducts({ q: debouncedSearch, category_id: categoryId, page, limit: LIMIT });
  const categories = useCategories();

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Products</h1>
          <p className="muted">{products.data ? `${number(products.data.total)} products` : " "}</p>
        </div>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <button type="button" className="btn" onClick={() => setModal({ type: "bill" })}>
            <Icon name="upload" size={16} />
            Import bill
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setModal({ type: "create" })}>
            <Icon name="plus" size={16} />
            Add product
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search">
          <Icon name="search" size={16} />
          <input
            type="search"
            placeholder="Search by name or SKU"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search products"
          />
        </div>
        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {categories.data?.data.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <ErrorMessage error={products.error} onRetry={products.refetch} />
      {products.isPending && <Loading />}

      {products.data && (
        // Dimmed while the next page or search result loads; the current one stays visible meanwhile.
        <div className={`card table-card ${products.isPlaceholderData ? "refreshing" : ""}`}>
          {products.data.data.length === 0 ? (
            <Empty>
              {debouncedSearch || categoryId ? "No products match your search." : "No products yet. Add your first one."}
            </Empty>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th className="num">Stock</th>
                    <th className="num">Min</th>
                    <th className="num">Price</th>
                    <th className="actions-col" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {products.data.data.map((p) => (
                    <tr key={p.id} className="clickable" onClick={() => navigate(`/products/${p.id}`)}>
                      <td>
                        <Link to={`/products/${p.id}`} className="product-cell" onClick={(e) => e.stopPropagation()}>
                          <strong>{p.name}</strong>
                          <span className="muted small">{p.sku}</span>
                        </Link>
                      </td>
                      <td>{p.category?.name ?? <span className="muted">–</span>}</td>
                      <td className="num">
                        <StockBadge product={p} />
                      </td>
                      <td className="num muted">{number(p.min_stock)}</td>
                      <td className="num">{money(p.price)}</td>
                      <td className="actions-col" onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModal({ type: "edit", product: p })}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm text-danger"
                          onClick={() => setModal({ type: "delete", product: p })}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={page} limit={LIMIT} total={products.data.total} onChange={setPage} />
        </div>
      )}

      <Modal
        open={modal?.type === "create" || modal?.type === "edit"}
        title={modal?.type === "edit" ? `Edit ${modal.product.name}` : "Add product"}
        onClose={() => setModal(null)}
      >
        <ProductForm
          product={modal?.type === "edit" ? modal.product : null}
          onCancel={() => setModal(null)}
          onSaved={() => setModal(null)}
        />
      </Modal>

      <Modal wide open={modal?.type === "bill"} title="Import from bill" onClose={() => setModal(null)}>
        {modal?.type === "bill" && <BillImport onDone={() => setModal(null)} onCancel={() => setModal(null)} />}
      </Modal>

      <Modal open={modal?.type === "delete"} title="Delete product?" onClose={() => setModal(null)}>
        {modal?.type === "delete" && (
          <DeleteConfirm product={modal.product} onCancel={() => setModal(null)} onDeleted={() => setModal(null)} />
        )}
      </Modal>
    </>
  );
}

export function StockBadge({ product }) {
  if (product.stock === 0) return <span className="badge badge-out">Out of stock</span>;
  if (isLow(product)) return <span className="badge badge-low">{number(product.stock)} · low</span>;
  return <span className="stock-ok">{number(product.stock)}</span>;
}

function DeleteConfirm({ product, onCancel, onDeleted }) {
  const remove = useDeleteProduct();

  return (
    <div className="form">
      <ErrorMessage error={remove.error} />
      <p>
        <strong>{product.name}</strong> ({product.sku}) will disappear from the product list. Its stock history is kept,
        and the SKU can be used again for a new product.
      </p>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => remove.mutate(product.id, { onSuccess: onDeleted })}
          disabled={remove.isPending}
        >
          {remove.isPending ? "Deleting…" : "Delete product"}
        </button>
      </div>
    </div>
  );
}
