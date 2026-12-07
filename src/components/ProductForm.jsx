import { useState } from "react";
import { useCategories, useSaveProduct, useSuppliers } from "../queries";
import { ErrorMessage } from "./States";

// Used for both "Add product" and "Edit product". When editing, stock isn't
// shown: the API only changes stock through stock in / stock out, so every
// change is recorded in the history.
export default function ProductForm({ product, onSaved, onCancel }) {
  const editing = Boolean(product);
  const categories = useCategories();
  const suppliers = useSuppliers();
  const save = useSaveProduct(product?.id);
  const [form, setForm] = useState({
    name: product?.name ?? "",
    sku: product?.sku ?? "",
    price: product?.price ?? "",
    stock: 0,
    min_stock: product?.min_stock ?? 0,
    category_id: product?.category_id ?? "",
    supplier_id: product?.supplier_id ?? "",
  });

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const body = {
      name: form.name,
      sku: form.sku,
      price: Number(form.price),
      min_stock: Number(form.min_stock),
      // 0 tells the API "no category" / "no supplier"
      category_id: Number(form.category_id || 0),
      supplier_id: Number(form.supplier_id || 0),
    };
    if (!editing) body.stock = Number(form.stock);
    save.mutate(body, { onSuccess: onSaved });
  }

  return (
    <form onSubmit={submit} className="form">
      <ErrorMessage error={save.error} />
      <div className="form-grid">
        <label className="field span-2">
          <span>Name</span>
          <input value={form.name} onChange={set("name")} required maxLength={200} autoFocus />
        </label>
        <label className="field">
          <span>SKU</span>
          <input value={form.sku} onChange={set("sku")} required maxLength={64} placeholder="e.g. KB-LOG-K120" />
        </label>
        <label className="field">
          <span>Price (₹)</span>
          <input type="number" value={form.price} onChange={set("price")} required min="0" step="0.01" />
        </label>
        {!editing && (
          <label className="field">
            <span>Starting stock</span>
            <input type="number" value={form.stock} onChange={set("stock")} min="0" step="1" />
          </label>
        )}
        <label className="field">
          <span>Minimum stock</span>
          <input type="number" value={form.min_stock} onChange={set("min_stock")} min="0" step="1" />
          <small className="muted">Below this, the product shows as low stock.</small>
        </label>
        <label className="field">
          <span>Category</span>
          <select value={form.category_id} onChange={set("category_id")}>
            <option value="">None</option>
            {categories.data?.data.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Supplier</span>
          <select value={form.supplier_id} onChange={set("supplier_id")}>
            <option value="">None</option>
            {suppliers.data?.data.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {editing && (
        <p className="muted small">To change the stock, use Stock in or Stock out on the product page.</p>
      )}
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={save.isPending}>
          {save.isPending ? "Saving…" : editing ? "Save changes" : "Add product"}
        </button>
      </div>
    </form>
  );
}
