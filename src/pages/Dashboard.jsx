import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth";
import { useAllProducts, useCategories, useHistory, useLowStock, useMovementsSince, useSummary } from "../queries";
import { dateTime, dayKey, isLow, moneyWhole, number, percent, signed, timeAgo } from "../format";
import Icon from "../components/Icon";
import MovementChart, { MovementTable } from "../components/MovementChart";
import { Loading, ErrorMessage } from "../components/States";

const RANGES = [7, 30, 90];

const MOVEMENT = {
  INITIAL: { label: "Starting stock", icon: "plus" },
  IN: { label: "Stock in", icon: "arrowUp" },
  OUT: { label: "Stock out", icon: "arrowDown" },
};

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

// The last `count` calendar days, oldest first, each at local midnight.
function lastDays(count, todayKey) {
  const [y, m, d] = todayKey.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => new Date(y, m - 1, d - (count - 1 - i)));
}

// Units in and out per calendar day. Starting stock counts as "in".
function byDay(dates, movements) {
  const days = new Map(dates.map((date) => [dayKey(date), { date, in: 0, out: 0, count: 0 }]));
  for (const m of movements) {
    const day = days.get(dayKey(new Date(m.created_at)));
    if (!day) continue;
    if (m.quantity > 0) day.in += m.quantity;
    else day.out -= m.quantity;
    day.count += 1;
  }
  return [...days.values()];
}

function stockHealth(products) {
  const parts = [
    { key: "ok", label: "In stock", icon: "checkCircle", count: 0 },
    { key: "low", label: "Low stock", icon: "alert", count: 0 },
    { key: "out", label: "Out of stock", icon: "xCircle", count: 0 },
  ];
  for (const p of products) {
    if (p.stock === 0) parts[2].count += 1;
    else if (isLow(p)) parts[1].count += 1;
    else parts[0].count += 1;
  }
  return parts;
}

// Stock value (price × stock) per category, largest first; past 6 rows the tail folds into "Other".
function valueByCategory(products) {
  const totals = new Map();
  for (const p of products) {
    const name = p.category?.name ?? "No category";
    totals.set(name, (totals.get(name) ?? 0) + p.price * p.stock);
  }
  let rows = [...totals]
    .map(([name, value]) => ({ name, value }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);
  const total = rows.reduce((sum, r) => sum + r.value, 0);
  if (rows.length > 6) {
    const rest = rows.slice(5);
    rows = [...rows.slice(0, 5), { name: `Other (${rest.length})`, value: rest.reduce((s, r) => s + r.value, 0) }];
  }
  return { rows, total };
}

export default function Dashboard() {
  const { user } = useAuth();
  const [range, setRange] = useState(30);
  const [view, setView] = useState("chart");

  const todayKey = dayKey(new Date());
  const dates = useMemo(() => lastDays(range, todayKey), [range, todayKey]);
  // Local midnight as an exact time, so the server's time zone can't cut a day short.
  const from = dates[0].toISOString().replace(/\.\d{3}Z$/, "Z");

  const summary = useSummary();
  const products = useAllProducts();
  const low = useLowStock();
  const categories = useCategories();
  const movements = useMovementsSince(from);
  const recent = useHistory({ limit: 6 });

  const days = useMemo(() => (movements.data ? byDay(dates, movements.data.data) : null), [dates, movements.data]);
  const health = useMemo(() => (products.data ? stockHealth(products.data.data) : null), [products.data]);
  const byCategory = useMemo(() => (products.data ? valueByCategory(products.data.data) : null), [products.data]);

  if (summary.isPending) return <Loading />;
  if (!summary.data) return <ErrorMessage error={summary.error} onRetry={summary.refetch} />;
  const s = summary.data;

  const totalIn = days?.reduce((sum, d) => sum + d.in, 0) ?? 0;
  const totalOut = days?.reduce((sum, d) => sum + d.out, 0) ?? 0;
  const outOfStock = health?.[2].count ?? 0;
  const firstName = user.name.split(" ")[0];

  return (
    <div className="dashboard">
      <header className="dash-header">
        <div>
          <p className="dash-date">
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
          <h1>
            {greeting()}, {firstName}
          </h1>
          <p className="muted">Here's how your inventory looks today.</p>
        </div>
        <div className="dash-actions">
          <div className="segmented" role="group" aria-label="Time range for stock movement">
            {RANGES.map((r) => (
              <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}>
                {r} days
              </button>
            ))}
          </div>
          <Link to="/products" state={{ addProduct: true }} className="btn btn-primary">
            <Icon name="plus" size={16} />
            Add product
          </Link>
        </div>
      </header>

      <div className="kpis">
        <Kpi to="/products" icon="cash" tone="blue" label="Inventory value" value={moneyWhole(s.total_value)}>
          Price × stock of {number(s.total_units)} units
        </Kpi>
        <Kpi to="/history" icon="layers" tone="navy" label="Units in stock" value={number(s.total_units)}>
          {days ? (
            <>
              <Icon name={totalIn - totalOut < 0 ? "arrowDown" : "arrowUp"} size={14} />
              {signed(totalIn - totalOut)} net in the last {range} days
            </>
          ) : (
            " "
          )}
        </Kpi>
        <Kpi to="/products" icon="box" tone="slate" label="Products" value={number(s.total_products)}>
          {categories.data
            ? `In ${number(categories.data.total)} ${categories.data.total === 1 ? "category" : "categories"}`
            : " "}
        </Kpi>
        <Kpi
          to="/low-stock"
          icon={s.low_stock_products > 0 ? "alert" : "checkCircle"}
          tone={s.low_stock_products > 0 ? "warning" : "good"}
          label="Need restocking"
          value={number(s.low_stock_products)}
        >
          {s.low_stock_products === 0
            ? "Everything is above its minimum"
            : outOfStock > 0
              ? `${number(outOfStock)} out of stock`
              : "Below their minimum stock"}
        </Kpi>
      </div>

      <div className="dash-grid">
        <div className="dash-col">
          <section className="card">
            <div className="card-header card-header-top">
              <div>
                <h2>Stock movement</h2>
                <p className="muted small">Units in (including starting stock) and out each day, last {range} days</p>
              </div>
              <div className="segmented segmented-sm" role="group" aria-label="Show as">
                <button type="button" aria-pressed={view === "chart"} onClick={() => setView("chart")}>
                  Chart
                </button>
                <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>
                  Table
                </button>
              </div>
            </div>

            {movements.error && !days ? (
              <div className="card-body">
                <ErrorMessage error={movements.error} onRetry={movements.refetch} />
              </div>
            ) : !days ? (
              <div className="chart-empty">
                <Loading />
              </div>
            ) : (
              <>
                <div className="flow-totals">
                  <div className="flow-total">
                    <span className="legend-key">
                      <span className="swatch swatch-in" />
                      In
                    </span>
                    <strong>{number(totalIn)}</strong>
                  </div>
                  <div className="flow-total">
                    <span className="legend-key">
                      <span className="swatch swatch-out" />
                      Out
                    </span>
                    <strong>{number(totalOut)}</strong>
                  </div>
                  <div className="flow-total">
                    <span className="legend-key">Net change</span>
                    <strong>{signed(totalIn - totalOut)}</strong>
                  </div>
                </div>
                {totalIn + totalOut === 0 ? (
                  <div className="chart-empty">No stock moved in the last {range} days.</div>
                ) : view === "chart" ? (
                  <MovementChart days={days} refreshing={movements.isPlaceholderData} />
                ) : (
                  <MovementTable days={days} />
                )}
                {!movements.data.complete && (
                  <p className="muted small card-note">
                    Showing the latest {number(movements.data.data.length)} of {number(movements.data.total)} movements.
                  </p>
                )}
              </>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <h2>Recent activity</h2>
              <Link to="/history">View all</Link>
            </div>
            <ErrorMessage error={recent.error} />
            {recent.isPending && <Loading />}
            {recent.data?.data.length === 0 && <p className="card-body muted">No stock changes yet.</p>}
            <ul className="activity">
              {recent.data?.data.map((m) => {
                const type = MOVEMENT[m.type] ?? MOVEMENT.IN;
                return (
                  <li key={m.id}>
                    <span className={`activity-icon type-${m.type.toLowerCase()}`}>
                      <Icon name={type.icon} size={16} />
                    </span>
                    <div className="activity-main">
                      <span className="activity-name">{m.product?.name ?? "Deleted product"}</span>
                      <span className="muted small">
                        {type.label}
                        {m.performed_by && ` · ${m.performed_by}`} ·{" "}
                        <time dateTime={m.created_at} title={dateTime(m.created_at)}>
                          {timeAgo(m.created_at)}
                        </time>
                      </span>
                    </div>
                    <div className="activity-qty">
                      <strong>{signed(m.quantity)}</strong>
                      <span className="muted small">{number(m.stock_after)} left</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="dash-col">
          <section className="card">
            <div className="card-header">
              <h2>Stock health</h2>
              {products.data && <span className="muted small">{number(products.data.data.length)} products</span>}
            </div>
            <div className="card-body">
              <ErrorMessage error={products.error} onRetry={products.refetch} />
              {products.isPending && <Loading />}
              {health && <HealthBar parts={health} />}
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h2>Needs restocking</h2>
              <Link to="/low-stock">View all</Link>
            </div>
            <div className="card-body">
              <ErrorMessage error={low.error} onRetry={low.refetch} />
              {low.isPending && <Loading />}
              {low.data?.data.length === 0 && (
                <div className="all-good">
                  <Icon name="checkCircle" size={18} />
                  Everything is above its minimum.
                </div>
              )}
              <ul className="meter-list">
                {low.data?.data.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <div className="meter-row">
                      <Link to={`/products/${item.id}`}>{item.name}</Link>
                      <span className="small nowrap">
                        <strong>{number(item.stock)}</strong>
                        <span className="muted"> / {number(item.min_stock)}</span>
                      </span>
                    </div>
                    <div
                      className={item.stock === 0 ? "meter meter-out" : "meter meter-low"}
                      role="img"
                      aria-label={`${number(item.stock)} of ${number(item.min_stock)} minimum`}
                    >
                      <span style={{ width: `${Math.min(100, (item.stock / item.min_stock) * 100)}%` }} />
                    </div>
                    <span className="muted small">
                      {item.stock === 0 ? "Out of stock" : "Low stock"} · order {number(item.restock_needed)} more
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h2>Value by category</h2>
              <Link to="/categories">Categories</Link>
            </div>
            <div className="card-body">
              <ErrorMessage error={products.error} />
              {products.isPending && <Loading />}
              {byCategory?.rows.length === 0 && <p className="muted">No stock value yet.</p>}
              <ul className="meter-list">
                {byCategory?.rows.map((row) => (
                  <li key={row.name}>
                    <div className="meter-row">
                      <span>{row.name}</span>
                      <span className="small nowrap">
                        <strong>{moneyWhole(row.value)}</strong>
                        <span className="muted"> · {percent(row.value, byCategory.total)}</span>
                      </span>
                    </div>
                    <div className="meter meter-blue" aria-hidden="true">
                      <span style={{ width: `${(row.value / byCategory.total) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
              {products.data && !products.data.complete && (
                <p className="muted small card-note-inline">
                  Based on the first {number(products.data.data.length)} of {number(products.data.total)} products.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Kpi({ to, icon, tone, label, value, children }) {
  return (
    <Link to={to} className="card kpi">
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        <span className={`kpi-icon tone-${tone}`}>
          <Icon name={icon} size={18} />
        </span>
      </div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-note">{children}</div>
    </Link>
  );
}

// One whole (all products) split by stock status: a thin bar, then each part's name, count and share.
function HealthBar({ parts }) {
  const total = parts.reduce((sum, p) => sum + p.count, 0);
  if (total === 0) return <p className="muted">No products yet.</p>;
  return (
    <>
      <div
        className="segbar"
        role="img"
        aria-label={parts.map((p) => `${p.label}: ${number(p.count)}`).join(", ")}
      >
        {parts
          .filter((p) => p.count > 0)
          .map((p) => (
            <span key={p.key} className={`seg seg-${p.key}`} style={{ flexGrow: p.count }} />
          ))}
      </div>
      <ul className="health-list">
        {parts.map((p) => (
          <li key={p.key}>
            <span className={`status-${p.key}`}>
              <Icon name={p.icon} size={16} />
            </span>
            <span className="health-label">{p.label}</span>
            <strong>{number(p.count)}</strong>
            <span className="muted small health-share">{percent(p.count, total)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
