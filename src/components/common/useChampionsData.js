import { useCallback, useEffect, useRef, useState } from "react";
import { championsData } from "../../services/index.js";
import { useLang } from "../../i18n/useLang.js";

export function useChampionsData({ onLoad } = {}) {
  const [attempt, setAttempt] = useState(0);
  const [detailData, setDetailData] = useState(null);
  const [detailStatus, setDetailStatus] = useState("loading");
  const [koreanNames, setKoreanNames] = useState(() => new Map());
  const [localizationStatus, setLocalizationStatus] = useState("idle");
  const onLoadRef = useRef(onLoad);
  onLoadRef.current = onLoad;

  useEffect(() => {
    let cancelled = false;
    setDetailStatus("loading");
    championsData.load().then(data => {
      if (cancelled) return;
      setDetailData(data);
      setDetailStatus("ready");
      onLoadRef.current?.(data);
    }).catch(error => {
      console.error("Champions detail data unavailable:", error);
      if (!cancelled) setDetailStatus("error");
    });
    return () => { cancelled = true; };
  }, [attempt]);

  const language = useLang();
  useEffect(() => {
    let cancelled = false;
    championsData.loadSpeciesNames(language).then(names => {
      if (cancelled) return;
      setKoreanNames(names.koreanByEnglish);
      setLocalizationStatus("ready");
    }).catch(error => {
      console.warn("Korean species names unavailable:", error);
      if (!cancelled) setLocalizationStatus("error");
    });
    return () => { cancelled = true; };
  }, [attempt, language]);

  const retry = useCallback(() => setAttempt(n => n + 1), []);

  return { detailData, detailStatus, koreanNames, localizationStatus, language, retry };
}
