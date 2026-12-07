import { useState } from "react";
import { useCreateSupplier, useSuppliers } from "../queries";
import { Loading, ErrorMessage, Empty } from "../components/States";

const EMPTY_FORM = { name: "", email: "" };

export default function Suppliers() {
  const suppliers = useSuppliers();
  const create = useCreateSupplier();
  const [form, setForm] = useState(EMPTY_FORM);

  function add(e) {
    e.preventDefault();
    create.mutate(form, { onSuccess: () => setForm(EMPTY_FORM) });
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Suppliers</h1>
          <p className="muted">Companies you buy products from.</p>
        </div>
      </div>

      <form className="card inline-form" onSubmit={add}>
        <label className="field grow">
          <span>Name</span>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. TechWorld Distributors"
            required
            maxLength={200}
          />
        </label>
        <label className="field grow">
          <span>Email (optional)</span>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="sales@example.com"
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={create.isPending}>
          {create.isPending ? "Adding…" : "Add supplier"}
        </button>
      </form>
      <ErrorMessage error={create.error} />

      <ErrorMessage error={suppliers.error} onRetry={suppliers.refetch} />
      {suppliers.isPending && <Loading />}
      {suppliers.data && (
        <div className="card table-card">
          {suppliers.data.data.length === 0 ? (
            <Empty>No suppliers yet.</Empty>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.data.data.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.name}</strong>
                      </td>
                      <td>{s.email ? <a href={`mailto:${s.email}`}>{s.email}</a> : <span className="muted">–</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  );
}
