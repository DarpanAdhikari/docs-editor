import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import App from "@/App";
import { PwaUpdater } from "@/components/PwaUpdater";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider, useTheme } from "@/hooks/useTheme";
import "@/index.css";
import "@/styles/document.css";

function AppToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme}
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{ duration: 4000 }}
    />
  );
}

const container = document.getElementById("root");
if (!container) throw new Error("The root element is missing from index.html.");

createRoot(container).render(
  <StrictMode>
    <ThemeProvider>
      <TooltipProvider delayDuration={350}>
        <PwaUpdater />
        <App />
        <AppToaster />
      </TooltipProvider>
    </ThemeProvider>
  </StrictMode>,
);
