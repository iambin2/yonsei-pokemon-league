import { startTransition, useEffect, useState } from "react";

/* false while a screen first stands, true from the next frame: a long list draws the rows its first view holds and fills the rest behind
   them, so the press that opened it is answered at once (DESIGN.md "Motion", Loading) */
export function useStood() {
  const [stood, setStood] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => startTransition(() => setStood(true))); return () => cancelAnimationFrame(id); }, []);
  return stood;
}
