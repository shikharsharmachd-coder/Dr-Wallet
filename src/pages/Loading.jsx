import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePageStyles, usePageTitle } from "../hooks/usePageStyles.js";
import loadingCss from "../styles/loading.css?inline";

/*==========================================
  LOADING SCREEN
  Counts 0 -> 100% over ~3 seconds, keeps the progress bar
  in sync, reveals a welcome message once past 85%, then
  fades out and hands off to /home.
==========================================*/

const DURATION = 3000; // total loading time in ms
const WELCOME_AT = 85; // show "Welcome" once percent crosses this
const HOLD_AT_100 = 450; // brief pause at 100% before fading out
const FADE_MS = 550; // must match the CSS fade-out transition

export default function Loading() {
    // loading.css centres <body>'s child; in React that child is #root, so let it fill the width.
    usePageStyles(loadingCss, "#root{width:100%;display:flex;justify-content:center;}");
    usePageTitle("Dr. Wallet");

    const navigate = useNavigate();
    const [progress, setProgress] = useState(0); // 0 → 1
    const [fading, setFading] = useState(false);
    const frameRef = useRef(null);

    useEffect(() => {
        const start = performance.now();
        const timers = [];

        const tick = (now) => {
            const p = Math.min((now - start) / DURATION, 1);
            setProgress(p);

            if (p < 1) {
                frameRef.current = requestAnimationFrame(tick);
                return;
            }

            // Reached 100% — hold briefly, then fade out and hand off.
            timers.push(
                setTimeout(() => {
                    setFading(true);
                    timers.push(setTimeout(() => navigate("/home", { replace: true }), FADE_MS));
                }, HOLD_AT_100)
            );
        };

        frameRef.current = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(frameRef.current);
            timers.forEach(clearTimeout);
        };
    }, [navigate]);

    const pct = Math.floor(progress * 100);
    const welcomeShown = pct >= WELCOME_AT;

    return (
        <main className={`loader-container${fading ? " fade-out" : ""}`}>
            <div className="load-brand">
                <i className="fa-solid fa-wallet"></i>
                <span>Dr. Wallet</span>
            </div>

            <div className="load-percent-zone">
                <span className="load-percent">{pct}%</span>
            </div>

            <div className="load-bar-track">
                <div className="load-bar-fill" style={{ width: `${progress * 100}%` }}></div>
            </div>

            <div className="load-message-zone">
                <p className={`load-status${welcomeShown ? " hide" : ""}`}>Setting things up…</p>
                <p className={`load-welcome${welcomeShown ? " show" : ""}`}>Welcome to Dr. Wallet!</p>
            </div>
        </main>
    );
}
