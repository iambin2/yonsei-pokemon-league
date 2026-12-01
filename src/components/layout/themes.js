/* the three ways the board can be lit (더보기's 화면 and the top bar's theme menu read this one list; App.jsx's chooseTheme applies one;
   고대비 stands beside it as a toggle so dark and light high contrast are both one press away) */
import { liveRow, t } from "../../i18n/t.js";

export const THEMES = [liveRow("dark", () => t("어둡게")), liveRow("light", () => t("밝게")), liveRow("system", () => t("기기 설정"))];
