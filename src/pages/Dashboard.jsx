import { Link } from "react-router";
import { useHistory, useLowStock, useSummary } from "../queries";
import { money, number, dateTime, signed } from "../format";
import { Loading, ErrorMessage, Empty } from "../components/States";
import { TypeBadge } from "./History";

export default function Dashboard() {
  const summary = useSummary();
  const low = useLowStock();
  const recent = useHistory({ limit: 8 });

  if (summary.isPending) return <Loading />;
  if (!summary.data) return <ErrorMessage error={summary.error} onRetry={summary.refetch} />;
  const s = summary.data;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">What you have, what it's worth, and what needs attention.</p>
        </div>
      </div>

      <div className="stats">
        <Stat label="Products" value={number(s.total_products)} />
        <Stat label="Units in stock" value={number(s.total_units)} />
        <Stat label="Inventory value" value={money(s.total_value)} />
        <Stat label="Low stock" value={number(s.low_stock_products)} tone={s.low_stock_products > 0 ? "warning" : ""} />
        <Stat label="Units received" value={number(s.units_in)} hint="All time, including starting stock" />
        <Stat label="Units sold" value={number(s.units_out)} hint="All time" />
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h2>Needs restocking</h2>
            <Link to="/low-stock">View all</Link>
          </div>
          <ErrorMessage error={low.error} />
          {low.data?.data.length === 0 && <Empty>Everything is above its minimum. 🎉</Empty>}
          <ul className="list">
            {low.data?.data.slice(0, 5).map((item) => (
              <li key={item.id}>
                <Link to={`/products/${item.id}`}>
                  <strong>{item.name}</strong>
                  <span className="muted small">{item.sku}</span>
                </Link>
                <span className="badge badge-low">
                  {item.stock} / {item.min_stock} · need {item.restock_needed}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Recent activity</h2>
            <Link to="/history">View all</Link>
          </div>
          <ErrorMessage error={recent.error} />
          {recent.data?.data.length === 0 && <Empty>No stock changes yet.</Empty>}
          <ul className="list">
            {recent.data?.data.map((m) => (
              <li key={m.id}>
                <div>
                  <strong>{m.product?.name}</strong>
                  <span className="muted small">
                    {dateTime(m.created_at)}
                    {m.performed_by && ` · ${m.performed_by}`}
                  </span>
                </div>
                <span className="activity-right">
                  <TypeBadge type={m.type} />
                  <span className={`qty ${m.quantity > 0 ? "text-success" : "text-danger"}`}>{signed(m.quantity)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

function Stat({ label, value, hint, tone = "" }) {
  return (
    <div className={`card stat ${tone}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}
