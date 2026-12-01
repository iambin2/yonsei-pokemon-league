/* The site's catalogs against its code (src/i18n, tests/i18nCatalog.test.mjs).
     npm run i18n:keys    adds every t() key the catalogs lack to en.json and ja.json as null (a translator fills the nulls) and drops the
                          keys no code uses any more
   collectKeys reads the first argument of every t("…") and t(`…`); findUnwrapped lists the Korean a visitor file shows outside t().
   It skips comments, t()'s first argument, regular expressions, object keys written in Korean ({ 공개: "open" }), and a line ending
   in // i18n-keep: 이유 (Korean that is data, never shown as it is). */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join, relative } from "node:path";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const at = f => join(ROOT, f);
// the admin's and the developers' screens stay Korean (docs/superpowers/plans/2026-12-01-site-languages.md, Global Constraints)
const ADMIN = new Set(["AdminEditors.jsx", "BracketWizard.jsx", "BracketApply.jsx", "LinkRequests.jsx", "ClientErrors.jsx", "DevKitPage.jsx",
  "BattleLabPage.jsx", "ChampionsBracketControls.jsx", "adminTasks.js", "changeLog.js"]);
/* the visitor files not moved to t() yet; each screen's task takes its own files off (the plan's Task 7), and the list goes when empty */
export const I18N_PENDING = [
  "src/components/AccountKeys.jsx",
  "src/components/ChangeLog.jsx",
  "src/components/CommunityReports.jsx",
  "src/components/ShareHere.jsx",
  "src/components/TitleFaces.jsx",
  "src/components/common/Board.jsx",
  "src/components/common/ChampionPlaques.jsx",
  "src/components/common/ChampionSheet.jsx",
  "src/components/common/Dropdown.jsx",
  "src/components/common/ErrorNote.jsx",
  "src/components/common/LazyContent.jsx",
  "src/components/common/ListSearch.jsx",
  "src/components/common/Loader.jsx",
  "src/components/common/Modal.jsx",
  "src/components/common/NoticeRows.jsx",
  "src/components/common/Pager.jsx",
  "src/components/common/PickerSheet.jsx",
  "src/components/common/PushControl.jsx",
  "src/components/common/SiteDialog.jsx",
  "src/components/common/StandTable.jsx",
  "src/components/common/TeamSheet.jsx",
  "src/components/common/Toaster.jsx",
  "src/components/home/homeFacts.js",
  "src/components/layout/Navigation.jsx",
  "src/components/layout/SiteFooter.jsx",
  "src/components/layout/SiteHeader.jsx",
  "src/components/layout/themes.js",
  "src/components/layout/title.js",
  "src/components/teamSheetImage.js",
  "src/pages/AboutPage.jsx",
  "src/pages/AlertsPage.jsx",
  "src/pages/BattlePage.jsx",
  "src/pages/BoardPage.jsx",
  "src/pages/BracketsPage.jsx",
  "src/pages/CalculatorPage.jsx",
  "src/pages/ChampionsPage.jsx",
  "src/pages/HomePage.jsx",
  "src/pages/MorePage.jsx",
  "src/pages/NewsPage.jsx",
  "src/pages/PrivacyPage.jsx",
  "src/pages/RecordsPage.jsx",
  "src/pages/StatusPage.jsx",
  "src/pages/TeamBuilderPage.jsx",
  "src/pages/TitlesPage.jsx",
  "src/pages/battle/Choices.jsx",
  "src/pages/battle/Cups.jsx",
  "src/pages/battle/Live.jsx",
  "src/pages/battle/Replay.jsx",
  "src/pages/battle/Sets.jsx",
  "src/pages/battle/Stage.jsx",
  "src/pages/battle/Streak.jsx",
  "src/pages/battle/battleWords.js",
  "src/pages/battle/cpu.worker.js",
  "src/pages/battle/cries.js",
  "src/pages/battle/stageFx.js",
  "src/pages/battle/tower.js",
  "src/pages/battleLabTeams.js",
  "src/pages/builder/BuilderPanels.jsx",
  "src/services/accountTeams.js",
  "src/services/announcementDeletionPolicy.js",
  "src/services/announcementPush.js",
  "src/services/announcementPushPolicy.js",
  "src/services/announcementTimes.js",
  "src/services/battleDamage.js",
  "src/services/battleLog.js",
  "src/services/battleService.js",
  "src/services/battleWatch.js",
  "src/services/bracketDrawLifecycle.js",
  "src/services/bracketLowerPlacements.js",
  "src/services/bracketMatchSnapshot.js",
  "src/services/bracketProjection.js",
  "src/services/bracketRankingAwardSnapshot.js",
  "src/services/bracketResultSnapshot.js",
  "src/services/bracketSchedule.js",
  "src/services/bracketTeamParticipants.js",
  "src/services/bracketWinnerPlan.js",
  "src/services/calculatorCore.js",
  "src/services/calendarFile.js",
  "src/services/championsCore.js",
  "src/services/championsService.js",
  "src/services/communityItems.js",
  "src/services/communityReports.js",
  "src/services/communityStore.js",
  "src/services/cpuLevels.js",
  "src/services/dateFormat.js",
  "src/services/eventName.js",
  "src/services/finalSubmissionLifecycle.js",
  "src/services/groupBracketCore.js",
  "src/services/hallOfFamePresentation.js",
  "src/services/josa.js",
  "src/services/lastEvent.js",
  "src/services/leagueIntake.js",
  "src/services/legacyPartyImages.js",
  "src/services/normalizedCompetitionService.js",
  "src/services/normalizedDb.js",
  "src/services/normalizedParticipantService.js",
  "src/services/normalizedRecordsProjection.js",
  "src/services/normalizedRecordsService.js",
  "src/services/playerRename.js",
  "src/services/privateBracket.js",
  "src/services/qrCode.js",
  "src/services/recordSync.js",
  "src/services/recordsAnalytics.js",
  "src/services/recordsExport.js",
  "src/services/recordsPokemon.js",
  "src/services/recordsPresentation.js",
  "src/services/seasonLabel.js",
  "src/services/siteConfig.js",
  "src/services/streak.js",
  "src/services/submissionDue.js",
  "src/services/teamBuilderCore.js",
  "src/services/teamSubmission.js",
  "src/services/titleAwards.js",
  "src/services/titleLooks.js",
  "src/services/towerTitles.js",
  "src/services/visitorAuth.js",
];

function walk(dir) {
  return readdirSync(at(dir), { withFileTypes: true }).flatMap(e => {
    const path = `${dir}/${e.name}`;
    return e.isDirectory() ? walk(path) : /\.(jsx?|mjs)$/.test(e.name) ? [path] : [];
  });
}
// every source file that may call t(), as paths from the repository's root
export const sourceFiles = () => walk("src").filter(f => !f.startsWith("src/data/"));
export const visitorFiles = () => ["src/pages", "src/components", "src/services"].flatMap(walk)
  .filter(f => /\.jsx?$/.test(f) && !ADMIN.has(f.split("/").pop()) && !I18N_PENDING.includes(f));

const read = f => readFileSync(at(f), "utf8").replace(/\r/g, "");
const KEY = /(?<![\w.$])t\(\s*("(?:[^"\\\n]|\\.)*"|`(?:[^`\\$]|\\.|\$(?!\{))*`)/g;
const unquote = lit => (lit[0] === '"' ? JSON.parse(lit) : lit.slice(1, -1).replace(/\\(.)/g, "$1"));

export function collectKeys(files) {
  const keys = new Map();
  for (const f of files) for (const m of blank(read(f)).matchAll(KEY)) {
    const k = unquote(m[1]);
    keys.set(k, [...(keys.get(k) || []), f]);
  }
  return keys;
}

// comments become spaces, so lines keep their numbers and nothing inside a comment is read
const blank = src => src.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " ")).replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
const HANGUL = /[가-힣]/;

export function findUnwrapped(files) {
  const found = [];
  for (const f of files) {
    const lines = read(f).split("\n");
    const src = blank(lines.join("\n"))
      .replace(KEY, "t(_")
      .replace(/(?<=[(,=:[!&|?{};]\s*)\/(?![*/])(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[dgimsuy]*/g, "/_/")
      .replace(/(?<=(?:^|[{,\s])\s*)[\p{L}\p{N}_$]*[가-힣][\p{L}\p{N}_$]*(?=\s*:(?!:))/gmu, "_");
    src.split("\n").forEach((line, i) => {
      if (HANGUL.test(line) && !/\/\/\s*i18n-keep:/.test(lines[i])) found.push({ file: f, line: i + 1, text: lines[i].trim().slice(0, 160) });
    });
  }
  return found;
}

export const readCatalog = lang => JSON.parse(readFileSync(at(`src/i18n/${lang}.json`), "utf8"));
// a catalog entry's text: the string, or an English plural's "other"
export const valueOf = entry => (typeof entry === "string" ? entry : entry?.other);
// the placeholders of a line, in order and once each: "{1} of {0:topic}" is ["0:topic", "1"]
export const holes = text => [...new Set(String(text ?? "").match(/\{\d+(?::\w+)?\}/g) || [])].map(h => h.slice(1, -1))
  .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const keys = collectKeys(sourceFiles());
  for (const lang of ["en", "ja"]) {
    const old = readCatalog(lang);
    const next = {};
    for (const [k, v] of Object.entries(old)) if (keys.has(k)) next[k] = v;
    let added = 0;
    for (const k of keys.keys()) if (!(k in next)) { next[k] = null; added += 1; }
    writeFileSync(at(`src/i18n/${lang}.json`), `${JSON.stringify(next, null, 2)}\n`);
    console.log(`${lang}.json: ${Object.keys(next).length} keys, ${added} added, ${Object.keys(old).length + added - Object.keys(next).length} dropped`);
  }
  const left = findUnwrapped(visitorFiles());
  if (left.length) console.log(`${left.length} lines of Korean outside t() in ${new Set(left.map(l => l.file)).size} files: ${relative(ROOT, at(left[0].file))}:${left[0].line} …`);
}
