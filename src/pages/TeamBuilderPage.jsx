import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Dropdown, Field, Icon, Loader, Modal, Segmented, siteAlert, siteConfirm } from "../components/index.js";
import { teamToText, textToTeam } from "../services/showdownText.js";
import { Bang, Bar, Cell, Choice, Dock, Mon, OptionRows, SectionHead, Six, Steps, TabsLine, TypeGrid } from "../components/common/Board.jsx";
import PickerSheet, { PickField } from "../components/common/PickerSheet.jsx";
import { saveTeamSheetImage } from "../components/teamSheetImage.js";
import { ShowcaseCompose } from "./BoardPage.jsx";
import { useCommunityList } from "../components/common/useCommunityList.js";
import { SHOWCASE_KEY } from "../services/communityStore.js";
import { STAGGER, place } from "../components/common/motion.js";
import { useStood } from "../components/common/useStood.js";
import { dotDate, formatDate } from "../services/dateFormat.js";
import { readSavedTeams as readStoredTeams } from "../services/battleTeams.js";
import { useChampionsData } from "../components/common/useChampionsData.js";
import { replaceQueryParams } from "../components/common/useQueryState.js";
import { sep, t } from "../i18n/t.js";
import { useLang } from "../i18n/useLang.js";
import { lang } from "../i18n/lang.js";
import { CUP_RULES, DEFAULT_REGULATION_ID, KO, REGULATIONS, TYPE_OPTIONS, resolveRegulationId } from "../data/index.js";
import { championsData, findSubmissionRegistration, getEvent, getSubmissionWriteGate, listRegistrationSubmissions, submitEventTeamSnapshot } from "../services/index.js";
import {
  ALIGNMENTS,
  DRAFT_SAVE_DELAY_MS,
  DRAFT_SCHEMA_VERSION,
  DRAFT_STORAGE_KEY,
  STAT_KEYS,
  STAT_LABELS,
  TEAM_SCHEMA_VERSION,
  TEAM_STORAGE_KEY,
  TYPE_KO,
  alignmentDisplay,
  alignmentFor,
  abilityName,
  bilingualName,
  buildTeamSheet,
  INCOMING_TEAM_KEY,
  calculatedStat,
  dexRecord,
  itemDisplay,
  itemEnglishName,
  itemName,
  learnsetFor,
  localizedPokemonName,
  makeMember,
  makeUid,
  BUILDER_SORTS,
  builderSearchSuggestions,
  builderSearchVocabulary,
  builderSortValue,
  matchesBuilderSearch,
  parseBuilderSearch,
  memberFromSaved,
  CATEGORY_KO,
  moveEnglishName,
  moveMetadata,
  moveName,
  normalizeDraft,
  normalizeSavedTeam,
  membersRemovedByRuleChange,
  pokemonMatchesCupRule,
  pokemonPoolForRegulation,
  replaceMemberPokemon,
  requiredItemForPokemon,
  abilitiesFor,
  formatSavedDate,
  serializeMembers,
  speciesIdentity,
  spriteUrl,
  onSpriteError,
  validateSubmissionEligibility,
  validateTeam,
  resolveEventRuleSelection,
  cupRuleWords,
  regulationName,
  typeName,
  typeRows,
} from "../services/teamBuilderCore.js";
import { multiplierMark, teamMatchups } from "../services/teamTypeChart.js";
import { deleteAccountTeam, deviceCopy, onlyOnDevice, putAccountTeams, readAccountTeams } from "../services/accountTeams.js";
import { VISITOR_EVENT, visitorSignedIn } from "../services/visitorAuth.js";
import Button from "../components/common/Button.jsx";
import { BaseStatStrip, OffEditor, OfficialSubmissionPanel, PoolList, STAT_LETTERS, TeamSlot, TypeBadges, TypeMatchups, ValidationPanel } from "./builder/BuilderPanels.jsx";


function readInitialRuleState() {
  const params = new URLSearchParams(window.location.search);
  const eventId = params.get("eventId") || "";
  const regulationId = resolveRegulationId(params.get("reg"));
  const requestedCup = params.get("cup") || "none";
  const cupRuleId = CUP_RULES[requestedCup] ? requestedCup : "none";
  const requestedType = params.get("type") || "";
  const assignedTypeId = CUP_RULES[cupRuleId]?.kind === "monotype" && TYPE_OPTIONS.some(type => type.id === requestedType) ? requestedType : "";
  return { eventId, regulationId, cupRuleId, assignedTypeId };
}

function syncRuleUrl(regulationId, cupRuleId, assignedTypeId) {
  const cupRule = CUP_RULES[cupRuleId] || CUP_RULES.none;
  replaceQueryParams({
    reg: regulationId || null,
    cup: cupRuleId && cupRuleId !== "none" ? cupRuleId : null,
    type: cupRule.kind === "monotype" && assignedTypeId ? assignedTypeId : null,
  });
}

const readSavedTeams = () => readStoredTeams({ includeEmpty: true, onError: "null" });

function writeSavedTeams(teams) {
  try {
    localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(teams));
    return true;
  } catch (error) {
    console.error("[YPL] 팀 저장 실패", error); // i18n-keep: a developer's console line
    return false;
  }
}

function readDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? normalizeDraft(JSON.parse(raw), REGULATIONS) : null;
  } catch (error) {
    console.warn("[YPL] 임시저장 데이터를 읽지 못했습니다.", error); // i18n-keep: a developer's console line
    try { localStorage.removeItem(DRAFT_STORAGE_KEY); } catch (_) { /* noop */ }
    return null;
  }
}

// read where they are drawn, in the reader's language
const SEARCH_KIND_LABEL = { get type() { return t("타입"); }, get move() { return t("기술||Move"); }, get ability() { return t("특성"); } };
const MOVE_CATEGORY_OPTIONS = () => [
  { value: "", label: t("모든 분류") },
  { value: "Physical", label: t("물리") },
  { value: "Special", label: t("특수") },
  { value: "Status", label: t("변화") },
];

/* "2026.09.09 – 2026.12.02" → "9월 9일 (수) – 12월 2일 (수)": 날짜는 사이트의 한 표기로 */
const periodText = period => String(period || "").replace(/\d{4}\.\d{2}\.\d{2}/g, d => formatDate(d));

/* an empty builder opens with parties people really use (the board's 파티 posts), the current regulation's first: one press opens the
   whole team, sets and all, to change from there */
function StartParties({ regulationId, onPick }) {
  const { posts } = useCommunityList(SHOWCASE_KEY);
  const list = (posts || []).filter(p => p.kind === "party" && REGULATIONS[p.team?.regulationId] && p.team.members?.length >= 4)
    .sort((a, b) => (b.team.regulationId === regulationId) - (a.team.regulationId === regulationId) || (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 3);
  if (!list.length) return null;
  return <section className="tb-start" aria-labelledby="tb-start-h">
    <SectionHead id="tb-start-h" title={t("실전 파티에서 시작")} />
    <div className="tb-start-list opens">{list.map(p => <button type="button" className="pn tb-start-one" key={p.id} onClick={() => onPick(p)}>
      <span className="tb-start-say"><b className="t15">{p.title}</b><span className="t12 dim reg">{[p.nick, REGULATIONS[p.team.regulationId].shortName].filter(Boolean).join(sep())}</span></span>
      <Six party={p.team.members.map(m => ({ name: m.pokemonName, img: spriteUrl(m.pokemonName) }))} />
    </button>)}</div>
  </section>;
}

export default function TeamBuilderPage({ go, flash, admin = false } = {}) {
  const initialRuleStateRef = useRef(null);
  if (!initialRuleStateRef.current) initialRuleStateRef.current = readInitialRuleState();
  const initialEventId = initialRuleStateRef.current.eventId;
  const [eventId] = useState(initialEventId);
  const [regulationId, setRegulationId] = useState(initialRuleStateRef.current.regulationId);
  const [cupRuleId, setCupRuleId] = useState(initialRuleStateRef.current.cupRuleId);
  const [assignedTypeId, setAssignedTypeId] = useState(initialRuleStateRef.current.assignedTypeId);
  const [team, setTeam] = useState([]);
  const [selectedUid, setSelectedUid] = useState(null);
  const [query, setQuery] = useState("");
  const [searchChips, setSearchChips] = useState([]);
  // 359행의 목록은 화면이 선 다음 프레임에 채운다: 누르면 빌더가 바로 서고, 목록 자리에서 바쁨 칸이 돌다가 켜진다.
  const poolShown = useStood();
  const [suggestIndex, setSuggestIndex] = useState(0);
  const [searchFocused, setSearchFocused] = useState(false);
  const [sortId, setSortId] = useState("name");
  const [sortReversed, setSortReversed] = useState(false);
  const [moveTypeFilter, setMoveTypeFilter] = useState("");
  const [moveCategoryFilter, setMoveCategoryFilter] = useState("");
  const { detailData, detailStatus, koreanNames, localizationStatus, language } = useChampionsData({
    onLoad: data => setTeam(current => current.map(member => {
      if (member.ability) return member;
      const abilities = abilitiesFor(data, member.pokemon);
      return abilities.length ? { ...member, ability: abilities[0] } : member;
    })),
  });
  const [savedTeams, setSavedTeams] = useState([]);
  const [activeSavedTeamId, setActiveSavedTeamId] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [draftStatus, setDraftStatus] = useState("idle");
  const [draftSavedAt, setDraftSavedAt] = useState(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryFromDock, setLibraryFromDock] = useState(false);
  // 쇼다운 텍스트 (2026-11-22): "in" pastes a team in, "out" shows this team as text; text is what the sheet holds
  const [textSheet, setTextSheet] = useState(null);
  const [saveName, setSaveName] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [storageAvailable, setStorageAvailable] = useState(true);
  /* 내 팀 on the Google account (accountTeams.js, docs/db/account_teams.sql): accountOn once the account answered with its teams;
     savedTeams are then the account's, and deviceOnly this device's teams not in it yet, offered once with 계정에 올리기 */
  const [accountOn, setAccountOn] = useState(false);
  const [deviceOnly, setDeviceOnly] = useState([]);
  const [uploading, setUploading] = useState(false);
  const accountOnRef = useRef(false);
  const [pendingRuleChange, setPendingRuleChange] = useState(null);
  const [pendingTeamChange, setPendingTeamChange] = useState(null);
  const [eventContext, setEventContext] = useState(null);
  const [eventContextStatus, setEventContextStatus] = useState(initialEventId ? "loading" : "idle");
  const [eventContextError, setEventContextError] = useState("");
  const [registrationName, setRegistrationName] = useState("");
  const [registration, setRegistration] = useState(null);
  const [registrationLookupError, setRegistrationLookupError] = useState("");
  const [registrationLookupBusy, setRegistrationLookupBusy] = useState(false);
  const [submissionBusy, setSubmissionBusy] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [submissionPin, setSubmissionPin] = useState("");
  const [shareTeam, setShareTeam] = useState(null);
  const [imageBusy, setImageBusy] = useState(false);
  /* N5: 폰에서는 같은 상태를 규정, 포켓몬 선택, 팀 구성의 세 단계로 나눠 보여 준다. 데스크톱은 한 화면. */
  const [step, setStep] = useState("pool");
  const stepsRef = useRef(null);
  const changeStep = useCallback(next => {
    flushSync(() => setStep(next));
    const bar = stepsRef.current;
    if (bar && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: "start" });
    place([...document.querySelectorAll(`.tb-page [data-tb-step="${next}"]`)], { step: STAGGER.row });
  }, []);
  const draftTimerRef = useRef(null);
  const restoringDraftRef = useRef(false);
  const unrestoredDraftExistsRef = useRef(false);

  const regulation = REGULATIONS[regulationId] || REGULATIONS[DEFAULT_REGULATION_ID];
  const cupRule = CUP_RULES[cupRuleId] || CUP_RULES.none;
  const selectedType = TYPE_OPTIONS.find(type => type.id === assignedTypeId) || null;
  const selectedMember = team.find(member => member.uid === selectedUid) || null;
  const selectedDetails = dexRecord(detailData, selectedMember?.pokemon);
  const selectedAbilities = abilitiesFor(detailData, selectedMember?.pokemon);
  const legalItems = useMemo(() => detailData ? championsData.legalItems(detailData, regulationId) : [], [detailData, regulationId]);
  const selectablePokemonPool = useMemo(
    () => pokemonPoolForRegulation(regulation, detailData, legalItems),
    [regulation, detailData, legalItems],
  );
  const selectedRequiredItem = requiredItemForPokemon(detailData, selectedMember?.pokemon);

  const displayPokemon = useCallback(pokemon => localizedPokemonName(pokemon, koreanNames), [koreanNames]);
  /* the matchups change only with a member's species, ability or moves, not with every slider step of its points */
  const matchupKey = team.map(member => [member.uid, member.pokemon.name, member.ability, member.moves.join("+")].join("/")).join("|");
  const matchupTeam = useMemo(() => team, [matchupKey]);
  const markDirty = useCallback(() => {
    unrestoredDraftExistsRef.current = false;
    setDirty(true);
  }, []);

  useEffect(() => {
    if (!eventId) return undefined;
    let cancelled = false;
    setEventContextStatus("loading");
    setEventContextError("");
    getEvent(eventId).then(event => {
      if (cancelled) return;
      if (!event) throw new Error(t("연결된 대회를 찾을 수 없습니다."));
      setEventContext(event);
      setEventContextStatus("ready");
    }).catch(error => {
      if (cancelled) return;
      setEventContext(null);
      setEventContextStatus("error");
      setEventContextError(error?.message || t("대회 정보를 불러오지 못했습니다."));
    });
    return () => { cancelled = true; };
  }, [eventId]);

  useEffect(() => {
    try {
      const probe = "__ypl-team-builder-storage-probe__";
      localStorage.setItem(probe, "1");
      localStorage.removeItem(probe);
      setStorageAvailable(true);
    } catch (error) {
      console.warn("[YPL] 브라우저 저장소를 사용할 수 없습니다.", error); // i18n-keep: a developer's console line
      setStorageAvailable(false);
    }

    const loadedTeams = readSavedTeams();
    const existing = loadedTeams || [];
    if (loadedTeams === null) setStorageAvailable(false);
    setSavedTeams(existing);
    const draft = readDraft();
    if (draft) {
      const requestedParams = new URLSearchParams(window.location.search);
      const requestedReg = requestedParams.get("reg");
      const requestedCup = requestedParams.get("cup");
      const requestedType = requestedParams.get("type");
      const conflictsWithExplicitLink = (requestedReg && requestedReg !== draft.regulationId)
        || (requestedCup && requestedCup !== draft.cupRuleId)
        || (requestedType && requestedType !== draft.cupRuleSettings.assignedType);

      if (conflictsWithExplicitLink) {
        unrestoredDraftExistsRef.current = true;
      } else {
        const reg = REGULATIONS[draft.regulationId];
        restoringDraftRef.current = true;
        try {
          const restored = draft.members.map(member => memberFromSaved(member, reg));
          setRegulationId(draft.regulationId);
          setCupRuleId(draft.cupRuleId);
          setAssignedTypeId(draft.cupRuleSettings.assignedType || "");
          setTeam(restored);
          const selected = restored[Math.min(draft.selectedIndex, Math.max(0, restored.length - 1))];
          setSelectedUid(selected?.uid || restored[0]?.uid || null);
          setActiveSavedTeamId(existing.some(teamItem => teamItem.id === draft.activeSavedTeamId) ? draft.activeSavedTeamId : null);
          setDirty(draft.dirty || (!draft.activeSavedTeamId && restored.length > 0));
          setDraftStatus("saved");
          setDraftSavedAt(draft.savedAt || null);
          unrestoredDraftExistsRef.current = false;
          syncRuleUrl(draft.regulationId, draft.cupRuleId, draft.cupRuleSettings.assignedType || "");
        } finally {
          restoringDraftRef.current = false;
        }
      }
    }
    setHydrated(true);
  }, []);

  /* the account's teams, read after the device's (which stand at once) and again on a sign-in or sign-out. Signed out, or before the
     SQL has run, nothing changes: this device's teams are the list, as always */
  useEffect(() => {
    if (!hydrated) return undefined;
    let on = true;
    const load = () => {
      if (!visitorSignedIn() && !accountOnRef.current) return;
      readAccountTeams().then(list => {
        if (!on) return;
        const device = readSavedTeams() || [];
        accountOnRef.current = Boolean(list);
        setAccountOn(Boolean(list));
        if (!list) { setDeviceOnly([]); setSavedTeams(device); return; }
        const teams = list.map(normalizeSavedTeam).filter(Boolean).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        setSavedTeams(teams);
        setDeviceOnly(onlyOnDevice(device, teams));
      }, error => console.warn("[YPL] 계정의 팀을 읽지 못했습니다.", error)); // i18n-keep: a developer's console line
    };
    load();
    window.addEventListener(VISITOR_EVENT, load);
    return () => { on = false; window.removeEventListener(VISITOR_EVENT, load); };
  }, [hydrated]);
  // this device keeps the account's teams and its own not yet in it, so signed out it still has them all
  const storeTeams = useCallback(next => writeSavedTeams(accountOn ? deviceCopy(next, deviceOnly) : next), [accountOn, deviceOnly]);
  const toAccount = useCallback(write => {
    if (!accountOn) return;
    write().catch(error => flash?.(error?.message && /100개/.test(error.message) ? error.message : t("계정에 저장하지 못했습니다. 이 기기에는 저장했습니다.")));
  }, [accountOn, flash]);
  const uploadDeviceTeams = useCallback(async () => {
    if (!deviceOnly.length || uploading) return;
    setUploading(true);
    try {
      await putAccountTeams(deviceOnly);
      const next = [...savedTeams, ...deviceOnly].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      writeSavedTeams(next);
      setSavedTeams(next);
      setDeviceOnly([]);
      flash?.(t("팀 {0}개를 계정에 올렸습니다.", [deviceOnly.length]));
    } catch (error) {
      setSaveMessage(error?.message || t("계정에 올리지 못했습니다."));
    } finally {
      setUploading(false);
    }
  }, [deviceOnly, uploading, savedTeams, flash]);

  useEffect(() => {
    if (!detailData) return;
    setTeam(current => current.map(member => {
      if (member.resolutionState === "unresolved") {
        const savedMember = serializeMembers([member])[0];
        const restored = memberFromSaved(savedMember, regulation, { detailData });
        if (restored.resolutionState === "resolved") return { ...restored, uid: member.uid };
      }
      const abilities = abilitiesFor(detailData, member.pokemon);
      const requiredItem = requiredItemForPokemon(detailData, member.pokemon);
      // a saved Mega that carries the Mega's own ability goes back to its base form's first
      const ability = member.ability && abilities.includes(member.ability)
        ? member.ability
        : abilities[0] || member.ability;
      const item = requiredItem || member.item;
      return ability !== member.ability || item !== member.item ? { ...member, ability, item } : member;
    }));
  }, [detailData, regulation]);

  

  const makeDraftSnapshot = useCallback(() => ({
    schemaVersion: DRAFT_SCHEMA_VERSION,
    regulationId,
    cupRuleId,
    cupRuleSettings: { assignedType: cupRule.kind === "monotype" ? assignedTypeId : "" },
    activeSavedTeamId: activeSavedTeamId || null,
    dirty: Boolean(dirty),
    selectedIndex: Math.max(0, team.findIndex(member => member.uid === selectedUid)),
    savedAt: new Date().toISOString(),
    members: serializeMembers(team, { detailData }),
  }), [regulationId, cupRuleId, cupRule.kind, assignedTypeId, activeSavedTeamId, dirty, team, selectedUid, detailData]);

  const persistDraftNow = useCallback(() => {
    if (!hydrated || !storageAvailable || restoringDraftRef.current) return false;
    if (unrestoredDraftExistsRef.current && !dirty && !team.length && !activeSavedTeamId) return false;
    try {
      if (!team.length && !activeSavedTeamId && !dirty) {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setDraftStatus("idle");
        setDraftSavedAt(null);
        return true;
      }
      const snapshot = makeDraftSnapshot();
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(snapshot));
      setDraftStatus("saved");
      setDraftSavedAt(snapshot.savedAt);
      setStorageAvailable(true);
      return true;
    } catch (error) {
      console.error("[YPL] 임시저장 실패", error); // i18n-keep: a developer's console line
      setDraftStatus("error");
      setStorageAvailable(false);
      return false;
    }
  }, [hydrated, storageAvailable, team.length, activeSavedTeamId, dirty, makeDraftSnapshot]);

  useEffect(() => {
    if (!hydrated || !storageAvailable || restoringDraftRef.current) return undefined;
    if (unrestoredDraftExistsRef.current && !dirty && !team.length && !activeSavedTeamId) return undefined;
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    setDraftStatus("pending");
    draftTimerRef.current = setTimeout(() => {
      draftTimerRef.current = null;
      persistDraftNow();
    }, DRAFT_SAVE_DELAY_MS);
    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, [hydrated, regulationId, cupRuleId, assignedTypeId, team, selectedUid, activeSavedTeamId, dirty, persistDraftNow]);

  useEffect(() => {
    const flush = () => persistDraftNow();
    const onVisibility = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [persistDraftNow]);

  useEffect(() => {
    if (!hydrated) return;
    syncRuleUrl(regulationId, cupRuleId, cupRule.kind === "monotype" ? assignedTypeId : "");
  }, [hydrated, regulationId, cupRuleId, cupRule.kind, assignedTypeId]);

  const currentSaved = savedTeams.find(saved => saved.id === activeSavedTeamId) || deviceOnly.find(saved => saved.id === activeSavedTeamId) || null;

  const validation = useMemo(() => validateTeam({
    team,
    regulation,
    regulationId,
    cupRuleId,
    assignedTypeId,
    detailData,
    detailStatus,
    legalItems,
    displayPokemon,
  }), [team, regulation, regulationId, cupRuleId, assignedTypeId, detailData, detailStatus, legalItems, displayPokemon]);

  const submissionEligibility = useMemo(() => {
    if (!eventId || !registration || eventContextError || !eventContext) return null;
    const gate = getSubmissionWriteGate(eventContext);
    if (!gate.allowed) {
      return { eligible: false, errors: [gate.error], warnings: [] };
    }
    const eligibility = validateSubmissionEligibility({
      team,
      regulation,
      regulationId,
      cupRuleId,
      assignedTypeId,
      detailData,
      detailStatus,
      legalItems,
      displayPokemon,
    });
    return gate.warning
      ? { ...eligibility, warnings: [...eligibility.warnings, gate.warning] }
      : eligibility;
  }, [eventId, registration, eventContext, eventContextError, team, regulation, regulationId, cupRuleId, assignedTypeId, detailData, detailStatus, legalItems, displayPokemon]);

  const lookupSubmissionRegistration = useCallback(async () => {
    if (!eventId || !registrationName.trim()) return;
    setRegistrationLookupBusy(true);
    setRegistrationLookupError("");
    setSubmissionError("");
    setRegistration(null);
    try {
      const result = await findSubmissionRegistration(eventId, registrationName);
      if (!result) {
        setRegistrationLookupError(t("해당 이름의 참가 신청을 찾을 수 없습니다."));
      } else {
        setRegistration(result);
        setEventContext(result.event);
      }
    } catch (error) {
      setRegistrationLookupError(error?.code === "YPL_AMBIGUOUS_REGISTRATION"
        ? t("동일한 이름의 신청자가 있어 자동으로 확인할 수 없습니다. 운영진에게 문의해 주세요.")
        : error?.message || t("신청 정보를 확인하지 못했습니다. 잠시 뒤 다시 시도해 주세요."));
    } finally {
      setRegistrationLookupBusy(false);
    }
  }, [eventId, registrationName]);

  const submitCurrentTeam = useCallback(async () => {
    if (!eventContext || !registration || !submissionEligibility?.eligible || submissionBusy) return;
    setSubmissionBusy(true);
    setSubmissionError("");
    try {
      const saved = await submitEventTeamSnapshot({
        eventId: registration.event.id,
        registrationId: registration.registration.id,
        registrationName: registration.registration.registration_name,
        registrationSource: registration.registration.registration_source,
        eligibility: submissionEligibility,
        team,
        regulationId,
        cupRuleId,
        cupRuleSettings: { assignedType: cupRule.kind === "monotype" ? assignedTypeId : "" },
        detailData,
        pin: submissionPin,
      });
      setRegistration(current => current ? { ...current, latestSubmission: {
        id: saved.submission_id,
        registration_id: registration.registration.id,
        snapshot_id: saved.snapshot_id,
        revision: saved.revision,
        submitted_at: saved.submittedAt,
        source: "team_builder",
      } } : current);
      setJustSubmitted(true);
    } catch (error) {
      setSubmissionError(error?.message || t("파티 제출을 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요."));
    } finally {
      setSubmissionBusy(false);
    }
  }, [eventContext, registration, submissionEligibility, submissionBusy, eventId, registrationName, team, regulationId, cupRuleId, cupRule.kind, assignedTypeId, detailData, submissionPin]);

  const eligiblePool = useMemo(() => {
    const base = selectablePokemonPool;
    if (cupRule.kind !== "monotype") return base;
    if (!assignedTypeId || !detailData) return [];
    return base.filter(pokemon => pokemonMatchesCupRule({ pokemon, cupRuleId, assignedTypeId, detailData }));
  }, [selectablePokemonPool, cupRule.kind, assignedTypeId, detailData, cupRuleId]);

  const searchVocabulary = useMemo(() => builderSearchVocabulary(detailData, eligiblePool), [detailData, eligiblePool]);
  const searchSuggestions = useMemo(() => builderSearchSuggestions(searchVocabulary, query, searchChips), [searchVocabulary, query, searchChips]);
  const showSuggestions = searchFocused && searchSuggestions.length > 0;
  // 입력한 글자는 바로 보이고, 359행 거르기와 다시 그리기는 그 뒤에 따라온다(React가 입력을 먼저 처리한다).
  const deferredQuery = useDeferredValue(query);
  const deferredChips = useDeferredValue(searchChips);
  const searchFilters = useMemo(() => [...deferredChips, ...parseBuilderSearch(detailData, deferredQuery)], [deferredChips, detailData, deferredQuery]);
  const filteredPool = useMemo(() => {
    const byName = (a, b) => displayPokemon(a).localeCompare(displayPokemon(b), "ko");
    const direction = sortReversed ? -1 : 1;
    const value = pokemon => builderSortValue(detailData, pokemon, sortId) ?? -1;
    return eligiblePool
      .filter(pokemon => matchesBuilderSearch(detailData, pokemon, displayPokemon(pokemon), searchFilters))
      .sort((a, b) => sortId === "name" ? byName(a, b) * direction : (value(b) - value(a)) * direction || byName(a, b));
  }, [eligiblePool, detailData, displayPokemon, searchFilters, sortId, sortReversed]);

  // 목록이 보는 팀은 종 구성(누가 어느 칸에 있는지)뿐이다. 능력 포인트, 기술, 도구가 바뀌어도 같은 값을 돌려준다.
  const occupancyKey = team.map(member => `${member.uid}:${member.pokemon?.name}`).join("|");
  const occupancy = useMemo(() => new Map(team.map(member => [speciesIdentity(detailData, member.pokemon), { uid: member.uid, name: member.pokemon?.name }])),
    [occupancyKey, detailData]); // eslint-disable-line react-hooks/exhaustive-deps

  const addSearchChip = useCallback(entry => {
    if (!entry) return;
    setSearchChips(current => [...current, { kind: entry.kind, id: entry.id, label: entry.label }]);
    setQuery("");
    setSuggestIndex(0);
  }, []);

  const onSearchKeyDown = event => {
    if (event.nativeEvent.isComposing) return; // a Korean IME is still composing; its Enter only commits the syllable
    if (event.key === "ArrowDown" && showSuggestions) {
      event.preventDefault();
      setSuggestIndex(index => (index + 1) % searchSuggestions.length);
    } else if (event.key === "ArrowUp" && showSuggestions) {
      event.preventDefault();
      setSuggestIndex(index => (index - 1 + searchSuggestions.length) % searchSuggestions.length);
    } else if (event.key === "Enter" && showSuggestions) {
      event.preventDefault();
      addSearchChip(searchSuggestions[suggestIndex] || searchSuggestions[0]);
    } else if (event.key === "Escape") {
      setSearchFocused(false);
    } else if (event.key === "Backspace" && !query && searchChips.length) {
      setSearchChips(current => current.slice(0, -1));
    }
  };

  const updateMember = useCallback((uid, patch) => {
    setTeam(current => current.map(member => member.uid === uid ? { ...member, ...patch } : member));
    markDirty();
  }, [markDirty]);

  const updateStat = useCallback((member, key, value) => {
    const otherTotal = STAT_KEYS.filter(stat => stat !== key).reduce((sum, stat) => sum + Number(member.statPoints?.[stat] || 0), 0);
    const maxByTotal = Math.max(0, 66 - otherTotal);
    const next = Math.max(0, Math.min(32, maxByTotal, Number(value) || 0));
    updateMember(member.uid, { statPoints: { ...member.statPoints, [key]: next } });
  }, [updateMember]);

  const addPokemon = useCallback(pokemon => {
    if (!pokemonMatchesCupRule({ pokemon, cupRuleId, assignedTypeId, detailData })) return;
    const identity = speciesIdentity(detailData, pokemon);
    const sameSpeciesMember = team.find(member => speciesIdentity(detailData, member.pokemon) === identity);
    if (sameSpeciesMember) {
      if (sameSpeciesMember.uid !== selectedUid || sameSpeciesMember.pokemon.name === pokemon.name) return;
      const replacement = replaceMemberPokemon(sameSpeciesMember, pokemon, { detailData });
      setTeam(current => current.map(member => member.uid === sameSpeciesMember.uid ? replacement : member));
      markDirty();
      return;
    }
    if (team.length >= (regulation.maxTeamSize || 6)) { flash?.(t("이미 6마리가 모두 찼습니다.")); return; }
    const member = makeMember(pokemon, { detailData });
    const abilities = abilitiesFor(detailData, pokemon);
    if (abilities.length) member.ability = abilities[0];
    setTeam(current => [...current, member]);
    setSelectedUid(member.uid);
    markDirty();
  }, [team, regulation.maxTeamSize, detailData, cupRuleId, assignedTypeId, selectedUid, markDirty, flash]);

  const addPokemonRef = useRef(addPokemon);
  addPokemonRef.current = addPokemon;
  const onAddPokemon = useCallback(pokemon => addPokemonRef.current(pokemon), []);

  const removeMember = useCallback(uid => {
    const index = team.findIndex(member => member.uid === uid);
    const removed = team[index];
    if (!removed) return;
    const next = team.filter(member => member.uid !== uid);
    setTeam(next);
    if (uid === selectedUid) setSelectedUid(next[index]?.uid || next[index - 1]?.uid || null);
    markDirty();
    /* Confirm by undo (DESIGN.md "Sheets, dialogs, toasts"): it goes at once and the toast puts it back where it stood.
       It goes back only into the team it left: not a full one, not one that took the same Pokémon since, not another team loaded meanwhile. */
    const species = speciesIdentity(detailData, removed.pokemon);
    const max = regulation.maxTeamSize || 6;
    flash?.(t("{0:object} 팀에서 뺐습니다.", [displayPokemon(removed.pokemon)]), { label: t("되돌리기"), run: () => {
      setTeam(current => {
        const same = next.length ? next.every(member => current.some(now => now.uid === member.uid)) : current.length === 0;
        if (!same || current.length >= max || current.some(member => member.uid === uid || speciesIdentity(detailData, member.pokemon) === species)) return current;
        return [...current.slice(0, index), removed, ...current.slice(index)];
      });
      setSelectedUid(uid);
      markDirty();
    } });
  }, [team, selectedUid, markDirty, detailData, regulation.maxTeamSize, displayPokemon, flash]);

  const applyRuleChange = useCallback(change => {
    const nextRegulation = REGULATIONS[change.regulationId] || regulation;
    const nextTeam = team.filter(member => !change.removedUids.includes(member.uid));
    setRegulationId(change.regulationId);
    setCupRuleId(change.cupRuleId);
    setAssignedTypeId(change.assignedTypeId);
    setTeam(nextTeam);
    if (!nextTeam.some(member => member.uid === selectedUid)) setSelectedUid(nextTeam[0]?.uid || null);
    setPendingRuleChange(null);
    markDirty();
    return nextRegulation;
  }, [regulation, team, selectedUid, markDirty]);

  const requestRuleChange = useCallback(change => {
    if (!change.removedMembers.length) {
      applyRuleChange({ ...change, removedUids: [] });
      return;
    }
    setPendingRuleChange({
      ...change,
      removedUids: change.removedMembers.map(member => member.uid),
    });
  }, [applyRuleChange]);

  const switchRegulation = useCallback(nextId => {
    const next = REGULATIONS[nextId];
    if (!next || nextId === regulationId) return;
    // Preserve the existing regulation-change semantics: only the new
    // regulation's Pokémon pool removes members. Cup legality remains the
    // validator's responsibility until its own rule is changed.
    const removedMembers = membersRemovedByRuleChange({ team, regulation: next, cupRuleId: "none", detailData });
    requestRuleChange({ regulationId: nextId, cupRuleId, assignedTypeId, removedMembers });
  }, [regulationId, team, cupRuleId, assignedTypeId, detailData, requestRuleChange]);

  const switchCupRule = useCallback(nextId => {
    if (!CUP_RULES[nextId] || nextId === cupRuleId) return;
    const nextAssignedTypeId = "";
    const nextRule = CUP_RULES[nextId];
    const removedMembers = membersRemovedByRuleChange({ team, regulation, cupRuleId: nextId, assignedTypeId: nextAssignedTypeId, detailData });
    requestRuleChange({ regulationId, cupRuleId: nextId, assignedTypeId: nextAssignedTypeId, removedMembers, ruleName: nextRule.name });
  }, [cupRuleId, team, regulation, regulationId, detailData, requestRuleChange]);

  const switchCupRuleType = useCallback(nextTypeId => {
    const next = TYPE_OPTIONS.some(type => type.id === nextTypeId) ? nextTypeId : "";
    if (next === assignedTypeId) return;
    const removedMembers = membersRemovedByRuleChange({ team, regulation, cupRuleId, assignedTypeId: next, detailData });
    requestRuleChange({ regulationId, cupRuleId, assignedTypeId: next, removedMembers, ruleName: CUP_RULES[cupRuleId]?.name });
  }, [assignedTypeId, team, regulation, cupRuleId, regulationId, detailData, requestRuleChange]);

  const eventRuleSelection = useMemo(() => {
    return resolveEventRuleSelection(eventContext);
  }, [eventContext]);

  useEffect(() => {
    if (!eventRuleSelection || eventRuleSelection.error) {
      if (eventRuleSelection?.error) setEventContextError(eventRuleSelection.error);
      return;
    }
    const { regulationId: nextRegulationId, cupRuleId: nextCupRuleId } = eventRuleSelection;
    const nextAssignedTypeId = CUP_RULES[nextCupRuleId].kind === "monotype"
      && TYPE_OPTIONS.some(type => type.id === assignedTypeId) ? assignedTypeId : "";
    if (regulationId === nextRegulationId && cupRuleId === nextCupRuleId && assignedTypeId === nextAssignedTypeId) return;
    const nextRegulation = REGULATIONS[nextRegulationId];
    const removedMembers = membersRemovedByRuleChange({
      team,
      regulation: nextRegulation,
      cupRuleId: nextCupRuleId,
      assignedTypeId: nextAssignedTypeId,
      detailData,
    });
    requestRuleChange({
      regulationId: nextRegulationId,
      cupRuleId: nextCupRuleId,
      assignedTypeId: nextAssignedTypeId,
      removedMembers,
      ruleName: CUP_RULES[nextCupRuleId].name,
    });
  }, [eventRuleSelection, regulationId, cupRuleId, assignedTypeId, team, detailData, requestRuleChange]);

  const resetTeam = useCallback(async () => {
    if (team.length && !(await siteConfirm({ title: t("팀 초기화"), body: t("현재 팀 구성을 모두 초기화할까요?"), confirmLabel: t("초기화"), danger: true }))) return;
    setTeam([]);
    setSelectedUid(null);
    setActiveSavedTeamId(null);
    setDirty(false);
    setSaveName("");
    try { localStorage.removeItem(DRAFT_STORAGE_KEY); } catch (_) { /* noop */ }
    unrestoredDraftExistsRef.current = false;
    setDraftStatus("idle");
    setDraftSavedAt(null);
  }, [team.length]);

  const defaultTeamName = useCallback(() => {
    const base = cupRule.kind === "monotype" && selectedType
      ? t("{0} {1} 모노타입", [regulation.shortName, typeName(selectedType)])
      : t("{0} 팀", [regulation.shortName]);
    const existingNames = new Set(savedTeams.map(saved => saved.name));
    if (!existingNames.has(base)) return base;
    let index = 2;
    while (existingNames.has(`${base} ${index}`)) index += 1;
    return `${base} ${index}`;
  }, [cupRule.kind, selectedType, regulation.shortName, savedTeams]);

  const openLibrary = useCallback((focusSave = false) => {
    if (!storageAvailable) return;
    setSaveName(currentSaved?.name || defaultTeamName());
    setSaveMessage("");
    setSaveMessage("");
    setLibraryFromDock(focusSave);
    setLibraryOpen(true);
    if (focusSave) setTimeout(() => {
      const input = document.querySelector(".tb-team-name");
      input?.focus();
      input?.select?.();
    }, 20);
  }, [storageAvailable, currentSaved, defaultTeamName]);

  const saveWorkingTeam = useCallback(({ name, forceNew = false, allowEmpty = false } = {}) => {
    if (!storageAvailable) {
      setSaveMessage(t("이 브라우저에서는 저장할 수 없습니다. 시크릿 창이라면 일반 창에서 다시 열어 주세요."));
      return null;
    }
    if (!allowEmpty && !team.length) {
      setSaveMessage(t("포켓몬을 1마리 이상 추가한 뒤 저장해 주세요."));
      return null;
    }
    const normalizedName = String(name || "").trim();
    if (!normalizedName) {
      setSaveMessage(t("팀 이름을 입력해 주세요."));
      setTimeout(() => document.querySelector(".tb-team-name")?.focus(), 0);
      return null;
    }
    const now = new Date().toISOString();
    const existing = forceNew ? null : currentSaved;
    const snapshot = {
      schemaVersion: TEAM_SCHEMA_VERSION,
      id: existing?.id || makeUid("saved"),
      name: normalizedName.slice(0, 40),
      regulationId,
      cupRuleId,
      cupRuleSettings: { assignedType: cupRule.kind === "monotype" ? assignedTypeId : "" },
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      members: serializeMembers(team, { detailData }),
    };
    // a team only this device had joins the account once it is saved there
    const next = savedTeams.some(saved => saved.id === snapshot.id)
      ? savedTeams.map(saved => saved.id === snapshot.id ? snapshot : saved)
      : [snapshot, ...savedTeams];
    next.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    if (!storeTeams(next)) {
      setStorageAvailable(false);
      setSaveMessage(t("팀을 저장하지 못했습니다. 시크릿 창이라면 일반 창에서 다시 열어 주세요."));
      return null;
    }
    setStorageAvailable(true);
    setSavedTeams(next);
    if (accountOn) setDeviceOnly(list => list.filter(saved => saved.id !== snapshot.id));
    toAccount(() => putAccountTeams(snapshot));
    setActiveSavedTeamId(snapshot.id);
    setDirty(false);
    setSaveName(snapshot.name);
    return snapshot;
  }, [storageAvailable, saveName, savedTeams, currentSaved, regulationId, cupRuleId, cupRule.kind, assignedTypeId, team, detailData, storeTeams, accountOn, toAccount]);

  const saveCurrentTeam = useCallback(() => {
    const snapshot = saveWorkingTeam({ name: saveName });
    if (snapshot) setSaveMessage(t("저장되었습니다."));
  }, [saveName, saveWorkingTeam]);

  const applyTeamChange = useCallback(change => {
    if (change.kind === "new") {
      setTeam([]);
      setSelectedUid(null);
      setActiveSavedTeamId(null);
      setDirty(false);
      setSaveName("");
      setSaveMessage("");
      setLibraryOpen(false);
      return;
    }
    const saved = change.saved;
    const reg = REGULATIONS[saved.regulationId];
    if (!reg) {
      siteAlert(t("팀을 불러올 수 없습니다."), t("저장된 레귤레이션({0})을 현재 팀 빌더에서 찾을 수 없습니다.", [saved.regulationId]));
      return;
    }
    const restored = saved.members.map(member => memberFromSaved(member, reg, { detailData }));
    const unresolvedCount = restored.filter(member => member.resolutionState === "unresolved").length;
    setRegulationId(saved.regulationId);
    setCupRuleId(CUP_RULES[saved.cupRuleId] ? saved.cupRuleId : "none");
    setAssignedTypeId(saved.cupRuleSettings?.assignedType || "");
    setTeam(restored);
    setSelectedUid(restored[0]?.uid || null);
    setActiveSavedTeamId(saved.id);
    setDirty(false);
    setSaveName(saved.name);
    setSaveMessage("");
    setLibraryOpen(false);
    if (unresolvedCount) siteAlert(t("일부 포켓몬을 확인할 수 없습니다."), t("{0}마리는 현재 {1} 데이터에서 찾지 못했습니다. 원본 데이터는 보존되며 복구 후 제출됩니다.", [unresolvedCount, reg.shortName]));
  }, [detailData]);

  const requestTeamChange = useCallback(change => {
    if (change.kind === "load" && change.saved.id === activeSavedTeamId) {
      setLibraryOpen(false);
      return;
    }
    if (dirty) {
      setPendingTeamChange(change);
      return;
    }
    applyTeamChange(change);
  }, [activeSavedTeamId, dirty, applyTeamChange]);

  const loadSavedTeam = useCallback(saved => {
    requestTeamChange({ kind: "load", saved });
  }, [requestTeamChange]);

  const startNewTeam = useCallback(() => {
    requestTeamChange({ kind: "new" });
  }, [requestTeamChange]);

  const continuePendingTeamChange = useCallback(() => {
    if (!pendingTeamChange) return;
    const name = currentSaved?.name || defaultTeamName();
    const snapshot = saveWorkingTeam({
      name,
      allowEmpty: true,
    });
    if (!snapshot) return;
    setPendingTeamChange(null);
    applyTeamChange(pendingTeamChange);
  }, [pendingTeamChange, currentSaved, defaultTeamName, saveWorkingTeam, applyTeamChange]);

  const discardPendingTeamChange = useCallback(() => {
    if (!pendingTeamChange) return;
    const next = pendingTeamChange;
    setPendingTeamChange(null);
    applyTeamChange(next);
  }, [pendingTeamChange, applyTeamChange]);

  /* a pasted team becomes the working team, unsaved, under the current regulation; Pokémon the regulation does not have stand as
     unresolved members (memberFromSaved), as a saved team's would, and lines the text could not read are said once */
  const importTeamText = useCallback(async text => {
    const { members, skipped } = textToTeam(text);
    if (!members.length) { setTextSheet(sheet => sheet ? { ...sheet, error: t("쇼다운이나 포케페이스트에서 복사한 팀을 붙여 넣어 주세요.") } : sheet); return; }
    if (team.length && dirty && !(await siteConfirm({ title: t("팀 바꾸기"), body: t("저장하지 않은 지금 팀 대신 가져온 팀을 엽니다."), confirmLabel: t("가져오기"), danger: true }))) return;
    const restored = members.map(member => memberFromSaved(member, regulation, { detailData }));
    setTeam(restored);
    setSelectedUid(restored[0]?.uid || null);
    setActiveSavedTeamId(null);
    setDirty(true);
    setSaveName(t("가져온 팀"));
    setTextSheet(null);
    setLibraryOpen(false);
    const unresolved = restored.filter(member => member.resolutionState === "unresolved").length;
    const notes = [unresolved && t("{0}마리는 {1}에서 쓸 수 없어 확인이 필요합니다.", [unresolved, regulation.shortName]), skipped.length && t("읽지 못한 줄: {0}", [skipped.slice(0, 4).join(sep())])].filter(Boolean);
    if (notes.length) siteAlert(t("{0}마리를 가져왔습니다.", [restored.length]), notes.join(" "));
  }, [team.length, dirty, regulation, detailData]);
  const teamAsText = () => teamToText(serializeMembers(team, { detailData }), { item: id => itemEnglishName(detailData, id), move: id => moveEnglishName(detailData, id) });

  const duplicateCurrentTeam = useCallback(() => {
    if (!team.length) {
      setSaveMessage(t("복제할 포켓몬을 1마리 이상 추가해 주세요."));
      return;
    }
    const base = t("{0} 복사본", [currentSaved?.name || defaultTeamName()]);
    let name = base;
    let index = 2;
    const existingNames = new Set(savedTeams.map(saved => saved.name));
    while (existingNames.has(name)) name = `${base} ${index++}`;
    const snapshot = saveWorkingTeam({ name, forceNew: true });
    if (snapshot) setSaveMessage(t("“{0}”으로 복제했습니다.", [snapshot.name]));
  }, [team.length, currentSaved, defaultTeamName, savedTeams, saveWorkingTeam]);

  const duplicateSavedTeam = useCallback(saved => {
    const now = new Date().toISOString();
    const base = t("{0} 복사본", [saved.name]);
    let name = base;
    let index = 2;
    const existingNames = new Set(savedTeams.map(item => item.name));
    while (existingNames.has(name)) name = `${base} ${index++}`;
    const copy = {
      ...JSON.parse(JSON.stringify(saved)),
      id: makeUid("saved"),
      name: name.slice(0, 40),
      createdAt: now,
      updatedAt: now,
    };
    const next = [copy, ...savedTeams];
    if (!storeTeams(next)) {
      setStorageAvailable(false);
      return;
    }
    setStorageAvailable(true);
    setSavedTeams(next);
    toAccount(() => putAccountTeams(copy));
  }, [savedTeams, storeTeams, toAccount]);

  const deleteSavedTeam = useCallback(async saved => {
    if (!(await siteConfirm({ title: t("팀 삭제"), body: t("“{0}” 팀을 삭제할까요? 이 작업은 되돌릴 수 없습니다.", [saved.name]), confirmLabel: t("삭제"), danger: true }))) return;
    const next = savedTeams.filter(item => item.id !== saved.id);
    if (!storeTeams(next)) {
      setStorageAvailable(false);
      return;
    }
    setStorageAvailable(true);
    setSavedTeams(next);
    toAccount(() => deleteAccountTeam(saved.id));
    if (activeSavedTeamId === saved.id) {
      setActiveSavedTeamId(null);
      setDirty(team.length > 0);
    }
  }, [savedTeams, activeSavedTeamId, team.length, storeTeams, toAccount]);

  useEffect(() => {
    const onKeyDown = event => {
      if (event.key === "Escape" && libraryOpen) setLibraryOpen(false);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        openLibrary(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openLibrary, libraryOpen]);

  const usedItemsByOthers = useMemo(() => new Set(team.filter(member => member.uid !== selectedUid).map(member => member.item).filter(Boolean)), [team, selectedUid]);
  const learnset = useMemo(() => selectedMember ? learnsetFor(detailData, selectedMember.pokemon) : [], [detailData, selectedMember]);

  // 도구와 기술은 검색 시트에서 고른다. 다른 포켓몬이 든 도구는 이유와 함께 흐리게 남겨 둔다(같은 도구 중복 금지).
  const [picker, setPicker] = useState(null);
  useEffect(() => { setPicker(null); }, [selectedUid]);
  const itemPickItems = useMemo(() => [
    { value: "", label: t("도구 없음"), search: `${t("도구 없음")}none`.replace(/\s+/g, "").toLowerCase() },
    ...legalItems.map(item => {
      const korean = itemName(detailData, item.id);
      const taken = usedItemsByOthers.has(item.id) && item.id !== selectedMember?.item;
      return { value: item.id, label: korean, sub: taken ? t("다른 포켓몬이 사용 중") : (item.name !== korean ? item.name : ""), search: `${korean}${item.name}`, disabled: taken };
    }).sort((a, b) => a.label.localeCompare(b.label, "ko")),
  ], [legalItems, usedItemsByOthers, selectedMember?.item, detailData, language]);

  const moveMatchesFilters = moveId => {
    const move = detailData?.moves?.[moveId];
    return (!moveTypeFilter || championsData.toID(move?.type) === moveTypeFilter) && (!moveCategoryFilter || move?.category === moveCategoryFilter);
  };
  useEffect(() => { setMoveTypeFilter(""); setMoveCategoryFilter(""); }, [selectedUid]);

  const movePickItems = slot => {
    if (!selectedMember || typeof slot !== "number") return [];
    const current = selectedMember.moves[slot] || "";
    const usedElsewhere = new Set(selectedMember.moves.filter((move, index) => move && index !== slot));
    return learnset.filter(id => id === current || (!usedElsewhere.has(id) && moveMatchesFilters(id))).map(id => {
      const move = detailData?.moves?.[id];
      const korean = moveName(detailData, id);
      return {
        value: id, label: korean,
        sub: `${TYPE_KO[move?.type] || move?.type || ""} ${CATEGORY_KO[move?.category] || ""}${move?.category !== "Status" && move?.basePower ? `${sep()}${t("위력 {0}", [move.basePower])}` : ""}`,
        trailing: move?.category === "Status" ? null : move?.basePower || null,
        search: `${korean}${moveEnglishName(detailData, id)}`,
      };
    }).sort((a, b) => a.label.localeCompare(b.label, "ko"));
  };
  const setMoveAt = (slot, moveId) => {
    const moves = [...selectedMember.moves];
    moves[slot] = moveId;
    updateMember(selectedMember.uid, { moves });
  };

  const currentCupRuleSummary = useMemo(() => {
    const rule = cupRuleWords(cupRule);
    if (cupRule.kind === "none") return t("추가 룰 없음");
    if (cupRule.kind === "monotype") return selectedType ? `${rule.name} (${typeName(selectedType)})` : t("{0} (타입 미선택)", [rule.name]);
    return rule.name;
  }, [cupRule, selectedType, language]);

  /* 게시판의 "팀 빌더에서 열기": 넘어온 팀을 내 팀에 새로 저장하고 연다. 바뀐 내용이 있으면 기존 확인창이 먼저 묻는다. */
  useEffect(() => {
    if (!hydrated) return;
    let incoming = null;
    try { incoming = JSON.parse(sessionStorage.getItem(INCOMING_TEAM_KEY) || "null"); sessionStorage.removeItem(INCOMING_TEAM_KEY); } catch (_) { /* 없음 */ }
    if (!incoming || !REGULATIONS[incoming.regulationId]) return;
    const now = new Date().toISOString();
    const saved = normalizeSavedTeam({ ...incoming, schemaVersion: TEAM_SCHEMA_VERSION, id: makeUid("saved"), createdAt: now, updatedAt: now });
    if (!saved) return;
    if (storageAvailable) {
      const next = [saved, ...savedTeams];
      if (storeTeams(next)) { setSavedTeams(next); toAccount(() => putAccountTeams(saved)); flash?.(t("‘{0}’ 팀을 내 팀에 저장했습니다.", [saved.name])); }
    }
    requestTeamChange({ kind: "load", saved });
  }, [hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  const teamTitle = currentSaved?.name || t("{0} 팀", [regulation.shortName]);
  const saveTeamImage = useCallback(async () => {
    if (imageBusy || !team.length) return;
    setImageBusy(true);
    try {
      const sheet = buildTeamSheet(team, { detailData, displayPokemon });
      const result = await saveTeamSheetImage(sheet, { title: teamTitle, meta: [regulationName(regulation), currentCupRuleSummary, t("{0}마리", [team.length])].join(sep()) });
      if (result === "downloaded") flash?.(t("이미지를 저장했습니다."));
    } catch (error) {
      siteAlert(t("이미지를 만들지 못했습니다."), error?.message || t("잠시 뒤 다시 시도해 주세요."));
    } finally {
      setImageBusy(false);
    }
  }, [imageBusy, team, detailData, displayPokemon, teamTitle, regulation.name, currentCupRuleSummary, flash]);
  const openShare = useCallback(() => {
    if (!team.length) return;
    setShareTeam({
      name: currentSaved?.name || "", working: !currentSaved, regulationId, cupRuleId,
      cupRuleSettings: { assignedType: cupRule.kind === "monotype" ? assignedTypeId : "" },
      members: serializeMembers(team, { detailData }),
    });
  }, [team, currentSaved, regulationId, cupRuleId, cupRule.kind, assignedTypeId, detailData]);

  useEffect(() => {
    if (!detailData) return;
    const hasTranslation = (bucket, id, englishName) => {
      const dict = KO?.[bucket] || {};
      return Boolean(dict[championsData.toID(englishName)] || dict[championsData.toID(id)]);
    };

    const itemIds = new Set();
    for (const regId of Object.keys(REGULATIONS)) {
      for (const item of championsData.legalItems(detailData, regId)) itemIds.add(item.id);
    }

    const moveIds = new Set();
    for (const reg of Object.values(REGULATIONS)) {
      for (const pokemon of reg.pokemon) {
        for (const moveId of learnsetFor(detailData, pokemon)) moveIds.add(moveId);
      }
    }

    const abilityNames = new Set();
    for (const reg of Object.values(REGULATIONS)) {
      for (const pokemon of reg.pokemon) {
        const details = dexRecord(detailData, pokemon);
        for (const ability of details?.abilities || []) if (ability) abilityNames.add(ability);
      }
    }

    const missingItems = [...itemIds]
      .filter(id => !hasTranslation("items", id, detailData.items?.[id]?.name || id))
      .sort()
      .map(id => ({ id, english: detailData.items?.[id]?.name || id }));
    const missingMoves = [...moveIds]
      .filter(id => !hasTranslation("moves", id, detailData.moves?.[id]?.name || id))
      .sort()
      .map(id => ({ id, english: detailData.moves?.[id]?.name || id }));
    const missingAbilities = [...abilityNames]
      .filter(name => !hasTranslation("abilities", name, name))
      .sort();
    const missingPokemon = koreanNames.size
      ? [...new Set(Object.values(REGULATIONS).flatMap(reg => reg.pokemon.map(pokemon => pokemon.name)))]
        .filter(name => localizedPokemonName({ name }, koreanNames) === name)
      : [];

    const result = {
      checkedAt: new Date().toISOString(),
      regulations: Object.keys(REGULATIONS),
      itemsChecked: itemIds.size,
      movesChecked: moveIds.size,
      abilitiesChecked: abilityNames.size,
      missingItems,
      missingMoves,
      missingAbilities,
      missingPokemon,
    };
    window.YPL_LOCALIZATION_AUDIT = result;
    if (missingItems.length || missingMoves.length || missingAbilities.length || missingPokemon.length) console.warn("[YPL] 한국어 번역 누락 감지", result); // i18n-keep: a developer's console line
    else console.info(`[YPL] 한국어 번역 검사 통과: 도구 ${itemIds.size}, 기술 ${moveIds.size}, 특성 ${abilityNames.size}`); // i18n-keep: a developer's console line
  }, [detailData, koreanNames]);

  /* 제출 기록: 신청을 확인했거나 새로 제출하면 회차를 다시 읽는다(읽기만 한다) */
  const [submissionRevisions, setSubmissionRevisions] = useState([]);
  const registrationIdForRevisions = registration?.registration?.id || null;
  const latestRevisionId = registration?.latestSubmission?.id || null;
  useEffect(() => {
    let cancelled = false;
    setSubmissionRevisions([]);
    if (!registrationIdForRevisions || !latestRevisionId) return undefined;
    listRegistrationSubmissions(registrationIdForRevisions)
      .then(rows => { if (!cancelled) setSubmissionRevisions(rows); })
      .catch(() => { /* 기록을 못 읽어도 제출은 그대로 된다 */ });
    return () => { cancelled = true; };
  }, [registrationIdForRevisions, latestRevisionId]);

  const dataStatusText = detailStatus === "ready" ? t("배틀 데이터 연결됨") : detailStatus === "error" ? t("데이터 연결 안 됨") : t("배틀 데이터 불러오는 중");
  const localizationText = localizationStatus === "ready" ? t("한국어 이름 사용") : localizationStatus === "error" ? t("영문 이름 사용") : t("한국어 이름 준비 중");
  const draftText = draftStatus === "saved" ? t("임시저장됨") : draftStatus === "error" ? t("임시저장 안 됨") : "";
  const hasWorkingState = team.length > 0 || Boolean(activeSavedTeamId) || cupRuleId !== "none" || Boolean(assignedTypeId);

  return (
    <section className="sec tb-page" data-step={step}>
      <header className="tb-head"><h1 className="page-title">{t("팀 빌더||page title")}</h1><Button variant="link" disabled={!storageAvailable} onClick={() => openLibrary(false)}>{t("내 팀")}{savedTeams.length > 0 ? ` ${savedTeams.length}` : ""}</Button></header>

      <div className="tb-steps" ref={stepsRef}>
        <TabsLine value={step} onChange={changeStep} label={t("팀 빌더 단계")} options={[["rules", t("규정")], ["pool", t("포켓몬 선택||step")], ["team", t("팀 구성")]]} />
      </div>

      {!team.length && !eventId && hydrated && <StartParties regulationId={regulationId} onPick={post => requestTeamChange({ kind: "load", saved: normalizeSavedTeam({ ...post.team, name: String(post.title || "").slice(0, 40), schemaVersion: TEAM_SCHEMA_VERSION, id: makeUid("saved"), createdAt: post.createdAt, updatedAt: post.createdAt }) })} />}

      {/* desktop: the rules are two cells in one row; the option rows with their periods stay on a phone's 규정 step */}
      <div className="cells tb-rules-line">
        <Cell label={`${t("레귤레이션")}${eventId ? t(" (대회 기준)") : ""}`}>
          <Dropdown className="tb-dd" value={regulationId} onChange={switchRegulation} disabled={Boolean(eventId)} locked={Boolean(eventId)} ariaLabel={t("레귤레이션")}
            options={Object.values(REGULATIONS).map(reg => ({ value: reg.id, label: `${regulationName(reg)}${sep()}${reg.status === "current" ? t("현행") : t("이전")}` }))} />
        </Cell>
        <Cell label={`${t("파이컵 추가 룰")}${eventId ? t(" (대회 기준)") : ""}`}>
          <Dropdown className="tb-dd" value={cupRuleId} onChange={switchCupRule} disabled={Boolean(eventId)} locked={Boolean(eventId)} ariaLabel={t("파이컵 추가 룰")}
            options={Object.values(CUP_RULES).map(rule => ({ value: rule.id, label: cupRuleWords(rule).name }))} />
        </Cell>
      </div>
      <div className="tb-rules" data-tb-step="rules">
        <div className="tb-rule-group">
          <p className="t12 dim">{t("레귤레이션")}{eventId ? t(" (대회 기준)") : ""}</p>
          <OptionRows name="tb-regulation" value={regulationId} onChange={switchRegulation} disabled={Boolean(eventId)}
            options={Object.values(REGULATIONS).map(reg => ({ value: reg.id, title: regulationName(reg), line: `${reg.status === "current" ? t("현행") : t("이전")}${sep()}${periodText(reg.period)}` }))} />
        </div>
        <div className="tb-rule-group">
          <p className="t12 dim">{t("파이컵 추가 룰")}{eventId ? t(" (대회 기준)") : ""}</p>
          <OptionRows name="tb-cup-rule" value={cupRuleId} onChange={switchCupRule} disabled={Boolean(eventId)}
            options={Object.values(CUP_RULES).map(rule => ({ value: rule.id, title: cupRuleWords(rule).name, line: cupRuleWords(rule).description }))} />
        </div>
        {cupRule.kind === "monotype" && <div className="tb-rule-group">
          <p className="t12 dim">{t("{0}의 타입", [cupRuleWords(cupRule).name])}{eventId ? t(" (대회 기준)") : ""}</p>
          <TypeGrid label={t("지정 타입")} value={assignedTypeId} onChange={switchCupRuleType} types={typeRows()} disabled={Boolean(eventId)} />
        </div>}
      </div>

      <div className="tb-validation-wrap" data-tb-step="team">
        <OfficialSubmissionPanel
          eventId={eventId}
          eventContext={eventContext}
          eventContextStatus={eventContextStatus}
          eventContextError={eventContextError}
          regulationName={regulationName(regulation)}
          cupRuleSummary={currentCupRuleSummary}
          registrationName={registrationName}
          teamValid={validation.status === "valid"}
          onRegistrationNameChange={value => { setRegistrationName(value); setRegistration(null); setRegistrationLookupError(""); setSubmissionError(""); setSubmissionPin(""); setJustSubmitted(false); }}
          onLookup={lookupSubmissionRegistration}
          lookupBusy={registrationLookupBusy}
          lookupError={registrationLookupError}
          registration={registration}
          eligibility={submissionEligibility}
          submissionBusy={submissionBusy}
          submissionError={submissionError}
          submissionPin={submissionPin}
          onSubmissionPinChange={setSubmissionPin}
          pinNeeded={!admin}
          onSubmit={submitCurrentTeam}
          justSubmitted={justSubmitted}
          party={team.map(member => ({ name: member.pokemon?.name || "", img: spriteUrl(member.pokemon?.name || member.pokemonName) }))}
          onAgain={() => { setJustSubmitted(false); setSubmissionPin(""); }}
          revisions={submissionRevisions}
        />
      </div>

      <div className="tb-layout">
        <div className="tb-panel tb-pool-panel" data-tb-step="pool">
          {/* the six stay on top while picking; a filled one opens its settings */}
          <div className="tb-pool-six" aria-label={t("팀 {0} / {1}", [team.length, regulation.maxTeamSize || 6])}>
            {Array.from({ length: regulation.maxTeamSize || 6 }, (_, index) => {
              const member = team[index];
              return member
                ? <button type="button" key={member.uid} className="pn stand" onClick={() => { setSelectedUid(member.uid); changeStep("team"); }} aria-label={t("{0} 세팅", [displayPokemon(member.pokemon)])}><i className="floor" aria-hidden="true" /><Mon src={spriteUrl(member.pokemon.name)} /></button>
                : <span key={`slot-${index}`} className="pn tb-pool-slot" aria-hidden="true"><span className="num t12">{index + 1}</span></span>;
            })}
          </div>
          <div className="tb-panel-head">
            <div><h2 className="t20">{t("포켓몬 선택||step")}</h2></div>
          </div>
          {/* the line keeps its place once both are ready, so the search under it does not rise (2026-11-23 audit, R-13) */}
          <div className="tb-data-line">{(detailStatus!=="ready"||localizationStatus!=="ready")&&<>{detailStatus==="error"&&<Bang/>}{[detailStatus!=="ready"&&dataStatusText,localizationStatus!=="ready"&&localizationText].filter(Boolean).join(sep())}</>}</div>
          <div className="tb-search-row">
            <span className="search-input-icon" aria-hidden="true"><Icon n="search" size={20}/></span>
            <input
              className="tb-input"
              value={query}
              onChange={event => { setQuery(event.target.value); setSuggestIndex(0); setSearchFocused(true); }}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              onKeyDown={onSearchKeyDown}
              placeholder={t("이름, 기술, 특성, 타입 검색")}
              role="combobox"
              aria-label={t("포켓몬 검색")}
              aria-expanded={showSuggestions}
              aria-controls="tb-search-suggest"
              aria-activedescendant={showSuggestions ? `tb-suggest-opt-${suggestIndex}` : undefined}
              aria-autocomplete="list"
              autoComplete="off"
            />
            {/* the search's count, as every search says it (ListSearch); the whole pool's count is the 전체 cell's */}
            {(query || searchChips.length > 0) && <span className="t12 dim tb-search-count">{t("{0}건", [filteredPool.length])}</span>}
            {(query || searchChips.length > 0) && <button className="tb-clear" onClick={() => { setQuery(""); setSearchChips([]); }} aria-label={t("검색 조건 모두 지우기")}><Icon n="x" size={16} /></button>}
            {showSuggestions && (
              <div className="dd-menu plate tb-suggest" id="tb-search-suggest" role="listbox" aria-label={t("검색 조건 후보")}>
                {searchSuggestions.map((entry, index) => (
                  <React.Fragment key={`${entry.kind}:${entry.id}`}>
                    {(index === 0 || searchSuggestions[index - 1].kind !== entry.kind) && <div className="tb-suggest-head">{SEARCH_KIND_LABEL[entry.kind]}</div>}
                    <button type="button" id={`tb-suggest-opt-${index}`} className={"dd-opt" + (index === suggestIndex ? " sel" : "")} role="option" aria-selected={index === suggestIndex}
                      onMouseDown={event => event.preventDefault()} onClick={() => addSearchChip(entry)}>
                      {entry.label}{entry.english && entry.english !== entry.label && <small>{entry.english}</small>}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
          {searchChips.length > 0 && (
            <div className="tb-chips">
              {searchChips.map((chip, index) => (
                <button type="button" key={`${chip.kind}:${chip.id}`} className="tb-chip" aria-label={t("{0} {1} 조건 지우기", [SEARCH_KIND_LABEL[chip.kind], chip.label])}
                  onClick={() => setSearchChips(current => current.filter((_, chipIndex) => chipIndex !== index))}>
                  <small>{SEARCH_KIND_LABEL[chip.kind]}</small>{chip.label}<Icon n="x" size={16} />
                </button>
              ))}
            </div>
          )}
          {/* the types as a board of cells. One type at a time; it is the search's own type condition, so the search chips show it too */}
          <TypeGrid label={t("타입으로 거르기")} value={searchChips.find(chip => chip.kind === "type")?.id || ""} types={typeRows()} all={t("전체 {0}", [eligiblePool.length])}
            onChange={id => setSearchChips(current => [...current.filter(chip => chip.kind !== "type"), ...(id ? [{ kind: "type", id, label: typeName(TYPE_OPTIONS.find(type => type.id === id)) || id }] : [])])} />
          {lang() !== "en" && <p className="t12 reg dim tb-legend" aria-hidden="true">{STAT_KEYS.map(key => `${STAT_LETTERS[key]} ${STAT_LABELS[key]}`).join(sep())}</p>}
          <div className="ctl-row tb-sort-row">
            <Dropdown className="tb-dd" value={sortId} onChange={setSortId} ariaLabel={t("정렬 기준")} options={BUILDER_SORTS.map(sort => ({ value: sort.id, label: sort.label }))} />
            {/* the order's direction as a square key beside the select on the seam, its arrow the direction (2026-11-23, the owner: a word
                floating beside the select, "기호나 아이콘으로") */}
            <button type="button" className="pn tb-sort-dir" onClick={() => setSortReversed(current => !current)} aria-pressed={sortReversed}
              aria-label={sortId === "name" ? (sortReversed ? t("ㅎ부터, 순서 바꾸기") : t("ㄱ부터, 순서 바꾸기")) : (sortReversed ? t("낮은 순, 순서 바꾸기") : t("높은 순, 순서 바꾸기"))}>
              <Icon n={sortReversed ? "up" : "down"} size={20} />
            </button>
          </div>
          {cupRule.kind === "monotype" && !assignedTypeId ? (
            <div className="tb-pool-empty">{t("모노타입 챌린지의 타입을 선택해 주세요.")}</div>
          ) : cupRule.kind === "monotype" && !detailData && detailStatus === "loading" ? (
            <Loader small />
          ) : cupRule.kind === "monotype" && !detailData ? (
            <div className="tb-pool-empty">{t("타입 데이터를 불러오지 못해 모노타입 포켓몬을 판정할 수 없습니다.")}</div>
          ) : (
            !poolShown ? <Loader small /> : <PoolList pool={filteredPool} detailData={detailData} displayPokemon={displayPokemon} sortId={sortId} occupancy={occupancy} selectedUid={selectedUid} onAdd={onAddPokemon} />
          )}
        </div>

        <div className="tb-main-column" data-tb-step="team">
          <div className="tb-team">
            <div className="tb-team-head">
              <h2 className="t20">{t("팀 구성")}</h2>
              <span className="t12 reg dim tb-team-state">{/* one state a word: a new team says only that it is new; a saved one says when it has changed since */}{[currentSaved?.name || t("새 팀"), currentSaved && dirty && t("변경사항 있음"), hasWorkingState && draftText].filter(Boolean).join(sep())}</span>
              <b className="t15 tb-team-count">{team.length} / {regulation.maxTeamSize || 6}</b>
            </div>
            <div className="tb-team-slots">
              {Array.from({ length: regulation.maxTeamSize || 6 }, (_, index) => {
                const member = team[index];
                return <TeamSlot key={member?.uid || `slot-${index}`} index={index} member={member} active={member?.uid === selectedUid} displayName={member ? displayPokemon(member.pokemon) : ""} itemLabel={member?.item ? itemName(detailData, member.item) : ""} onSelect={() => setSelectedUid(member?.uid || null)} onRemove={() => member && removeMember(member.uid)} />;
              })}
            </div>
            <div className="tb-team-actions">
              {draftSavedAt && draftStatus === "saved" && <span className="t12 reg dim">{t("마지막 임시저장 {0}", [new Date(draftSavedAt).toLocaleTimeString(language === "ko" ? "ko-KR" : language, { hour: "2-digit", minute: "2-digit" })])}</span>}
              <span className="tb-team-links">
                {team.length > 0 && <Button variant="link" disabled={imageBusy || detailStatus === "loading"} onClick={saveTeamImage} loading={imageBusy}>{t("이미지 저장")}</Button>}
                {/* a saved team as it stands goes straight into a friendly battle (BattlePage reads ?team=) */}
                {currentSaved && !dirty && <Button variant="link" href={`?view=battle&team=${encodeURIComponent(currentSaved.id)}`}>{t("이 팀으로 배틀")}</Button>}
                {/* with no member there is nothing to reset: the word stood alone under six empty slots (2026-11-10) */}
                {team.length > 0 && <Button variant="link" onClick={resetTeam}>{t("초기화")}</Button>}
              </span>
            </div>
          </div>

          <div className="tb-editor">
            {!selectedMember ? (
              <OffEditor />
            ) : (
              <>
                <div className="tb-editor-head">
                  <h2 className="t20">{displayPokemon(selectedMember.pokemon)}</h2>
                  {((lang() === "ko" && displayPokemon(selectedMember.pokemon) !== selectedMember.pokemon.name) || selectedDetails?.num != null) && <span className="t12 reg dim">{[lang() === "ko" && displayPokemon(selectedMember.pokemon) !== selectedMember.pokemon.name && selectedMember.pokemon.name, selectedDetails?.num != null && t("전국도감 #{0}", [String(selectedDetails.num).padStart(4, "0")])].filter(Boolean).join(sep())}</span>}
                  <TypeBadges types={selectedDetails?.types || []} />
                </div>

                <div className="cells tb-spec">
                  <Cell label={t("특성")}>
                    <Dropdown className="tb-dd" value={selectedMember.ability || ""} disabled={!selectedAbilities.length}
                      onChange={value => updateMember(selectedMember.uid, { ability: value })} ariaLabel={t("특성")}
                      placeholder={detailStatus === "error" ? t("데이터 연결 안 됨") : t("데이터 불러오는 중")}
                      options={selectedAbilities.map(ability => ({ value: ability, label: bilingualName(abilityName(ability), ability) }))} />
                  </Cell>
                  <Cell label={t("도구")}>
                    {selectedRequiredItem ? (
                      <div className="tb-locked-item" role="textbox" aria-readonly="true" aria-label={t("메가폼 전용 도구, 자동 지정, 변경 불가")}>
                        <span>{itemDisplay(detailData, selectedRequiredItem)}</span><Icon n="lock" size={16} />
                      </div>
                    ) : (
                      <PickField label={t("도구")} value={selectedMember.item ? itemDisplay(detailData, selectedMember.item) : ""}
                        placeholder={!detailData ? (detailStatus === "error" ? t("데이터 연결 안 됨") : t("데이터 불러오는 중")) : t("도구 없음")}
                        disabled={!detailData} onOpen={() => setPicker("item")} onClear={() => updateMember(selectedMember.uid, { item: "" })} />
                    )}
                  </Cell>
                  <Cell label={t("성격")} wide>
                    <Dropdown className="tb-dd" value={selectedMember.alignment || "serious"} onChange={value => updateMember(selectedMember.uid, { alignment: value })} ariaLabel={t("성격")}
                      options={ALIGNMENTS.map(alignment => ({ value: alignment.id, label: alignmentDisplay(alignment) }))} />
                  </Cell>
                </div>
                {selectedRequiredItem && <p className="t12 reg dim tb-field-meta">{t("메가폼의 도구는 자동으로 정해집니다.")}</p>}

                <div className="tb-editor-section">
                  <div className="tb-subhead tb-stat-head"><span className="t12 dim">{t("능력 포인트")}</span><b className={"t12" + (STAT_KEYS.reduce((sum, key) => sum + Number(selectedMember.statPoints?.[key] || 0), 0) > 66 ? " over" : "")}>{STAT_KEYS.reduce((sum, key) => sum + Number(selectedMember.statPoints?.[key] || 0), 0)} / 66</b><span className="t12 dim tb-final-head">{t("최종")}</span></div>
                  <div className="tb-stats">
                    {STAT_KEYS.map(key => {
                      const nature = alignmentFor(selectedMember);
                      const point = Number(selectedMember.statPoints?.[key] || 0);
                      const base = selectedDetails?.baseStats?.[key];
                      const final = calculatedStat(base, point, key, nature);
                      return (
                        <div className="tb-stat-row" key={key}>
                          <span className="t12 tb-stat-key"><span aria-hidden="true">{STAT_LETTERS[key]}{nature.plus === key ? "↑" : nature.minus === key ? "↓" : ""}</span><span className="sr-only">{STAT_LABELS[key]}{base != null ? `, ${t("종족값 {0}", [base])}` : ""}{nature.plus === key ? `, ${t("성격 보정 상승")}` : nature.minus === key ? `, ${t("성격 보정 하락")}` : ""}</span></span>
                          <Bar thick value={point / 32}><input type="range" min="0" max="32" step="1" value={point} aria-label={t("{0} 포인트", [STAT_LABELS[key]])} onChange={event => updateStat(selectedMember, key, event.target.value)} /></Bar>
                          <input className="tb-stat-number" type="number" min="0" max="32" step="1" inputMode="numeric" value={point} onChange={event => updateStat(selectedMember, key, event.target.value)} aria-label={t("{0} 포인트 숫자", [STAT_LABELS[key]])} />
                          <span className="t12 reg dim tb-final-stat"><b>{final}</b></span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="tb-editor-section">
                  <div className="tb-subhead"><span className="t12 dim">{t("기술")}</span><b className="t12">{selectedMember.moves.filter(Boolean).length} / 4</b></div>
                  <div className="cells">
                    <Cell label={t("타입")}>
                      <Dropdown className="tb-dd" value={moveTypeFilter} onChange={setMoveTypeFilter} ariaLabel={t("기술 타입 필터")} disabled={!detailData}
                        options={[{ value: "", label: t("모든 타입") }, ...TYPE_OPTIONS.map(type => ({ value: type.id, label: typeName(type) }))]} />
                    </Cell>
                    <Cell label={t("분류")}>
                      <Dropdown className="tb-dd" value={moveCategoryFilter} onChange={setMoveCategoryFilter} ariaLabel={t("기술 분류 필터")} disabled={!detailData}
                        options={MOVE_CATEGORY_OPTIONS()} />
                    </Cell>
                    {Array.from({ length: 4 }, (_, index) => {
                      const selectedMove = selectedMember.moves[index] || "";
                      const move = detailData?.moves?.[selectedMove];
                      return (
                        <Cell label={t("기술 {0}", [index + 1])} className="tb-move-cell" key={`${selectedMember.uid}-move-${index}`}>
                          <PickField label={t("기술 {0}", [index + 1])} value={selectedMove ? moveName(detailData, selectedMove) : ""}
                            placeholder={detailStatus === "error" ? t("데이터 연결 안 됨") : !detailData ? t("데이터 불러오는 중") : t("기술 선택")}
                            typeId={championsData.toID(move?.type)} typeLabel={move ? TYPE_KO[move.type] || move.type : ""}
                            disabled={!detailData} onOpen={() => setPicker(index)} onClear={() => setMoveAt(index, "")} />
                          <span className="t12 reg dim tb-move-meta">{selectedMove ? moveMetadata(detailData, selectedMove).replace(/(?<!,) /g, "\u00a0") : (learnset.length || !detailData ? "" : t("기술 목록을 불러오지 못했습니다."))}</span>
                        </Cell>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
          {/* the save stands under the editor it saves; on a phone it docks above the tab bar */}
          <Dock>
            <div className="stack tb-dock">
              <Button variant="main" icon="check" disabled={!storageAvailable || (team.length === 0 && !currentSaved)} onClick={() => openLibrary(true)}>{currentSaved ? (dirty ? t("변경사항 저장") : t("저장됨")) : t("현재 팀 저장")}</Button>
              <Button variant="second" disabled={team.length === 0 || detailStatus === "loading"} onClick={openShare}>{t("게시판에 올리기")}</Button>
            </div>
          </Dock>
        </div>
      </div>


      {/* 목록 아래에 선다: 위에 있으면 첫 선택이 고르던 목록을 밀어낸다 */}
      {(team.length > 0 || cupRule.kind !== "none") && <div className="tb-validation-wrap" data-tb-step="team">
        <ValidationPanel
          result={validation}
          regulationName={regulationName(regulation)}
          cupRuleSummary={currentCupRuleSummary}
          teamLength={team.length}
          configuredSpecialRule={cupRule.kind !== "none"}
        />
      </div>}

      {team.length > 0 && detailData && <TypeMatchups team={matchupTeam} detailData={detailData} displayPokemon={displayPokemon} />}

      {selectedMember && picker === "item" && <PickerSheet title={t("도구")} placeholder={t("도구 이름 검색 (한글, 영문)")} items={itemPickItems}
        selected={selectedMember.item || ""} onPick={id => updateMember(selectedMember.uid, { item: id })} onClose={() => setPicker(null)} />}
      {selectedMember && typeof picker === "number" && <PickerSheet title={t("기술 {0}", [picker + 1])} placeholder={t("기술 이름 검색 (한글, 영문)")} items={movePickItems(picker)}
        selected={selectedMember.moves[picker] || ""} onPick={id => setMoveAt(picker, id)} onClose={() => setPicker(null)}
        emptyText={learnset.length ? t("조건에 맞는 기술이 없습니다. 위의 타입과 분류 필터를 확인해 주세요.") : t("현재 포켓몬의 기술 목록을 불러오지 못했습니다.")} />}
      {shareTeam && <ShowcaseCompose team={shareTeam} initialIndex={Math.max(0, team.findIndex(member => member.uid === selectedUid))} onClose={() => setShareTeam(null)}
        onPosted={post => { setShareTeam(null); flash?.(t("게시판에 올렸습니다.")); go?.("board", { tab: post.kind, format: post.format, post: post.id }); }} />}
      {pendingRuleChange && <Modal title={t("규칙 변경 확인")} onClose={() => setPendingRuleChange(null)}>
        <p className="tb-rule-confirm-copy">{t("규칙을 변경하면 현재 팀에서 사용할 수 없는 다음 포켓몬이 제거됩니다.")}</p>
        <ul className="tb-rule-confirm-list">
          {pendingRuleChange.removedMembers.map(member => <li key={member.uid}>{displayPokemon(member.pokemon)}</li>)}
        </ul>
        <p className="tb-rule-confirm-copy">{t("계속 변경할까요?")}</p>
        <div className="modal-actions">
          <Button variant="second" type="button" onClick={() => setPendingRuleChange(null)}>{t("취소")}</Button>
          <Button type="button" variant="main" icon="check" onClick={() => applyRuleChange(pendingRuleChange)}>{t("규칙 변경")}</Button>
        </div>
      </Modal>}

      {pendingTeamChange && <Modal title={t("팀 전환 전 저장")} onClose={() => setPendingTeamChange(null)}>
        <p className="tb-rule-confirm-copy">{t("저장되지 않은 변경사항이 있습니다. 현재 변경을 저장한 뒤 계속하면 팀 전환 중에도 변경사항이 유지됩니다.")}</p>
        <p className="tb-rule-confirm-copy">{currentSaved ? t("“{0}” 팀에 현재 변경사항을 저장합니다.", [currentSaved.name]) : t("현재 팀을 “{0}” 이름의 새 저장 팀으로 보관합니다.", [defaultTeamName()])}</p>
        <div className="modal-actions">
          <Button variant="second" type="button" onClick={() => setPendingTeamChange(null)}>{t("취소")}</Button>
          <Button variant="second" type="button" onClick={discardPendingTeamChange}>{t("저장 안 하고 이동")}</Button>
          <Button type="button" variant="main" icon="check" onClick={continuePendingTeamChange}>{t("저장 후 계속")}</Button>
        </div>
      </Modal>}

      {textSheet && <Modal title={textSheet.mode === "in" ? t("텍스트로 가져오기") : t("텍스트로 내보내기")} onClose={() => setTextSheet(null)}>
        <Field label={textSheet.mode === "in" ? t("쇼다운이나 포케페이스트의 팀") : t("쇼다운 형식")} error={textSheet.error}>
          <textarea rows={12} value={textSheet.text} readOnly={textSheet.mode === "out"} spellCheck={false}
            onChange={event => setTextSheet(sheet => ({ ...sheet, text: event.target.value, error: "" }))} placeholder={"Garchomp @ Choice Scarf\nAbility: Rough Skin\nEVs: 32 Atk / 32 Spe\nJolly Nature\n- Earthquake"} />
        </Field>
        <div className="modal-actions">
          <Button variant="second" type="button" onClick={() => setTextSheet(null)}>{t("닫기")}</Button>
          {textSheet.mode === "in"
            ? <Button variant="main" icon="check" disabled={!textSheet.text.trim()} onClick={() => importTeamText(textSheet.text)}>{t("가져오기")}</Button>
            : <Button variant="main" icon="check" onClick={async () => { try { await navigator.clipboard.writeText(textSheet.text); setTextSheet(null); setSaveMessage(t("팀을 텍스트로 복사했습니다.")); } catch { siteAlert(t("복사하지 못했습니다."), t("글을 길게 눌러 직접 복사해 주세요.")); } }}>{t("복사")}</Button>}
        </div>
      </Modal>}

      {libraryOpen && <Modal title={t("내 팀")} onClose={() => setLibraryOpen(false)}>
        <div className="tb-library-save">
          <Field label={t("현재 팀")}><input className="tb-team-name" maxLength={40} value={saveName} onChange={event => setSaveName(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); saveCurrentTeam(); } }} placeholder={t("팀 이름")} /></Field>
          <Button variant={libraryFromDock || dirty ? "main" : "second"} disabled={!storageAvailable || team.length === 0} onClick={saveCurrentTeam}>{currentSaved ? t("변경사항 저장") : t("새 팀 저장")}</Button>
        </div>
        <p className="t12 reg dim tb-library-save-meta">{regulationName(regulation)}, {currentCupRuleSummary}, {t("{0}/6마리", [team.length])}</p>
        {saveMessage && <p className="t15 tb-save-message">{saveMessage}</p>}
        {accountOn && deviceOnly.length > 0 && <div className="stack tb-account-offer">
          <p className="pn t12 reg dim">{t("이 기기에만 있는 팀 {0}", [deviceOnly.length])}</p>
          <Button variant="second" icon="up" disabled={uploading} onClick={uploadDeviceTeams}>{t("계정에 올리기")}</Button>
        </div>}
        <h4 className="t20 tb-saved-h">{t("저장한 팀")}</h4>
        {savedTeams.length > 0 && <div className="stack opens tb-saved-list">
          {savedTeams.map(saved => {
            const savedReg = REGULATIONS[saved.regulationId];
            const type = TYPE_OPTIONS.find(option => option.id === saved.cupRuleSettings?.assignedType);
            const open = saved.id === activeSavedTeamId;
            const day = dotDate(saved.updatedAt)?.day;
            return (
              <div className={"tb-saved " + (open ? "inv" : "pn")} key={saved.id}>
                <button type="button" className="tb-saved-open" onClick={() => loadSavedTeam(saved)} aria-label={t("{0} 불러오기", [saved.name])}>
                  <span className="tb-saved-head"><b className="t15">{saved.name}</b>{open ? <span className="t12 tb-saved-mark">{t("열린 팀")}</span> : day && <span className="t12 reg dim">{t("저장 {0}", [day])}</span>}</span>
                  <span className="t12 reg dim">{`${savedReg?.shortName || saved.regulationId}${saved.cupRuleId !== "none" ? `${sep()}${(cupRuleWords(CUP_RULES[saved.cupRuleId]).shortName || t("룰"))}${type ? ` (${typeName(type)})` : ""}` : ""}${sep()}${t("{0}/6마리", [saved.members.length])}`}</span>
                  <span className="tb-saved-six">{saved.members.map((member, index) => <span key={index} className="stand"><i className="floor" aria-hidden="true" /><Mon src={spriteUrl(member.pokemonName)} loading="lazy" onError={onSpriteError()} /></span>)}</span>
                </button>
                <span className="tb-saved-actions">
                  <Button variant="link" onClick={() => duplicateSavedTeam(saved)}>{t("복제")}</Button>
                  <Button variant="link" onClick={() => deleteSavedTeam(saved)}>{t("삭제")}</Button>
                </span>
              </div>
            );
          })}
        </div>}
        {!savedTeams.length && <p className="tb-library-empty">{t("아직 저장된 팀이 없습니다.")}</p>}
        {/* what is done to a team now and then: words, under the list */}
        <div className="tb-library-tools">
          <button type="button" className="t15" disabled={!storageAvailable} onClick={startNewTeam}>{t("새 팀")}</button>
          <button type="button" className="t15" disabled={!storageAvailable || team.length === 0} onClick={duplicateCurrentTeam}>{t("현재 팀 복제")}</button>
          <button type="button" className="t15" onClick={() => setTextSheet({ mode: "in", text: "" })}>{t("텍스트로 가져오기")}</button>
          <button type="button" className="t15" disabled={team.length === 0 || detailStatus === "loading"} onClick={() => setTextSheet({ mode: "out", text: teamAsText() })}>{t("텍스트로 내보내기")}</button>
        </div>
      </Modal>}
    </section>
  );
}

