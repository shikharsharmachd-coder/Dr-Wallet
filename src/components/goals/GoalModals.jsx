import { useState } from "react";
import Sheet from "../Sheet.jsx";
import { GOAL_ICONS, goalProgress, monthSummary, reconcile } from "../../utils/goals.js";
import { formatMonthLabel, inr } from "../../utils/dashboard.js";

/* ---------- create / edit a goal ---------- */

export function GoalModal({ goal, onSave, onDelete, onClose }) {
    const [name, setName] = useState(goal?.name || "");
    const [target, setTarget] = useState(goal ? String(goal.target) : "");
    const [icon, setIcon] = useState(goal?.icon || GOAL_ICONS[0]);
    const [error, setError] = useState("");

    return (
        <Sheet title={goal ? `Edit ${goal.name}` : "Your own dream"} subtitle={goal ? "Change the name, target or icon." : "Name it, price it, start saving."} onClose={onClose}>
            {(close) => (
                <form
                    noValidate
                    onSubmit={(e) => {
                        e.preventDefault();
                        const t = Number(target);
                        if (name.trim().length < 2) return setError("Give your goal a name");
                        if (!t || t <= 0) return setError("Enter how much you need");
                        onSave({
                            id: goal?.id || `g${Date.now().toString(36)}`,
                            name: name.trim(),
                            target: t,
                            saved: goal?.saved || 0,
                            icon,
                            createdAt: goal?.createdAt || new Date().toISOString(),
                        });
                        close();
                    }}
                >
                    <div className="form-group">
                        <label htmlFor="goalName">Dream</label>
                        <input id="goalName" autoFocus maxLength={40} placeholder="e.g. Manali trip, PS5, guitar" value={name} onChange={(e) => { setName(e.target.value); setError(""); }} />
                    </div>
                    <div className="form-group">
                        <label htmlFor="goalTarget">It costs (₹)</label>
                        <input id="goalTarget" type="number" inputMode="numeric" min="1" placeholder="e.g. 15000" value={target} onChange={(e) => { setTarget(e.target.value); setError(""); }} />
                    </div>
                    <div className="form-group">
                        <span className="mw-label">Icon</span>
                        <div className="mw-icon-pick" role="radiogroup" aria-label="Goal icon">
                            {GOAL_ICONS.map((ic) => (
                                <button type="button" key={ic} role="radio" aria-checked={icon === ic} className={icon === ic ? "on" : ""} onClick={() => setIcon(ic)}>
                                    <i className={`fa-solid ${ic}`}></i>
                                </button>
                            ))}
                        </div>
                    </div>
                    <span className="error-text" aria-live="polite">{error}</span>
                    <div className="mw-actions">
                        {goal && (
                            <button type="button" className="mw-btn mw-btn-danger" onClick={() => { onDelete(goal); close(); }}>
                                <i className="fa-solid fa-trash"></i> Delete
                            </button>
                        )}
                        <button type="submit" className="mw-btn mw-btn-primary">{goal ? "Save" : "Start saving"}</button>
                    </div>
                </form>
            )}
        </Sheet>
    );
}

/* ---------- add or take out money ---------- */

export function GoalMoneyModal({ goal, onSave, onClose, initialMode = "add" }) {
    const [mode, setMode] = useState(initialMode);
    const [amount, setAmount] = useState("");
    const [error, setError] = useState("");
    const { left } = goalProgress(goal);

    return (
        <Sheet title={goal.name} subtitle={`₹${inr(goal.saved)} saved of ₹${inr(goal.target)}`} onClose={onClose}>
            {(close) => (
                <form
                    noValidate
                    onSubmit={(e) => {
                        e.preventDefault();
                        const n = Number(amount);
                        if (!n || n <= 0) return setError("Enter an amount");
                        if (mode === "take" && n > goal.saved) return setError(`You only have ₹${inr(goal.saved)} in this goal`);
                        onSave(goal.id, mode === "add" ? n : -n);
                        close();
                    }}
                >
                    <div className="mw-segment" role="tablist">
                        <button type="button" role="tab" aria-selected={mode === "add"} className={mode === "add" ? "on" : ""} onClick={() => setMode("add")}>Add money</button>
                        <button type="button" role="tab" aria-selected={mode === "take"} className={mode === "take" ? "on" : ""} onClick={() => setMode("take")}>Take out</button>
                    </div>
                    <label className="mw-big-amount">
                        <span>₹</span>
                        <input type="number" inputMode="numeric" min="1" placeholder="0" autoFocus aria-label="Amount" value={amount} onChange={(e) => { setAmount(e.target.value); setError(""); }} />
                    </label>
                    {mode === "add" && left > 0 && (
                        <div className="mw-chips">
                            {[100, 500, 1000].filter((n) => n < left).map((n) => (
                                <button type="button" key={n} className="mw-chip" onClick={() => setAmount(String(n))}>₹{inr(n)}</button>
                            ))}
                            <button type="button" className="mw-chip" onClick={() => setAmount(String(left))}>All ₹{inr(left)}</button>
                        </div>
                    )}
                    <span className="error-text" aria-live="polite">{error}</span>
                    <button type="submit" className="mw-btn mw-btn-primary mw-btn-block">
                        {mode === "add" ? "Add to goal" : "Take out"}
                    </button>
                </form>
            )}
        </Sheet>
    );
}

/* ---------- month-end check-in ---------- */

export function CheckInModal({ data, monthKey, onSave, onClose }) {
    const summary = monthSummary(data, monthKey);
    const [step, setStep] = useState(1);
    const [real, setReal] = useState("");
    const [goalId, setGoalId] = useState(data.goals[0]?.id || "");
    const [moveAmount, setMoveAmount] = useState("");
    const [error, setError] = useState("");
    const result = reconcile(summary.expectedLeft, real);
    const monthName = formatMonthLabel(monthKey).split(" ")[0];

    const finish = (close) => {
        const move = data.goals.length ? Math.min(Number(moveAmount) || 0, result.real) : 0;
        onSave(
            {
                id: monthKey,
                budget: summary.budget,
                tracked: summary.tracked,
                expectedLeft: summary.expectedLeft,
                realBalance: result.real,
                untracked: result.untracked,
                savedAmount: move,
                goalId: move > 0 ? goalId : "",
                createdAt: new Date().toISOString(),
            },
            move > 0 ? goalId : null,
            move
        );
        close();
    };

    return (
        <Sheet title={`Close ${monthName}`} subtitle="Two quick questions and your month is wrapped up." onClose={onClose}>
            {(close) =>
                step === 1 ? (
                    <form
                        noValidate
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (real === "" || Number(real) < 0) return setError("Type how much money you have right now");
                            setMoveAmount(String(Math.round(result.real)));
                            setStep(2);
                        }}
                    >
                        <div className="mw-recon">
                            <div><span>Budget</span><b>₹{inr(summary.budget)}</b></div>
                            <div><span>Essentials</span><b>−₹{inr(summary.essentials)}</b></div>
                            <div><span>Logged spends</span><b>−₹{inr(summary.tracked)}</b></div>
                            <div className="total"><span>Should be left</span><b>₹{inr(summary.expectedLeft)}</b></div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="realBal">How much do you <em>actually</em> have left?</label>
                            <input id="realBal" type="number" inputMode="numeric" min="0" autoFocus placeholder="Check your UPI / bank app" value={real} onChange={(e) => { setReal(e.target.value); setError(""); }} />
                        </div>
                        <span className="error-text" aria-live="polite">{error}</span>
                        <button type="submit" className="mw-btn mw-btn-primary mw-btn-block">Next</button>
                    </form>
                ) : (
                    <div>
                        {result.untracked > 0 ? (
                            <div className="mw-callout warn">
                                <i className="fa-solid fa-magnifying-glass-dollar"></i>
                                <div>
                                    <b>₹{inr(Math.round(result.untracked))} went untracked</b>
                                    <p>That's money that left your wallet without being logged. Small UPI payments are the usual culprit.</p>
                                </div>
                            </div>
                        ) : result.extra > 0 ? (
                            <div className="mw-callout good">
                                <i className="fa-solid fa-gift"></i>
                                <div>
                                    <b>₹{inr(Math.round(result.extra))} more than expected</b>
                                    <p>Extra pocket money or a refund? Either way, nice.</p>
                                </div>
                            </div>
                        ) : (
                            <div className="mw-callout good">
                                <i className="fa-solid fa-circle-check"></i>
                                <div>
                                    <b>Spot on, every rupee tracked</b>
                                    <p>Your log matches your real balance exactly.</p>
                                </div>
                            </div>
                        )}

                        {data.goals.length > 0 && result.real > 0 ? (
                            <>
                                <p className="mw-step-title">Move your leftover into savings</p>
                                <div className="form-group">
                                    <label htmlFor="moveGoal">Goal</label>
                                    <select id="moveGoal" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
                                        {data.goals.map((g) => <option value={g.id} key={g.id}>{g.name} (₹{inr(g.saved)} / ₹{inr(g.target)})</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label htmlFor="moveAmt">Amount to save (₹)</label>
                                    <input id="moveAmt" type="number" inputMode="numeric" min="0" max={result.real} value={moveAmount} onChange={(e) => setMoveAmount(e.target.value)} />
                                </div>
                            </>
                        ) : (
                            data.goals.length === 0 && <p className="mw-muted">Tip: create a savings goal and your leftover can roll into it each month.</p>
                        )}

                        <div className="mw-actions">
                            <button type="button" className="mw-btn mw-btn-ghost" onClick={() => setStep(1)}>Back</button>
                            <button type="button" className="mw-btn mw-btn-primary" onClick={() => finish(close)}>
                                {Number(moveAmount) > 0 && data.goals.length ? `Save ₹${inr(Math.min(Number(moveAmount), result.real))}` : "Finish"}
                            </button>
                        </div>
                    </div>
                )
            }
        </Sheet>
    );
}
