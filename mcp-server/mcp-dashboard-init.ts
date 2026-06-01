import { App } from "@modelcontextprotocol/ext-apps";

const app = new App({ name: "Customer Dashboard", version: "1.0.0" }, {}, { autoResize: true });

app.onhostcontextchanged = function(ctx: any) {
  if (ctx?.displayMode) document.body.classList.toggle('mode-fullscreen', ctx.displayMode === 'fullscreen');
};

(app as any).ontoolresult = function(result: any) {
  var sc = result?.structuredContent ?? result?.result?.structuredContent;
  if (sc && typeof (window as any).__updateCustomerDashboard === 'function') {
    (window as any).__updateCustomerDashboard(sc);
  }
};

app.connect()
  .then(async function() {
    const ctx = (app as any).getHostContext?.();
    if (ctx?.availableDisplayModes?.includes('fullscreen') && ctx.displayMode !== 'fullscreen') {
      await (app as any).requestDisplayMode?.({ mode: 'fullscreen' }).catch(() => {});
    }
    if ((app as any).getHostContext?.()?.displayMode === 'fullscreen') {
      document.body.classList.add('mode-fullscreen');
    }
  })
  .catch(function(e: any) { console.error('[CustomerDashboard] connect failed:', e); });
