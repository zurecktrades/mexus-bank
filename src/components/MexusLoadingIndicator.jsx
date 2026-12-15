import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const MORPH_SHAPES = [
  "M 50,8 C 73,8 92,27 92,50 C 92,73 73,92 50,92 C 27,92 8,73 8,50 C 8,27 27,8 50,8 Z",
  "M 50,6 C 58,6 63,16 70,18 C 78,20 88,16 92,24 C 96,31 89,40 91,48 C 93,56 101,62 97,70 C 93,77 82,76 76,82 C 70,88 70,98 62,99 C 54,100 50,91 42,91 C 34,91 29,99 21,96 C 14,93 17,82 12,76 C 7,70 -2,68 0,60 C 2,52 12,48 12,40 C 12,32 5,24 10,17 C 15,11 26,15 33,12 C 40,9 42,6 50,6 Z",
  "M 36,10 L 64,10 L 86,24 L 92,50 L 86,76 L 64,90 L 36,90 L 14,76 L 8,50 L 14,24 Z",
  "M 50,10 C 63,10 72,20 72,32 C 72,37 70,41 67,44 C 71,41 76,40 81,41 C 92,43 96,56 90,66 C 84,75 72,76 63,70 C 60,68 58,65 56,62 C 58,67 59,73 57,79 C 54,90 42,95 32,89 C 23,83 22,71 28,62 C 30,59 33,57 36,55 C 31,57 25,58 19,56 C 8,53 5,41 11,31 C 17,22 29,21 38,27 C 41,29 43,32 45,35 C 43,30 42,24 44,18 C 46,13 48,10 50,10 Z",
];

export default function MexusLoadingIndicator({
  size = 48,
  contained = false,
  label = "Loading",
  sublabel = "",
  fullscreen = false,
  className = "",
}) {
  const prefersReducedMotion = useReducedMotion();
  const [shapeIndex, setShapeIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const timer = setInterval(() => {
      setShapeIndex((prev) => (prev + 1) % MORPH_SHAPES.length);
    }, 650);
    return () => clearInterval(timer);
  }, [prefersReducedMotion]);

  const innerSize = contained ? Math.round(size * 0.56) : size;
  const activePath = prefersReducedMotion
    ? MORPH_SHAPES[1]
    : MORPH_SHAPES[shapeIndex];

  const indicator = (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`inline-flex flex-col items-center justify-center gap-2.5 ${className}`}
    >
      <div
        style={{ width: size, height: size }}
        className={`relative flex items-center justify-center ${
          contained
            ? "rounded-full bg-mexus-light dark:bg-mexus-blue/20 border border-mexus-blue/25 shadow-sm"
            : ""
        }`}
      >
        <motion.svg
          viewBox="0 0 100 100"
          style={{ width: innerSize, height: innerSize }}
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  rotate: 360,
                }
          }
          transition={
            prefersReducedMotion
              ? undefined
              : {
                  repeat: Infinity,
                  ease: "linear",
                  duration: 4.2,
                }
          }
          className="text-mexus-blue"
        >
          <motion.path
            d={activePath}
            fill="currentColor"
            animate={{ d: activePath }}
            transition={{
              duration: 0.45,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
        </motion.svg>
      </div>

      {sublabel ? (
        <span className="text-xs font-medium text-mexus-muted dark:text-mexus-darkMuted">
          {sublabel}
        </span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-mexus-background/80 dark:bg-mexus-darkBg/80 backdrop-blur-xs">
        {indicator}
      </div>
    );
  }

  return indicator;
}