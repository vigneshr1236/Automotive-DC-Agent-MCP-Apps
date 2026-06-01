import { useApp } from "@modelcontextprotocol/ext-apps/react";
import { StrictMode, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import dashboardHtml from "./vehicle-dashboard-content.html?raw";

function VehicleDashboard() {
  useApp();
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const blob = new Blob([dashboardHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    iframe.src = url;
    return () => URL.revokeObjectURL(url);
  }, []);

  return (
    <iframe
      ref={iframeRef}
      style={{ width: "100%", height: "100vh", border: "none", display: "block" }}
      sandbox="allow-scripts"
      title="Vehicle Diagnostic Dashboard"
    />
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <VehicleDashboard />
  </StrictMode>
);
