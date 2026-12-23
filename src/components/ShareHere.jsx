import React, { useState } from "react";
import { shareLink } from "../services/communityStore.js";
import { t } from "../i18n/t.js";

/* 링크 공유 (2026-11-22): the sheet that is open now, as its own address (a trainer, a Pokémon, a title: each sheet writes its key into
   the address as it opens). A phone gets the share sheet, a computer the clipboard, and the key says so for a moment. It is a word in
   the sheet's head beside the × (Modal's action, 2026-12-24). */
export default function ShareHere({ title = "" }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const how = await shareLink(Object.fromEntries(new URLSearchParams(window.location.search)), title);
    if (how === "copied") { setCopied(true); setTimeout(() => setCopied(false), 2000); }
  };
  return <button type="button" className="t15 share-here" onClick={share}>{copied ? t("복사 완료") : t("링크 공유")}</button>;
}
