import { useState } from "react";
import { useCreateSupplier, useDeleteSupplier, useSuppliers } from "../queries";
import ConfirmDelete from "../components/ConfirmDelete";
import Modal from "../components/Modal";
import { Loading, ErrorMessage, Empty } from "../components/States";

const EMPTY_FORM = { name: "", email: "" };

export default function Suppliers() {
  const suppliers = useSuppliers();
  const create = useCreateSupplier();
  const remove = useDeleteSupplier();
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleting, setDeleting] = useState(null); // the supplier being deleted

  function askToDelete(supplier) {
    remove.reset(); // forget the error from the last attempt
    setDeleting(supplier);
  }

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
                    <th className="actions-col" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {suppliers.data.data.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.name}</strong>
                      </td>
                      <td>{s.email ? <a href={`mailto:${s.email}`}>{s.email}</a> : <span className="muted">–</span>}</td>
                      <td className="actions-col">
                        <button type="button" className="btn btn-ghost btn-sm text-danger" onClick={() => askToDelete(s)}>
                          Delete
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

      <Modal open={Boolean(deleting)} title="Delete supplier?" onClose={() => setDeleting(null)}>
        {deleting && (
          <ConfirmDelete
            error={remove.error}
            pending={remove.isPending}
            onCancel={() => setDeleting(null)}
            onConfirm={() => remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
            label="Delete supplier"
          >
            <strong>{deleting.name}</strong> will be removed. If products still have this supplier, change their
            supplier first.
          </ConfirmDelete>
        )}
      </Modal>
    </>
  );
}
