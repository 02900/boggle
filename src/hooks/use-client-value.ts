import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/**
 * A value only the browser has (localStorage, the URL), read without an effect. The server
 * render and hydration get `serverValue`, then React renders again with `read()`, as an
 * effect calling setState would, without the extra render pass.
 *
 * `read` must return a primitive (or the same object each time): it runs on every render.
 */
export function useClientValue<T>(read: () => T, serverValue: T): T {
  return useSyncExternalStore(noSubscription, read, () => serverValue);
}
