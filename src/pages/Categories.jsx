import { useState } from "react";
import { Link } from "react-router";
import { useCategories, useCreateCategory } from "../queries";
import { Loading, ErrorMessage, Empty } from "../components/States";

export default function Categories() {
  const categories = useCategories();
  const create = useCreateCategory();
  const [name, setName] = useState("");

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
                      </td>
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
