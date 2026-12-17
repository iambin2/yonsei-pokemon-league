/* Shared RPC client bridge for cpu.worker.js used by CpuRoom and WorldTournamentRoom. */

export const spawnCpuWorker = () =>
  new Worker(new URL("./cpu.worker.js", import.meta.url), { type: "module" });

export function callCpuWorkerOnce(type, args = {}) {
  return new Promise((resolve, reject) => {
    const w = spawnCpuWorker();
    w.onmessage = ({ data }) => {
      w.terminate();
      if (data.ok) resolve(data);
      else reject(new Error(data.error || "worker error"));
    };
    w.onerror = error => {
      w.terminate();
      reject(error);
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
      onData?.(data);
      return;
    }
    const call = calls.get(data.id);
    calls.delete(data.id);
    if (!call) return;
    if (data.ok) {
      onData?.(data);
      call.resolve(data.view);
    } else {
      call.reject(Object.assign(new Error(data.error || "worker error"), { problems: data.problems }));
    }
  };
  w.onerror = error => {
    const err = error instanceof Error ? error : new Error(error?.message || "worker error");
    for (const call of calls.values()) call.reject(err);
    calls.clear();
    onError?.(error);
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
      const err = new Error("worker terminated");
      for (const call of calls.values()) call.reject(err);
      calls.clear();
      w.terminate();
    },
  };
}
