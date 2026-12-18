import { checkInDue, goalProgress, totalSaved } from "../../utils/goals.js";
import { formatMonthLabel, getCurrentMonthKey, inr } from "../../utils/dashboard.js";

/**
 * Savings goals + the month-end check-in prompt.
 * Used on the laptop dashboard and the phone home tab.
 */
export default function GoalsCard({ goals, checkins, onNewGoal, onEditGoal, onMoney, onCheckIn }) {
    const due = checkInDue(checkins);
    const last = checkins[0];
    const saved = totalSaved(goals);

    return (
        <section className="mw-card mw-goals" aria-labelledby="goalsTitle">
            <header className="mw-card-head">
                <div>
                    <h3 id="goalsTitle"><i className="fa-solid fa-piggy-bank"></i> Savings goals</h3>
                    <p>{goals.length ? <>₹{inr(saved)} saved across {goals.length} goal{goals.length === 1 ? "" : "s"}</> : "Save up for something that matters."}</p>
                </div>
                <button type="button" className="mw-icon-btn" onClick={onNewGoal} aria-label="New savings goal">
                    <i className="fa-solid fa-plus"></i>
                </button>
            </header>

            {due && (
                <button type="button" className="mw-due" onClick={() => onCheckIn(due)}>
                    <i className="fa-solid fa-calendar-check"></i>
                    <span>
                        <b>Time to close {formatMonthLabel(due).split(" ")[0]}</b>
                        <small>Check your real balance and save what's left</small>
                    </span>
                    <i className="fa-solid fa-chevron-right"></i>
                </button>
            )}

            {goals.length === 0 ? (
                <button type="button" className="mw-empty" onClick={onNewGoal}>
                    <i className="fa-solid fa-bullseye"></i>
                    <span>Create your first goal, like a new phone or a trip with friends</span>
                </button>
            ) : (
                <ul className="mw-goal-list">
                    {goals.map((g) => {
                        const p = goalProgress(g);
                        return (
                            <li key={g.id} className={p.done ? "done" : ""}>
                                <button type="button" className="mw-goal-icon" onClick={() => onEditGoal(g)} aria-label={`Edit ${g.name}`}>
                                    <i className={`fa-solid ${p.done ? "fa-trophy" : g.icon}`}></i>
                                </button>
                                <div className="mw-goal-main">
                                    <div className="mw-goal-top">
                                        <b>{g.name}</b>
                                        <button type="button" className="mw-pill" onClick={() => onMoney(g)} aria-label={`Add money to ${g.name}`}>
                                            <i className="fa-solid fa-plus"></i> Add
                                        </button>
                                    </div>
                                    <div className="mw-track" role="progressbar" aria-valuenow={Math.round(p.pct)} aria-valuemin="0" aria-valuemax="100" aria-label={`${g.name} progress`}>
                                        <div style={{ width: `${p.pct}%` }}></div>
                                    </div>
                                    <small className="mw-goal-sub">
                                        <span><b>₹{inr(g.saved)}</b> of ₹{inr(g.target)}</span>
                                        <span>{p.done ? "Goal reached" : `${Math.round(p.pct)}%`}</span>
                                    </small>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            <footer className="mw-goals-foot">
                {last ? (
                    <span>
                        {formatMonthLabel(last.id).split(" ")[0]}: saved ₹{inr(last.savedAmount)}
                        {last.untracked > 0 && <> · <em>₹{inr(Math.round(last.untracked))} untracked</em></>}
                    </span>
                ) : (
                    <span>Close each month to see what went untracked.</span>
                )}
                {!due && (
                    <button type="button" className="mw-link" onClick={() => onCheckIn(getCurrentMonthKey())}>
                        Month-end check-in
                    </button>
                )}
            </footer>
        </section>
    );
}
