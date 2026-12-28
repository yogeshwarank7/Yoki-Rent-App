import type { Place } from "./geo";
type Estimate = { latitude: number; longitude: number; accuracy: number };
let worker: Worker | undefined;
let sequence = 0;
const pending = new Map<
  number,
  { resolve: (value: unknown) => void; reject: (reason: Error) => void }
>();
function request<T>(
  payload: { term: string } | { coords: Estimate } | { label: string },
) {
  return new Promise<T>((resolve, reject) => {
    if (!worker) {
      worker = new Worker(new URL("./postal.worker.ts", import.meta.url));
      worker.onmessage = ({ data }) => {
        const task = pending.get(data.id);
        pending.delete(data.id);
        if (data.error) task?.reject(Error("Directory unavailable"));
        else task?.resolve(data.result);
      };
      worker.onerror = () => {
        for (const task of pending.values())
          task.reject(Error("Search unavailable"));
        pending.clear();
        worker?.terminate();
        worker = undefined;
      };
    }
    const id = ++sequence;
    pending.set(id, { resolve: (value) => resolve(value as T), reject });
    worker.postMessage({ id, ...payload });
  });
}
export const findPlaces = (term: string) => request<Place[]>({ term });
export const nearbyPlace = (coords: Estimate) =>
  request<string | null>({ coords });

export const resolvePlace = (label: string) =>
  request<{ lat: number; lon: number } | null>({ label });
