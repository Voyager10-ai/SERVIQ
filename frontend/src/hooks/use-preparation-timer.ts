"use client";

import { useState, useEffect } from "react";

export type TimerAlertLevel = "normal" | "attention" | "delayed";

interface UsePreparationTimerOptions {
  startTimeISO?: string | null;
  attentionThresholdMins?: number; // default 15
  delayedThresholdMins?: number;  // default 25
}

export function usePreparationTimer({
  startTimeISO,
  attentionThresholdMins = 15,
  delayedThresholdMins = 25,
}: UsePreparationTimerOptions) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!startTimeISO) {
      setElapsedSeconds(0);
      return;
    }

    const calculateElapsed = () => {
      const startMs = new Date(startTimeISO).getTime();
      const nowMs = Date.now();
      const diffSecs = Math.max(0, Math.floor((nowMs - startMs) / 1000));
      setElapsedSeconds(diffSecs);
    };

    calculateElapsed();
    const interval = setInterval(calculateElapsed, 1000);
    return () => clearInterval(interval);
  }, [startTimeISO]);

  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  const formattedTime = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  let alertLevel: TimerAlertLevel = "normal";
  if (minutes >= delayedThresholdMins) {
    alertLevel = "delayed";
  } else if (minutes >= attentionThresholdMins) {
    alertLevel = "attention";
  }

  return {
    elapsedSeconds,
    formattedTime,
    minutes,
    alertLevel,
  };
}
