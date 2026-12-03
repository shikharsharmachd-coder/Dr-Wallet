import { getHotItems } from "../../utils/dashboard.js";

/** Items bought 3+ times become one-tap "log again" chips. */
export default function HotTopics({ expenses, onAdd }) {
    const hotItems = getHotItems(expenses);
    if (hotItems.length === 0) return <div className="hot-topics"></div>;

    return (
        <div className="hot-topics">
            <div className="hot-topics-head">
                <i className="fa-solid fa-fire"></i> Hot Topics — tap to log again in one go
            </div>
            <div className="hot-chips">
                {hotItems.map((h) => (
                    <div className="hot-chip" key={h.canonicalKey} onClick={() => onAdd(h.item, h.lastAmount)}>
                        <span className="hot-icon" style={{ color: h.color, background: `${h.color}22` }}>
                            <i className={`fa-solid ${h.icon}`}></i>
                        </span>
                        <div className="hot-info">
                            <span className="hot-name">{h.item}</span>
                            <span className="hot-price">₹{h.lastAmount} · {h.count}×</span>
                        </div>
                        <button type="button" className="hot-chip-add" aria-label={`Add ${h.item} again`}>
                            <i className="fa-solid fa-plus"></i>
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
