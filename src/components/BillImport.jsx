import { useState } from "react";
import { useAllProducts, useCategories, useImportBill, useScanBill, useSuppliers } from "../queries";
import { money } from "../format";
import Icon from "./Icon";
import { ErrorMessage } from "./States";

// Upload a bill (photo or PDF) → the server reads it with AI → the user checks
// every line → the lines are saved in one go. Nothing is saved until the user
// presses "Add to inventory", because AI can misread a number.
export default function BillImport({ onDone, onCancel }) {
  const scan = useScanBill();
  const save = useImportBill();
  const products = useAllProducts();
  const categories = useCategories();
  const suppliers = useSuppliers();

  const [rows, setRows] = useState(null); // null until a bill has been read
  const [supplierId, setSupplierId] = useState("");
  const [detectedSupplier, setDetectedSupplier] = useState("");
  const [note, setNote] = useState("");
  const [result, setResult] = useState(null);

  function upload(file) {
    if (!file) return;
    save.reset();
    scan.mutate(file, {
      onSuccess: (bill) => {
        setDetectedSupplier(bill.supplier);
        setSupplierId(bill.supplier_id ?? "");
        setNote(bill.supplier ? `Bill from ${bill.supplier}` : "Imported from bill");
        setRows(
          bill.items.map((it, i) => ({
            key: i,
            include: true,
            name: it.name,
            sku: it.sku,
            quantity: it.quantity,
            price: it.unit_price,
            product_id: it.product_id ?? "", // "" = create a new product
            category_id: "",
          })),
        );
      },
    });
  }

  const update = (key, field) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  };

  const included = rows?.filter((r) => r.include) ?? [];

  function submit(e) {
    e.preventDefault();
    const items = included.map((r) =>
      r.product_id
        ? { product_id: Number(r.product_id), quantity: Number(r.quantity) }
        : {
            name: r.name,
            sku: r.sku,
            price: Number(r.price),
            quantity: Number(r.quantity),
            category_id: Number(r.category_id || 0),
          },
    );
    save.mutate(
      { supplier_id: Number(supplierId || 0), note, items },
      { onSuccess: (res) => setResult(res) },
    );
  }

  if (result) {
    return (
      <div className="form">
        <p>
          Done. {result.updated} existing {result.updated === 1 ? "product was" : "products were"} restocked and{" "}
          {result.created} new {result.created === 1 ? "product was" : "products were"} added.
        </p>
        <div className="form-actions">
          <button type="button" className="btn btn-primary" onClick={onDone}>
            Close
          </button>
        </div>
      </div>
    );
  }

  if (!rows) {
    return (
      <div className="form">
        <ErrorMessage error={scan.error} />
        {scan.isPending ? (
          <div className="state" role="status">
            <span className="spinner" aria-hidden="true" />
            <span>Reading the bill… this can take up to a minute.</span>
          </div>
        ) : (
          <label className="bill-drop">
            {/* On a phone this offers the camera as well as files. */}
            <input type="file" accept="image/*,application/pdf" onChange={(e) => upload(e.target.files[0])} />
            <Icon name="upload" size={28} />
            <strong>Choose a photo or PDF of the bill</strong>
            <span className="muted small">JPEG, PNG, WebP or PDF, up to 10 MB. On a phone you can take a photo.</span>
          </label>
        )}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit}>
      <ErrorMessage error={save.error} />
      <p className="muted small">
        Check each line before saving: lines linked to an existing product add stock to it, lines set to “New product”
        create one. Untick a line to skip it.
      </p>

      <div className="form-grid">
        <label className="field">
          <span>Supplier (for new products)</span>
          <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
            <option value="">None</option>
            {suppliers.data?.data.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          {detectedSupplier && !supplierId && (
            <small className="muted">The bill says “{detectedSupplier}”, which isn’t in your suppliers.</small>
          )}
        </label>
        <label className="field">
          <span>Note in stock history</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </label>
      </div>

      <div className="table-wrap">
        <table className="bill-table">
          <thead>
            <tr>
              <th aria-label="Include" />
              <th>Product on bill</th>
              <th>Add to</th>
              <th>SKU</th>
              <th className="num">Qty</th>
              <th className="num">Unit price</th>
              <th>Category</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const isNew = !r.product_id;
              const off = !r.include;
              return (
                <tr key={r.key} className={off ? "skipped" : ""}>
                  <td>
                    <input type="checkbox" checked={r.include} onChange={update(r.key, "include")} aria-label="Include line" />
                  </td>
                  <td>
                    <input
                      className="bill-name"
                      value={r.name}
                      onChange={update(r.key, "name")}
                      disabled={off || !isNew}
                      required={!off && isNew}
                      maxLength={200}
                    />
                  </td>
                  <td>
                    <select value={r.product_id} onChange={update(r.key, "product_id")} disabled={off}>
                      <option value="">New product</option>
                      {products.data?.data.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      value={r.sku}
                      onChange={update(r.key, "sku")}
                      disabled={off || !isNew}
                      required={!off && isNew}
                      maxLength={64}
                      placeholder="Required"
                    />
                  </td>
                  <td className="num">
                    <input
                      type="number"
                      value={r.quantity}
                      onChange={update(r.key, "quantity")}
                      disabled={off}
                      required={!off}
                      min="1"
                      step="1"
                    />
                  </td>
                  <td className="num">
                    <input
                      type="number"
                      value={r.price}
                      onChange={update(r.key, "price")}
                      disabled={off || !isNew}
                      min="0"
                      step="0.01"
                      title={isNew ? "" : "Existing products keep their current price"}
                    />
                  </td>
                  <td>
                    <select value={r.category_id} onChange={update(r.key, "category_id")} disabled={off || !isNew}>
                      <option value="">None</option>
                      {categories.data?.data.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="muted small">
        {included.length} of {rows.length} lines selected · bill value{" "}
        {money(included.reduce((sum, r) => sum + Number(r.quantity) * Number(r.price), 0))}
      </p>

      <div className="form-actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setRows(null);
            scan.reset();
          }}
        >
          Upload another
        </button>
        <button type="submit" className="btn btn-primary" disabled={save.isPending || included.length === 0}>
          {save.isPending ? "Saving…" : "Add to inventory"}
        </button>
      </div>
    </form>
  );
}
