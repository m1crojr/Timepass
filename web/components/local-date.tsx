"use client";
import { useEffect, useState } from "react";

/** Today's date in the user's own time zone, as YYYY-MM-DD. */
export function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** A date input that defaults to the user's local today. Set after mount, so server and browser render the same HTML. */
export function LocalDateInput(props: { id: string; name: string; className?: string }) {
  const [v, setV] = useState("");
  useEffect(() => setV((cur) => cur || localToday()), []);
  return <input type="date" required {...props} value={v} onChange={(e) => setV(e.target.value)} />;
}
