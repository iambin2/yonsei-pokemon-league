import { useEffect, useState } from "react";
import { siteAlert } from "./SiteDialog.jsx";
import { readCommunity, readErrorText } from "../../services/communityStore.js";
import { freshRead, peekRead } from "../../services/readCache.js";
import { t } from "../../i18n/t.js";

export function useCommunityList(
  key,
  { deps = [], flash, errorMessage } = {}
) {
  const [posts, setPosts] = useState(() => peekRead(key) || null);
  const [loadError, setLoadError] = useState("");
  const [fresh, setFresh] = useState(false);

  const reload = async () => {
    try {
      setPosts(await freshRead(key, () => readCommunity(key)));
      setLoadError("");
    } catch (error) {
      setLoadError(readErrorText(error, errorMessage || t("글을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.")));
    } finally {
      setFresh(true);
    }
  };

  useEffect(() => {
    void reload();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (write, done) => {
    try {
      await write();
      await reload();
      if (done) flash?.(done);
      return true;
    } catch (error) {
      siteAlert(t("저장하지 못했습니다."), error?.message || t("잠시 뒤 다시 시도해 주세요."));
      return false;
    }
  };

  return { posts, setPosts, loadError, fresh, reload, run };
}
