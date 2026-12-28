import { loadDirectory, lookup, detectCity, resolvePostal } from "./geo";
import type { Directory } from "./geo";
let directory: Promise<Directory> | undefined;
self.onmessage = async ({ data }) => {
  try {
    const records = await (directory ??= loadDirectory());
    const result = data.label
      ? resolvePostal(records, data.label)
      : data.coords
        ? detectCity(
            data.coords.latitude,
            data.coords.longitude,
            data.coords.accuracy,
            records,
            true,
          )
        : lookup(records, data.term);
    self.postMessage({ id: data.id, result });
  } catch {
    directory = undefined;
    self.postMessage({ id: data.id, error: true });
  }
};
