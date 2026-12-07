import { useEffect, useState } from "react";

// Becomes true once `active` has stayed true for 4 seconds. On Render's free
// plan the API sleeps when unused and can take up to a minute to wake up, so
// a slow request gets an explanation instead of a spinner that seems stuck.
export function useSlow(active, delay = 4000) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setSlow(true), delay);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [active, delay]);

  return active && slow;
}
