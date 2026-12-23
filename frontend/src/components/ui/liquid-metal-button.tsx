"use client";

import type React from "react";
import { useState, useRef, useEffect, useMemo } from "react";

interface LiquidMetalButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label?: React.ReactNode;
  children?: React.ReactNode;
  viewMode?: "text" | "icon";
  variant?: "primary" | "secondary" | "outline" | "ghost";
}

export function LiquidMetalButton({
  label,
  children,
  onClick,
  viewMode = "text",
  variant = "primary",
  className = "",
  disabled,
  style,
  ...props
}: LiquidMetalButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [ripples, setRipples] = useState<Array<{ x: number; y: number; id: number }>>([]);
  const shaderRef = useRef<HTMLDivElement>(null);
  const shaderMount = useRef<any>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const rippleId = useRef(0);

  const displayContent = children || label || "Click";

  useEffect(() => {
    const styleId = "shader-canvas-style-serviq";
    if (!document.getElementById(styleId)) {
      const styleEl = document.createElement("style");
      styleEl.id = styleId;
      styleEl.textContent = `
        .shader-container-serviq canvas {
          width: 100% !important;
          height: 100% !important;
          display: block !important;
          position: absolute !important;
          top: 0 !important;
          left: 0 !important;
          border-radius: 100px !important;
        }
        @keyframes liquid-ripple {
          0% {
            transform: translate(-50%, -50%) scale(0);
            opacity: 0.6;
          }
          100% {
            transform: translate(-50%, -50%) scale(4);
            opacity: 0;
          }
        }
      `;
      document.head.appendChild(styleEl);
    }

    let isMounted = true;

    const loadShader = async () => {
      try {
        const { liquidMetalFragmentShader, ShaderMount } = await import("@paper-design/shaders");

        if (shaderRef.current && isMounted) {
          if (shaderMount.current?.destroy) {
            shaderMount.current.destroy();
          }

          shaderMount.current = new ShaderMount(
            shaderRef.current,
            liquidMetalFragmentShader,
            {
              u_repetition: 4,
              u_softness: 0.5,
              u_shiftRed: 0.3,
              u_shiftBlue: 0.3,
              u_distortion: 0,
              u_contour: 0,
              u_angle: 45,
              u_scale: 8,
              u_shape: 1,
              u_offsetX: 0.1,
              u_offsetY: -0.1,
            },
            undefined,
            0.6,
          );
        }
      } catch (error) {
        // Fallback for non-WebGL environments
      }
    };

    loadShader();

    return () => {
      isMounted = false;
      if (shaderMount.current?.destroy) {
        shaderMount.current.destroy();
        shaderMount.current = null;
      }
    };
  }, []);

  const handleMouseEnter = () => {
    setIsHovered(true);
    shaderMount.current?.setSpeed?.(1);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setIsPressed(false);
    shaderMount.current?.setSpeed?.(0.6);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (shaderMount.current?.setSpeed) {
      shaderMount.current.setSpeed(2.4);
      setTimeout(() => {
        if (isHovered) {
          shaderMount.current?.setSpeed?.(1);
        } else {
          shaderMount.current?.setSpeed?.(0.6);
        }
      }, 300);
    }

    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const ripple = { x, y, id: rippleId.current++ };

      setRipples((prev) => [...prev, ripple]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== ripple.id));
      }, 600);
    }

    onClick?.(e);
  };

  return (
    <div className={`relative inline-flex items-center justify-center align-middle ${className}`}>
      <div style={{ perspective: "1000px" }} className="w-full h-full">
        <div
          className="relative w-full h-full flex items-center justify-center min-h-[42px] px-5 py-2.5 rounded-full transition-all duration-300"
          style={{
            transformStyle: "preserve-3d",
          }}
        >
          {/* Label Container Layer */}
          <div
            className="relative z-30 flex items-center justify-center gap-2 pointer-events-none font-bold text-xs sm:text-sm text-gray-100 tracking-tight"
            style={{
              transform: "translateZ(20px)",
              textShadow: "0px 1px 3px rgba(0, 0, 0, 0.8)",
            }}
          >
            {displayContent}
          </div>

          {/* Inner Dark Glass Surface Layer */}
          <div
            className="absolute inset-0 z-20 rounded-full transition-all duration-300 pointer-events-none overflow-hidden"
            style={{
              transform: `translateZ(10px) ${isPressed ? "scale(0.97)" : "scale(1)"}`,
              background: "linear-gradient(180deg, rgba(32, 32, 32, 0.85) 0%, rgba(0, 0, 0, 0.95) 100%)",
              boxShadow: isPressed
                ? "inset 0px 2px 4px rgba(0, 0, 0, 0.6)"
                : "inset 0px 1px 1px rgba(255, 255, 255, 0.15)",
            }}
          />

          {/* Liquid Metal Shader Canvas Background Layer */}
          <div
            className="absolute inset-0 z-10 rounded-full transition-all duration-300 pointer-events-none"
            style={{
              transform: `translateZ(0px) ${isPressed ? "scale(0.97)" : "scale(1)"}`,
              boxShadow: isPressed
                ? "0px 0px 0px 1px rgba(0, 0, 0, 0.5)"
                : isHovered
                ? "0px 0px 15px 2px rgba(249, 115, 22, 0.4), 0px 4px 12px rgba(0, 0, 0, 0.4)"
                : "0px 0px 0px 1px rgba(255, 255, 255, 0.1), 0px 4px 8px rgba(0, 0, 0, 0.3)",
            }}
          >
            <div
              ref={shaderRef}
              className="shader-container-serviq absolute inset-0 rounded-full overflow-hidden"
            />
          </div>

          {/* Interactive Trigger Button */}
          <button
            ref={buttonRef}
            onClick={handleClick}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onMouseDown={() => setIsPressed(true)}
            onMouseUp={() => setIsPressed(false)}
            disabled={disabled}
            className="absolute inset-0 z-40 w-full h-full bg-transparent border-none cursor-pointer outline-none rounded-full overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              transform: "translateZ(25px)",
            }}
            {...props}
          >
            {ripples.map((ripple) => (
              <span
                key={ripple.id}
                style={{
                  position: "absolute",
                  left: `${ripple.x}px`,
                  top: `${ripple.y}px`,
                  width: "20px",
                  height: "20px",
                  borderRadius: "50%",
                  background: "radial-gradient(circle, rgba(255, 255, 255, 0.5) 0%, rgba(255, 255, 255, 0) 70%)",
                  pointerEvents: "none",
                  animation: "liquid-ripple 0.6s ease-out",
                }}
              />
            ))}
          </button>
        </div>
      </div>
    </div>
  );
}

export default LiquidMetalButton;
