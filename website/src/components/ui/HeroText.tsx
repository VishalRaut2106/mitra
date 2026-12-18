import { useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { RefreshCw } from "lucide-react";

interface HeroTextProps {
  text?: string;
  subtitle?: string;
  className?: string;
  actions?: ReactNode;
}

export default function HeroText({
  text = "MITRA",
  subtitle = "Bolo. Mitra kar dega. Voice & screen automation in Hindi, English, and Hinglish.",
  className = "",
  actions,
}: HeroTextProps) {
  const [count, setCount] = useState(0);
  const reduced = useReducedMotion();
  const characters = text.split("");

  return (
    <div className={`hero-shutter-stage ${className}`}>
      {/* Architectural Grid */}
      <div className="hero-shutter-grid" aria-hidden="true" />

      {/* Corner Accents */}
      <div className="hero-corner hero-corner-tl" aria-hidden="true" />
      <div className="hero-corner hero-corner-br" aria-hidden="true" />

      {/* Main Shutter Wordmark + CTAs */}
      <div className="hero-shutter-inner wrap">
        <AnimatePresence mode="wait">
          <motion.div
            key={count}
            className="hero-chars-row"
            role="heading"
            aria-level={1}
            aria-label={text}
          >
            {characters.map((char, i) => (
              <div key={i} className="hero-char-cell" aria-hidden="true">
                <motion.span
                  initial={
                    reduced ? false : { opacity: 0, filter: "blur(8px)" }
                  }
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  transition={{
                    delay: reduced ? 0 : i * 0.04 + 0.14,
                    duration: reduced ? 0 : 0.6,
                  }}
                  className="hero-char-base"
                >
                  {char === " " ? "\u00A0" : char}
                </motion.span>

                {!reduced && (
                  <div className="hero-slice-clip">
                    {/* Top 35% Slice */}
                    <motion.span
                      initial={{ x: "-100%", opacity: 0 }}
                      animate={{ x: "100%", opacity: [0, 1, 0] }}
                      transition={{
                        duration: 0.68,
                        delay: i * 0.04,
                        ease: "easeInOut",
                      }}
                      className="hero-char-slice hero-slice-accent"
                      style={{
                        clipPath: "polygon(0 0, 100% 0, 100% 35%, 0 35%)",
                      }}
                    >
                      {char}
                    </motion.span>

                    {/* Middle 30% Slice */}
                    <motion.span
                      initial={{ x: "100%", opacity: 0 }}
                      animate={{ x: "-100%", opacity: [0, 1, 0] }}
                      transition={{
                        duration: 0.68,
                        delay: i * 0.04 + 0.1,
                        ease: "easeInOut",
                      }}
                      className="hero-char-slice hero-slice-dark"
                      style={{
                        clipPath: "polygon(0 35%, 100% 35%, 100% 65%, 0 65%)",
                      }}
                    >
                      {char}
                    </motion.span>

                    {/* Bottom 35% Slice */}
                    <motion.span
                      initial={{ x: "-100%", opacity: 0 }}
                      animate={{ x: "100%", opacity: [0, 1, 0] }}
                      transition={{
                        duration: 0.68,
                        delay: i * 0.04 + 0.2,
                        ease: "easeInOut",
                      }}
                      className="hero-char-slice hero-slice-accent"
                      style={{
                        clipPath: "polygon(0 65%, 100% 65%, 100% 100%, 0 100%)",
                      }}
                    >
                      {char}
                    </motion.span>
                  </div>
                )}
              </div>
            ))}
          </motion.div>
        </AnimatePresence>

        <p className="hero-shutter-sub">{subtitle}</p>

        {actions && <div className="hero-shutter-actions">{actions}</div>}

        <div className="hero-replay-wrap">
          <motion.button
            type="button"
            whileHover={reduced ? undefined : { scale: 1.08, rotate: 180 }}
            whileTap={reduced ? undefined : { scale: 0.92 }}
            onClick={() => setCount((c) => c + 1)}
            className="hero-replay-btn"
            aria-label="Replay hero shutter animation"
            title="Click to re-shutter"
          >
            <RefreshCw size={20} />
          </motion.button>
          <span className="hero-replay-caption">Click to re-shutter</span>
        </div>
      </div>
    </div>
  );
}
