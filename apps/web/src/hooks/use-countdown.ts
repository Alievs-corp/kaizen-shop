import { useCallback, useEffect, useRef, useState } from "react";

export function useCountdown() {
  const [left, setLeft] = useState(0);
  const deadline = useRef(0);
  const running = left > 0;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setLeft(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)));
    }, 500);
    return () => window.clearInterval(timer);
  }, [running]);

  const start = useCallback((seconds: number) => {
    deadline.current = Date.now() + seconds * 1000;
    setLeft(seconds);
  }, []);

  return { left, start };
}
