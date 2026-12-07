import { useLayoutEffect, useRef, useState } from "react";
import { number, shortDay, signed, weekdayDay } from "../format";

// Units in (up) and out (down) per day, from one shared zero line.
// `days` is [{ date, in, out, count }], oldest first, one entry per calendar day.

const TOP = 22; // room for the label above the tallest bar
const PLOT = 190;
const BELOW = 16; // room for the label under the deepest bar
const AXIS = 22; // x-axis date labels
const LEFT = 40; // y-axis tick labels
const RIGHT = 6;
const HEIGHT = TOP + PLOT + BELOW + AXIS;

// A round step (1, 2, 5, 10, 20, 50…) so ticks land on clean numbers.
function niceStep(raw) {
  if (raw <= 1) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const f = raw / power;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * power;
}

const tick = (v) => (Math.abs(v) >= 10_000 ? `${Math.round(v / 1000)}K` : number(v));

// A bar that is square where it meets the zero line and rounded (4px) at its end.
function barPath(x, base, end, w) {
  const r = Math.min(4, w / 2, Math.abs(end - base));
  if (end < base) {
    return `M${x},${base}V${end + r}Q${x},${end} ${x + r},${end}H${x + w - r}Q${x + w},${end} ${x + w},${end + r}V${base}Z`;
  }
  return `M${x},${base}V${end - r}Q${x},${end} ${x + r},${end}H${x + w - r}Q${x + w},${end} ${x + w},${end - r}V${base}Z`;
}

// The chart draws at the card's real pixel width. Measure before the first paint
// (so the chart appears at once, without a jump), then follow resizes.
function useWidth(ref) {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    setWidth(Math.floor(ref.current.getBoundingClientRect().width));
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

export default function MovementChart({ days, refreshing }) {
  const wrap = useRef(null);
  const width = useWidth(wrap);
  const [active, setActive] = useState(null);

  const n = days.length;
  const maxIn = Math.max(0, ...days.map((d) => d.in));
  const maxOut = Math.max(0, ...days.map((d) => d.out));
  const step = niceStep((maxIn + maxOut) / 5);
  const inTop = Math.ceil(maxIn / step) * step;
  const outTop = Math.ceil(maxOut / step) * step;
  const span = inTop + outTop || 1;
  const y = (v) => TOP + ((inTop - v) / span) * PLOT;
  const ticks = [];
  for (let v = -outTop; v <= inTop; v += step) ticks.push(v);

  const plotW = Math.max(0, width - LEFT - RIGHT);
  const band = plotW / n;
  const barW = Math.min(24, Math.max(2, Math.floor(band * 0.62)));
  const center = (i) => LEFT + band * (i + 0.5);
  const everyNth = Math.ceil(n / Math.max(2, Math.floor(plotW / 64)));
  const peakIn = maxIn > 0 ? days.findIndex((d) => d.in === maxIn) : -1;
  const peakOut = maxOut > 0 ? days.findIndex((d) => d.out === maxOut) : -1;
  const zero = y(0);

  function pick(clientX) {
    const x = clientX - wrap.current.getBoundingClientRect().left - LEFT;
    setActive(Math.min(n - 1, Math.max(0, Math.floor(x / band))));
  }

  function onKeyDown(e) {
    const moves = { ArrowLeft: -1, ArrowRight: 1, Home: -n, End: n };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setActive((i) => Math.min(n - 1, Math.max(0, (i ?? n - 1) + moves[e.key])));
  }

  const totalIn = days.reduce((s, d) => s + d.in, 0);
  const totalOut = days.reduce((s, d) => s + d.out, 0);
  const d = active === null ? null : days[active];

  return (
    <div
      ref={wrap}
      className={refreshing ? "chart refreshing" : "chart"}
      style={{ height: HEIGHT }}
      tabIndex={0}
      role="group"
      aria-label={`Units in and out per day: ${number(totalIn)} in, ${number(totalOut)} out. Use the left and right arrow keys to read each day.`}
      onPointerMove={(e) => plotW > 0 && pick(e.clientX)}
      onPointerLeave={() => setActive(null)}
      onFocus={() => setActive((i) => i ?? n - 1)}
      onBlur={() => setActive(null)}
      onKeyDown={onKeyDown}
    >
      {width > 0 && (
        <svg width={width} height={HEIGHT} aria-hidden="true">
          {d && <rect className="chart-hover" x={LEFT + band * active} y={TOP} width={band} height={PLOT} rx="4" />}

          {ticks.map((v) => (
            <g key={v}>
              <line className={v === 0 ? "chart-zero" : "chart-grid"} x1={LEFT} x2={width - RIGHT} y1={y(v)} y2={y(v)} />
              <text className="chart-tick" x={LEFT - 8} y={y(v)} dy="0.32em" textAnchor="end">
                {tick(v)}
              </text>
            </g>
          ))}

          {days.map((day, i) => {
            const x = center(i) - barW / 2;
            // Never let a non-zero day vanish: draw it at least 2px tall.
            const up = day.in > 0 ? Math.min(zero - 2, y(day.in)) : null;
            const down = day.out > 0 ? Math.max(zero + 2, y(-day.out)) : null;
            return (
              <g key={i}>
                {up !== null && <path className="bar-in" d={barPath(x, zero, up, barW)} />}
                {down !== null && <path className="bar-out" d={barPath(x, zero, down, barW)} />}
              </g>
            );
          })}

          {/* Label only the extremes; the axis, tooltip and table carry the rest. */}
          {peakIn >= 0 && (
            <text className="chart-label" x={center(peakIn)} y={Math.min(zero - 2, y(maxIn)) - 6} textAnchor="middle">
              {number(maxIn)}
            </text>
          )}
          {peakOut >= 0 && (
            <text className="chart-label" x={center(peakOut)} y={Math.max(zero + 2, y(-maxOut)) + 13} textAnchor="middle">
              {number(maxOut)}
            </text>
          )}

          {days.map((day, i) =>
            (n - 1 - i) % everyNth === 0 ? (
              <text
                key={i}
                className="chart-tick"
                x={center(i)}
                y={HEIGHT - 6}
                textAnchor={i === n - 1 && band < 40 ? "end" : "middle"}
              >
                {shortDay(day.date)}
              </text>
            ) : null,
          )}
        </svg>
      )}

      <div
        className="chart-tooltip"
        aria-live="polite"
        hidden={!d}
        style={d ? { left: Math.min(Math.max(center(active), 80), width - 80) } : undefined}
      >
        {d && (
          <>
            <div className="tt-date">{weekdayDay(d.date)}</div>
            <div className="tt-row">
              <span className="tt-key key-in" />
              <strong>{number(d.in)}</strong>
              <span className="muted">in</span>
            </div>
            <div className="tt-row">
              <span className="tt-key key-out" />
              <strong>{number(d.out)}</strong>
              <span className="muted">out</span>
            </div>
            <div className="tt-row tt-net">
              <span className="tt-key" />
              <strong>{signed(d.in - d.out)}</strong>
              <span className="muted">net</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// The same numbers as the chart, as a table: only days that had any movement, newest first.
export function MovementTable({ days }) {
  const rows = days.filter((d) => d.count > 0).reverse();
  if (rows.length === 0) return <div className="chart-empty">No stock moved in this period.</div>;
  return (
    <div className="table-wrap movement-table">
      <table>
        <thead>
          <tr>
            <th>Day</th>
            <th className="num">In</th>
            <th className="num">Out</th>
            <th className="num">Net</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.date.getTime()}>
              <td>{weekdayDay(d.date)}</td>
              <td className="num">{number(d.in)}</td>
              <td className="num">{number(d.out)}</td>
              <td className="num qty">{signed(d.in - d.out)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
