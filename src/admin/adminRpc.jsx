import React from "react";
import { SectionHead } from "../components/common/Board.jsx";
import ErrorNote from "../components/common/ErrorNote.jsx";
import { supa } from "../storage.js";

export async function adminRpc(name, params, failMsg) {
  if (!supa) return null;
  const { data, error } = await supa.rpc(name, params);
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") return null;
    throw new Error(failMsg);
  }
  return data || [];
}

export function AdminSection({ id, title, link, onLink, note, children }) {
  return (
    <section className="ad-block" aria-labelledby={id}>
      <SectionHead id={id} title={title} link={link} onLink={onLink} />
      {note ? <ErrorNote>{note}</ErrorNote> : children}
    </section>
  );
}
