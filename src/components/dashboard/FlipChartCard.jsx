import { useRef } from "react";
import { computeCategoryBreakdown, computeWeeklySeries, formatMonthLabel, inr } from "../../utils/dashboard.js";

/* ---------- front: weekly line graph ---------- */

function WeeklyChart({ expenses }) {
    const series = computeWeeklySeries(expenses);

    if (!series.some((d) => d.total > 0)) {
        return (
            <div className="chart-empty-note">
                <i className="fa-solid fa-chart-line"></i>
                No spending logged this week yet.<br />Add an expense below to see your trend.
            </div>
        );
    }

    const max = Math.max(...series.map((d) => d.total), 1);
    const w = 500, h = 200, padX = 30, baseY = 170, chartH = 140;
    const stepX = (w - 2 * padX) / (series.length - 1);
    const points = series.map((d, i) => ({ ...d, x: padX + i * stepX, y: baseY - (d.total / max) * chartH }));

    const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y.toFixed(1)}`).join(" ");
    const areaPath = `${linePath} L${points[points.length - 1].x},${baseY} L${points[0].x},${baseY} Z`;

    return (
        <>
            <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet">
                <defs>
                    <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <path d={areaPath} fill="url(#areaGrad)" />
                <path d={linePath} fill="none" stroke="var(--color-primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                {points.map((p) => (
                    <circle key={p.label} cx={p.x} cy={p.y.toFixed(1)} r="5" fill="var(--color-primary)" stroke="var(--color-surface)" strokeWidth="2.5">
                        <title>{`${p.label}: ₹${p.total}`}</title>
                    </circle>
                ))}
            </svg>
            <div className="chart-day-labels">
                {series.map((d) => <span key={d.label}>{d.label}</span>)}
            </div>
        </>
    );
}

/* ---------- back: category donut ---------- */

function CategoryDonut({ expenses, monthKey }) {
    const breakdown = computeCategoryBreakdown(expenses, monthKey);
    const monthLabel = formatMonthLabel(monthKey);

    if (breakdown.length === 0) {
        return (
            <div className="chart-empty-note">
                <i className="fa-solid fa-chart-pie"></i>
                No expenses for {monthLabel} yet.<br />Your category breakdown will show up here.
            </div>
        );
    }

    // Each slice starts where the previous one ended.
    const gradient = breakdown
        .map((c, i) => {
            const start = breakdown.slice(0, i).reduce((s, x) => s + x.pct, 0);
            return `${c.color} ${start}% ${start + c.pct}%`;
        })
        .join(", ");
    const total = breakdown.reduce((s, c) => s + c.total, 0);

    return (
        <>
            <div className="donut-wrap" style={{ background: `conic-gradient(${gradient})` }}>
                <div className="donut-center">
                    <b>₹{inr(total)}</b>
                    <span>{monthLabel}</span>
                </div>
            </div>
            <ul className="donut-legend">
                {breakdown.map((c) => (
                    <li key={c.name}>
                        <i style={{ background: c.color }}></i>
                        {c.name} — {Math.round(c.pct)}%
                    </li>
                ))}
            </ul>
        </>
    );
}

/* ---------- the 3D flip card (drag, tap or keyboard to flip) ---------- */

export default function FlipChartCard({ expenses, monthKey }) {
    const cardRef = useRef(null);
    // Drag state lives in a ref: it changes on every pointer move and
    // must not cause re-renders — we write the transform straight to the card.
    const drag = useRef({ angle: 0, startX: 0, startAngle: 0, dragging: false, moved: false });

    const apply = () => {
        cardRef.current.style.transform = `rotateY(${drag.current.angle}deg)`;
    };

    const flipToNearest = (forceNext) => {
        const d = drag.current;
        d.angle = forceNext ? d.startAngle + 180 : Math.round(d.angle / 180) * 180;
        apply();
    };

    const flipNext = () => {
        drag.current.startAngle = drag.current.angle;
        flipToNearest(true);
    };

    const onPointerDown = (e) => {
        const d = drag.current;
        d.dragging = true;
        d.moved = false;
        d.startX = e.clientX;
        d.startAngle = d.angle;
        cardRef.current.classList.add("dragging");
        cardRef.current.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e) => {
        const d = drag.current;
        if (!d.dragging) return;
        const deltaX = e.clientX - d.startX;
        if (Math.abs(deltaX) > 4) d.moved = true;
        d.angle = d.startAngle + deltaX * 0.6;
        apply();
    };

    const endDrag = () => {
        const d = drag.current;
        if (!d.dragging) return;
        d.dragging = false;
        cardRef.current.classList.remove("dragging");
        flipToNearest(!d.moved);
    };

    const flipButton = (
        <button
            type="button"
            className="flip-btn"
            aria-label="Flip card"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
                e.stopPropagation();
                flipNext();
            }}
        >
            <i className="fa-solid fa-arrows-rotate"></i>
        </button>
    );

    return (
        <div className="chart-scene">
            <p className="chart-hint">
                <i className="fa-solid fa-hand-pointer"></i> Drag the card, or tap the icon, to flip it
            </p>

            <div
                ref={cardRef}
                className="chart-card"
                id="chartCard"
                tabIndex={0}
                role="button"
                aria-label="Weekly spending graph. Flip to see category breakdown."
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        flipNext();
                    }
                }}
            >
                <div className="chart-face chart-front">
                    <div className="chart-face-head">
                        <div>
                            <h3>Weekly Spending</h3>
                            <span>Last 7 days</span>
                        </div>
                        {flipButton}
                    </div>
                    <div className="weekly-chart-wrap">
                        <WeeklyChart expenses={expenses} />
                    </div>
                </div>

                <div className="chart-face chart-back">
                    <div className="chart-face-head">
                        <div>
                            <h3>Category Breakdown</h3>
                            <span>{formatMonthLabel(monthKey)}</span>
                        </div>
                        {flipButton}
                    </div>
                    <div>
                        <CategoryDonut expenses={expenses} monthKey={monthKey} />
                    </div>
                </div>
            </div>
        </div>
    );
}
