import { useRegisterSW } from "virtual:pwa-register/react";
import { useEffect } from "react";
import { toast } from "sonner";

/**
 * Registers the service worker and surfaces update prompts. Offline caching
 * happens in the generated Workbox service worker; this component only
 * handles the user-facing "new version available" flow.
 */
export function PwaUpdater() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisterError(error) {
      console.warn("Service worker registration failed:", error);
    },
  });

  useEffect(() => {
    if (!offlineReady) return;
    toast.success("Ready to work offline", {
      id: "pwa-offline",
      description: "Mero Document is now cached on this device.",
      duration: 4000,
    });
    setOfflineReady(false);
  }, [offlineReady, setOfflineReady]);

  useEffect(() => {
    if (!needRefresh) return;
    toast("A new version is available", {
      id: "pwa-update",
      description: "Reload to get the latest improvements.",
      duration: Number.POSITIVE_INFINITY,
      action: {
        label: "Update now",
        onClick: () => {
          void updateServiceWorker(true);
        },
      },
      cancel: {
        label: "Later",
        onClick: () => setNeedRefresh(false),
      },
    });
  }, [needRefresh, setNeedRefresh, updateServiceWorker]);

  return null;
}
