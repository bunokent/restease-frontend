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

        const scheme = import.meta.env.VITE_REVERB_SCHEME ?? "https"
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
          enabledTransports: ["ws", "wss"],
          authEndpoint: `${import.meta.env.VITE_API_URL ?? ""}/broadcasting/auth`,
          withCredentials: true,
        })
      })()
    : null
