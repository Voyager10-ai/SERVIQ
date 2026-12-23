"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";

export interface StrokeTextProps {
  text: string;
  strokeColor?: string;
  fillColor?: string;
  strokeWidth?: number;
  drawDuration?: number;
  fillDelay?: number;
  stagger?: number;
  ease?: string;
  trigger?: "mount" | "hover" | "scroll";
  fillMode?: "wipe" | "fade" | "none";
  fontSize?: number;
  fontWeight?: number;
  letterSpacing?: number;
  className?: string;
}

export default function StrokeText({
  text = "GREETINGS SERVIQ DEMO RESTRO",
  strokeColor = "#A78BFA",
  fillColor = "#F8FAFC",
  strokeWidth = 1.4,
  drawDuration = 1.6,
  fillDelay = 0.2,
  stagger = 0.05,
  ease = "power2.out",
  trigger = "mount",
  fillMode = "wipe",
  fontSize = 128,
  fontWeight = 800,
  letterSpacing = -4,
  className = "",
}: StrokeTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const chars = Array.from(
      containerRef.current.querySelectorAll(".stroke-char")
    ) as HTMLElement[];

    const fills = Array.from(
      containerRef.current.querySelectorAll(".fill-layer")
    ) as HTMLElement[];

    if (chars.length === 0) return;

    const ctx = gsap.context(() => {
      // Step 1: Initial state for strokes
      gsap.set(chars, {
        opacity: 0,
        y: 12,
        scale: 0.95,
        filter: "blur(4px)",
      });

      if (fillMode === "wipe") {
        gsap.set(fills, {
          clipPath: "polygon(0 0, 0 0, 0 100%, 0 100%)",
          opacity: 1,
        });
      } else if (fillMode === "fade") {
        gsap.set(fills, {
          opacity: 0,
        });
      }

      const tl = gsap.timeline();

      // Step 2: Animate stroke outlines appearing letter-by-letter
      tl.to(chars, {
        opacity: 1,
        y: 0,
        scale: 1,
        filter: "blur(0px)",
        duration: drawDuration * 0.5,
        stagger: stagger,
        ease: ease,
      });

      // Step 3: Animate fill layer
      if (fillMode === "wipe") {
        tl.to(
          fills,
          {
            clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)",
            duration: 0.9,
            stagger: stagger * 0.6,
            ease: "power2.inOut",
          },
          `+=${fillDelay}`
        );
      } else if (fillMode === "fade") {
        tl.to(
          fills,
          {
            opacity: 1,
            duration: 0.8,
            stagger: stagger * 0.5,
            ease: "power1.inOut",
          },
          `+=${fillDelay}`
        );
      }
    }, containerRef);

    return () => ctx.revert();
  }, [
    text,
    strokeColor,
    fillColor,
    strokeWidth,
    drawDuration,
    fillDelay,
    stagger,
    ease,
    trigger,
    fillMode,
  ]);

  const words = text.split(" ");

  return (
    <div
      ref={containerRef}
      className={`relative z-0 w-full text-center select-none py-2 my-2 ${className}`}
    >
      <div className="inline-flex flex-wrap justify-center items-center gap-x-3 gap-y-1 max-w-full">
        {words.map((word, wordIdx) => (
          <span key={wordIdx} className="inline-flex whitespace-nowrap">
            {word.split("").map((char, charIdx) => (
              <span
                key={charIdx}
                className="stroke-char relative inline-block text-transparent"
                style={{
                  WebkitTextStroke: `${strokeWidth}px ${strokeColor}`,
                  fontWeight: fontWeight,
                  letterSpacing: `${letterSpacing}px`,
                  fontSize: `clamp(1.75rem, 5vw, ${fontSize > 64 ? 3.5 : fontSize / 16}rem)`,
                  fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                }}
              >
                {char}
                {/* Overlay Fill Layer for Wipe / Fade Animation */}
                {fillMode !== "none" && (
                  <span
                    className="fill-layer absolute inset-0 text-white pointer-events-none"
                    style={{
                      color: fillColor,
                      WebkitTextStroke: "0px transparent",
                      fontWeight: fontWeight,
                      letterSpacing: `${letterSpacing}px`,
                      fontSize: `clamp(1.75rem, 5vw, ${fontSize > 64 ? 3.5 : fontSize / 16}rem)`,
                    }}
                  >
                    {char}
                  </span>
                )}
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
