// 상대 전력 분석(스카우팅) 파서.
// - 시야 분리(Fog of War): |split| 비공개 줄을 무시하고 공개 정보(p1 시점)만 수집한다.
// - 강제 교체(drag 등)가 일어나도 active[0]가 아니라 프로토콜에 명시된 ident 기준으로 기록한다.
// - [from] item:, [from] ability:, [of] 귀속과 일루전(|replace|) 해제를 정확히 처리한다.
import { parseIdent, toID } from "./battleLog.js";

export function createScoutingReport() {
  return {
    pokemon: {}, // speciesId -> { species, moves: [], items: [], abilities: [], teraTypes: [], gimmicks: [] }
    gimmicksUsed: [],
    setsAnalyzed: 0,
  };
}

function cloneReport(report) {
  const next = {
    pokemon: {},
    gimmicksUsed: [...(report?.gimmicksUsed || [])],
    setsAnalyzed: report?.setsAnalyzed || 0,
  };
  for (const [id, entry] of Object.entries(report?.pokemon || {})) {
    next.pokemon[id] = {
      species: entry.species,
      moves: [...(entry.moves || [])],
      items: [...(entry.items || [])],
      abilities: [...(entry.abilities || [])],
      teraTypes: [...(entry.teraTypes || [])],
      gimmicks: [...(entry.gimmicks || [])],
    };
  }
  return next;
}

function pushUnique(arr, val) {
  if (!val) return;
  if (!arr.includes(val)) arr.push(val);
}

function parseDetailsSpecies(details = "") {
  return String(details).split(", ")[0].trim();
}

function splitProtocolLine(line) {
  const parts = String(line).split("|").slice(1);
  const args = [];
  const kw = {};
  for (const part of parts) {
    const m = /^\[(\w+)\]\s?(.*)$/.exec(part);
    if (m && args.length) kw[m[1]] = m[2] || true;
    else args.push(part);
  }
  return { cmd: args[0] || "", args: args.slice(1), kw };
}

function parseEffect(raw = "") {
  const m = /^(move|ability|item):\s*(.*)$/.exec(String(raw || ""));
  if (!m) return { kind: "", name: String(raw || "") };
  return { kind: m[1], name: m[2].trim() };
}

export function ingestScoutingLog(prevReport, logText, foeSide = "p2") {
  const report = cloneReport(prevReport);
  // ident(nickname) -> speciesId 매핑 (현재 세트 내)
  const identToSpecies = new Map();
  // 슬롯별 직전 등장 기록(일루전 보정용)
  const slotEntry = new Map();

  const ensureMon = species => {
    const clean = String(species || "").trim();
    if (!clean) return null;
    // 메가진화 폼은 원종 id에 통합 기록
    const baseName = clean.replace(/-Mega(?:-[XY])?$/i, "");
    const id = toID(baseName);
    if (!id) return null;
    if (!report.pokemon[id]) {
      report.pokemon[id] = { species: baseName, moves: [], items: [], abilities: [], teraTypes: [], gimmicks: [] };
    }
    return report.pokemon[id];
  };

  const resolveFoeMon = ident => {
    const who = parseIdent(ident);
    if (!who || who.side !== foeSide) return null;
    const sp = identToSpecies.get(who.name) || who.name;
    return ensureMon(sp);
  };

  const recordGimmick = (mon, gimmick) => {
    if (!gimmick) return;
    pushUnique(report.gimmicksUsed, gimmick);
    if (mon) pushUnique(mon.gimmicks, gimmick);
  };

  let skipSecret = false;
  const lines = String(logText || "").split("\n");

  for (const rawLine of lines) {
    if (skipSecret) {
      skipSecret = false;
      continue;
    }
    if (rawLine.startsWith("|split|")) {
      // |split|p2 다음 줄은 p2 비밀 줄이므로 건너뛰고 공개 줄만 읽는다.
      skipSecret = true;
      continue;
    }
    if (!rawLine.startsWith("|")) continue;
    const { cmd, args, kw } = splitProtocolLine(rawLine);

    if (cmd === "poke" && args[0] === foeSide) {
      ensureMon(parseDetailsSpecies(args[1]));
      continue;
    }

    if (cmd === "switch" || cmd === "drag") {
      const who = parseIdent(args[0]);
      if (who && who.side === foeSide) {
        const sp = parseDetailsSpecies(args[1]);
        identToSpecies.set(who.name, sp);
        const mon = ensureMon(sp);
        if (who.slot >= 0) {
          slotEntry.set(who.slot, {
            speciesId: toID(sp.replace(/-Mega(?:-[XY])?$/i, "")),
            movesBefore: [...(mon?.moves || [])],
            itemsBefore: [...(mon?.items || [])],
          });
        }
      }
      continue;
    }

    if (cmd === "replace") {
      const who = parseIdent(args[0]);
      if (who && who.side === foeSide) {
        const realSp = parseDetailsSpecies(args[1]);
        const prev = who.slot >= 0 ? slotEntry.get(who.slot) : null;
        identToSpecies.set(who.name, realSp);
        const realMon = ensureMon(realSp);
        if (prev && realMon && prev.speciesId !== toID(realSp)) {
          const fakeMon = report.pokemon[prev.speciesId];
          if (fakeMon) {
            const addedMoves = fakeMon.moves.filter(m => !prev.movesBefore.includes(m));
            const addedItems = fakeMon.items.filter(it => !prev.itemsBefore.includes(it));
            for (const m of addedMoves) pushUnique(realMon.moves, m);
            for (const it of addedItems) pushUnique(realMon.items, it);
            fakeMon.moves = [...prev.movesBefore];
            fakeMon.items = [...prev.itemsBefore];
          }
        }
      }
      continue;
    }

    if (cmd === "detailschange" || cmd === "-formechange") {
      const who = parseIdent(args[0]);
      if (who && who.side === foeSide) {
        const sp = parseDetailsSpecies(args[1]);
        identToSpecies.set(who.name, sp);
        ensureMon(sp);
      }
      continue;
    }

    // [from] item: / [from] ability: 수집 (먹다남은음식, 울퉁불퉁멧, 생명의구슬, 까칠한피부 등 누락 방지)
    if (kw.from) {
      const eff = parseEffect(kw.from);
      const ownerIdent = cmd === "-ability" || (cmd === "-heal" && toID(eff.name) !== "hospitality")
        ? args[0]
        : (kw.of || args[0]);
      const ownerMon = resolveFoeMon(ownerIdent);
      if (ownerMon) {
        if (eff.kind === "item") pushUnique(ownerMon.items, eff.name);
        else if (eff.kind === "ability") pushUnique(ownerMon.abilities, eff.name);
      }
    }

    switch (cmd) {
      case "move": {
        const mon = resolveFoeMon(args[0]);
        if (mon && args[1] && !kw.from) pushUnique(mon.moves, args[1]);
        if (mon && kw.zeffect) recordGimmick(mon, "zmove");
        break;
      }
      case "-item":
      case "-enditem": {
        const mon = resolveFoeMon(args[0]);
        if (mon && args[1]) pushUnique(mon.items, args[1]);
        break;
      }
      case "-ability": {
        const mon = resolveFoeMon(args[0]);
        if (mon && args[1]) pushUnique(mon.abilities, args[1]);
        break;
      }
      case "-mega": {
        const mon = resolveFoeMon(args[0]);
        if (mon && args[2]) pushUnique(mon.items, args[2]);
        if (mon) recordGimmick(mon, "mega");
        break;
      }
      case "-terastallize": {
        const mon = resolveFoeMon(args[0]);
        if (mon && args[1]) {
          pushUnique(mon.teraTypes, args[1]);
          recordGimmick(mon, "terastallize");
        }
        break;
      }
      case "-zpower": {
        const mon = resolveFoeMon(args[0]);
        if (mon) recordGimmick(mon, "zmove");
        break;
      }
      case "-start": {
        if (toID(args[1]) === "dynamax") {
          const mon = resolveFoeMon(args[0]);
          if (mon) recordGimmick(mon, "dynamax");
        }
        break;
      }
      default:
        break;
    }
  }

  report.setsAnalyzed += 1;
  return report;
}
