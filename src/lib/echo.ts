import Echo from "laravel-echo"
import Pusher from "pusher-js"

declare global {
  interface Window {
    Pusher: typeof Pusher
  }
}

const appKey = import.meta.env.VITE_REVERB_APP_KEY as string | undefined

/**
 * Shared Laravel Echo (Reverb) client.
 *
 * Returns `null` when Reverb credentials are not configured, so callers can
 * degrade gracefully to polling instead of crashing.
 */
export const echo =
  appKey && appKey.length > 0
    ? (() => {
        window.Pusher = Pusher

        // Fall back to the page's own protocol instead of assuming https:
        // a dev page served over http must talk to Reverb over plain ws,
        // otherwise the browser is pointed at wss://<host>:8080 and refuses.
        const scheme =
          import.meta.env.VITE_REVERB_SCHEME ??
          (window.location.protocol === "https:" ? "https" : "http")
        const port = Number(
          import.meta.env.VITE_REVERB_PORT ?? (scheme === "https" ? 443 : 80)
        )

        return new Echo({
          broadcaster: "reverb",
          key: appKey,
          wsHost: import.meta.env.VITE_REVERB_HOST ?? window.location.hostname,
          wsPort: port,
          wssPort: port,
          forceTLS: scheme === "https",
          // "ws" is pusher-js' websocket transport; it picks ws:// or wss://
          // from useTLS, so listing a separate "wss" transport is invalid.
          enabledTransports: ["ws"],
          authEndpoint: `${import.meta.env.VITE_API_URL ?? ""}/broadcasting/auth`,
          withCredentials: true,
        })
      })()
    : null
