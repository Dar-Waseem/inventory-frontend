import { useState } from "react";
import { Link } from "react-router";
import { useCategories, useCreateCategory, useDeleteCategory } from "../queries";
import ConfirmDelete from "../components/ConfirmDelete";
import Modal from "../components/Modal";
import { Loading, ErrorMessage, Empty } from "../components/States";

export default function Categories() {
  const categories = useCategories();
  const create = useCreateCategory();
  const remove = useDeleteCategory();
  const [name, setName] = useState("");
  const [deleting, setDeleting] = useState(null); // the category being deleted

  function askToDelete(category) {
    remove.reset(); // forget the error from the last attempt
    setDeleting(category);
  }

  function add(e) {
    e.preventDefault();
    create.mutate(name, { onSuccess: () => setName("") });
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Categories</h1>
          <p className="muted">Group products, e.g. Electronics, Accessories, Office Supplies.</p>
        </div>
      </div>

      <form className="card inline-form" onSubmit={add}>
        <label className="field grow">
          <span>New category</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Electronics" required maxLength={100} />
        </label>
        <button type="submit" className="btn btn-primary" disabled={create.isPending}>
          {create.isPending ? "Adding…" : "Add category"}
        </button>
      </form>
      <ErrorMessage error={create.error} />

      <ErrorMessage error={categories.error} onRetry={categories.refetch} />
      {categories.isPending && <Loading />}
      {categories.data && (
        <div className="card table-card">
          {categories.data.data.length === 0 ? (
            <Empty>No categories yet.</Empty>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th className="actions-col" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {categories.data.data.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.name}</strong>
                      </td>
                      <td className="actions-col">
                        <Link to={`/products?category_id=${c.id}`} className="btn btn-ghost btn-sm">
                          View products
                        </Link>
                        <button type="button" className="btn btn-ghost btn-sm text-danger" onClick={() => askToDelete(c)}>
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

      <Modal open={Boolean(deleting)} title="Delete category?" onClose={() => setDeleting(null)}>
        {deleting && (
          <ConfirmDelete
            error={remove.error}
            pending={remove.isPending}
            onCancel={() => setDeleting(null)}
            onConfirm={() => remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
            label="Delete category"
          >
            <strong>{deleting.name}</strong> will be removed. If products are still in this category, move them to
            another category first.
          </ConfirmDelete>
        )}
      </Modal>
    </>
  );
}
