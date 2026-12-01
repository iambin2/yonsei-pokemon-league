// the site's language as a hook (lang.js): a component that reads it draws again when it changes
import { useSyncExternalStore } from "react";
import { lang, onLang } from "./lang.js";

export const useLang = () => useSyncExternalStore(onLang, lang, () => "ko");
