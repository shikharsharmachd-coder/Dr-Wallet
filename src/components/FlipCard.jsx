/**
 * A card with two faces that turns over in 3D.
 * Both faces sit in the same grid cell, so the card is as tall
 * as the taller face and nothing jumps when it flips.
 */
export default function FlipCard({ flipped, front, back, className = "", label }) {
    return (
        <div className={`flip ${className}${flipped ? " is-flipped" : ""}`} aria-live="polite" aria-label={label}>
            <div className="flip-inner">
                <div className="flip-face flip-front" aria-hidden={flipped} inert={flipped}>
                    {front}
                </div>
                <div className="flip-face flip-back" aria-hidden={!flipped} inert={!flipped}>
                    {back}
                </div>
            </div>
        </div>
    );
}
