/* Shared RPC client bridge for cpu.worker.js used by CpuRoom and WorldTournamentRoom. */
import { t } from "../../i18n/t.js";

/* what a player reads when the worker fails. The worker has no catalogs, so its own refusals are said here in the reader's language
   (refused: asking again answers the same). Anything else it says is the engine's or the browser's own English and goes to the console */
export function workerError(said) {
  const refusal = {
    "파티가 규정에 맞지 않습니다.": t("파티가 규정에 맞지 않습니다."),
    "파티가 4대 기믹 규정에 맞지 않습니다.": t("파티가 4대 기믹 규정에 맞지 않습니다."),
    "진행 중인 배틀이 없습니다.": t("진행 중인 배틀이 없습니다."),
    "고를 수 없는 선택입니다.": t("고를 수 없는 선택입니다."),
  }[said?.error];
  if (!refusal) console.error("battle worker", said?.error || said?.message || said);
  return Object.assign(new Error(refusal || t("컴퓨터를 불러오지 못했습니다. 다시 시도해 주세요.")), { problems: said?.problems, refused: Boolean(refusal) });
}

export const spawnCpuWorker = () =>
  new Worker(new URL("./cpu.worker.js", import.meta.url), { type: "module" });

export function callCpuWorkerOnce(type, args = {}) {
  return new Promise((resolve, reject) => {
    const w = spawnCpuWorker();
    w.onmessage = ({ data }) => {
      w.terminate();
      if (data.ok) resolve(data);
      else reject(workerError(data));
    };
    w.onerror = error => {
      w.terminate();
      reject(workerError(error));
    };
    w.postMessage({ id: 1, type, ...args });
  });
}

export function attachBattleWorker({ worker = null, onData, onError } = {}) {
  const w = worker || spawnCpuWorker();
  const calls = new Map();
  let seq = 0;

  w.onmessage = ({ data }) => {
    if (data.push) {
      if (data.ok) onData?.(data);
      else onError?.(workerError(data));
      return;
    }
    const call = calls.get(data.id);
    calls.delete(data.id);
    if (!call) return;
    if (data.ok) {
      onData?.(data);
      call.resolve(data.view);
    } else {
      call.reject(workerError(data));
    }
  };
  w.onerror = error => {
    const err = workerError(error);
    for (const call of calls.values()) call.reject(err);
    calls.clear();
    onError?.(err);
  };

  const ask = (type, args = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      calls.set(id, { resolve, reject });
      w.postMessage({ id, type, ...args });
    });

  w.ask = ask;
  return {
    worker: w,
    ask,
    api: {
      choose: (_, choice) => ask("choose", { choice }),
      forfeit: () => ask("forfeit"),
    },
    terminate: ({ sendDestroy = false } = {}) => {
      if (sendDestroy) {
        try { w.postMessage({ id: ++seq, type: "destroy" }); } catch { /* ignore */ }
      }
      // the screen that asked is gone, so what it still waited for is let go and never told as a failure
      calls.clear();
      w.terminate();
    },
  };
}
