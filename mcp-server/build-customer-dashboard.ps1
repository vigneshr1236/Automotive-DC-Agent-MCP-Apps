# Build customer-dashboard.html for DC Agent MCP widget
# Run this script from the repo root: .\mcp-server\build-customer-dashboard.ps1
# Place your source index.html at the path set in $srcPath below.

$repoRoot    = Split-Path -Parent $PSScriptRoot
$srcPath     = Join-Path $repoRoot 'customer-dashboard-src\index.html'
$bundlePath  = Join-Path $PSScriptRoot 'mcp-dashboard-init.bundle.js'
$bindingPath = Join-Path $PSScriptRoot 'mcp-dashboard-data-binding.js'
$outPath     = Join-Path $PSScriptRoot 'dist\customer-dashboard.html'
$enc         = [System.Text.UTF8Encoding]::new($false)

$html    = [System.IO.File]::ReadAllText($srcPath,    $enc)
$bundle  = [System.IO.File]::ReadAllText($bundlePath, $enc)
$binding = [System.IO.File]::ReadAllText($bindingPath,$enc)

# ── 1. Body padding ───────────────────────────────────────────────────────────
$html = $html.Replace('padding: 32px 20px 48px;', 'padding: 3px 20px 48px;')

# ── 2. Car image position ────────────────────────────────────────────────────
$html = $html.Replace('right:-10px;bottom:-10px;height:90%', 'max-height:265px;right:-37px;bottom:12px')

# ── 3. Entitlements grid: add id + change to 5 cols ──────────────────────────
$html = $html.Replace(
    '<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-bottom:12px;padding-top:24px;">',
    '<div id="cd-ent-grid" style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:12px;padding-top:24px;">'
)

# ── 4. Remove Priority SLA card ───────────────────────────────────────────────
$html = [regex]::Replace($html, '(?s)\r?\n\s*<!-- 5\. Priority SLA -->.*?prog-pct">15m</p></div>\s*</div>', '')

# ── 5. Rename "Account ID" label to "Account Name" ───────────────────────────
$html = $html.Replace(
    '<p style="color:rgba(255,255,255,.55);font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:.4px;margin-bottom:2px;">Account ID</p>',
    '<p style="color:rgba(255,255,255,.55);font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:.4px;margin-bottom:2px;">Account Name</p>'
)

# ── 6. Add DOM IDs ────────────────────────────────────────────────────────────

# cd-name
$html = $html.Replace(
    '<p style="color:#fff;font-family:''Plus Jakarta Sans'',sans-serif;font-size:16px;font-weight:900;text-shadow:0 1px 6px rgba(0,0,0,.2);line-height:1;">Sonny Hayes</p>',
    '<p id="cd-name" style="color:#fff;font-family:''Plus Jakarta Sans'',sans-serif;font-size:16px;font-weight:900;text-shadow:0 1px 6px rgba(0,0,0,.2);line-height:1;">Sonny Hayes</p>'
)

# cd-membership-level
$html = $html.Replace('<span>GOLD MEMBER</span>', '<span id="cd-membership-level">GOLD MEMBER</span>')

# cd-account-id
$html = $html.Replace(
    '<p style="color:#fff;font-size:11px;font-weight:600;">ACC-2026-78341</p>',
    '<p id="cd-account-id" style="color:#fff;font-size:11px;font-weight:600;">Apex GP</p>'
)

# cd-email
$html = $html.Replace(
    '<p style="color:#fff;font-size:11px;font-weight:600;">Sonny.Hayes@email.com</p>',
    '<p id="cd-email" style="color:#fff;font-size:11px;font-weight:600;">Sonny.Hayes@email.com</p>'
)

# cd-phone
$html = $html.Replace(
    '<p style="color:#fff;font-size:11px;font-weight:600;">+1-555-0173</p>',
    '<p id="cd-phone" style="color:#fff;font-size:11px;font-weight:600;">+1-555-0173</p>'
)

# cd-plan-name
$html = $html.Replace(
    '<p style="color:#fff;font-size:11px;font-weight:600;">Premium</p>',
    '<p id="cd-plan-name" style="color:#fff;font-size:11px;font-weight:600;">Premium</p>'
)

# cd-plan-badge
$html = $html.Replace(
    '<span style="background:rgba(255,215,0,.22);border:1px solid rgba(255,215,0,.45);color:#FFD700;font-size:9px;font-weight:800;padding:2px 8px;border-radius:8px;letter-spacing:.4px;">PREMIUM</span>',
    '<span id="cd-plan-badge" style="background:rgba(255,215,0,.22);border:1px solid rgba(255,215,0,.45);color:#FFD700;font-size:9px;font-weight:800;padding:2px 8px;border-radius:8px;letter-spacing:.4px;">PREMIUM</span>'
)

# cd-car-name (h2 element)
$html = $html.Replace(
    '<h2 style="position:relative;z-index:1;font-family:''Plus Jakarta Sans'',sans-serif;font-size:22px;font-weight:900;color:#0f172a;margin-top:-4px;">',
    '<h2 id="cd-car-name" style="position:relative;z-index:1;font-family:''Plus Jakarta Sans'',sans-serif;font-size:22px;font-weight:900;color:#0f172a;margin-top:-4px;">'
)

# cd-engine-spec
$html = $html.Replace(
    '<span style="background:linear-gradient(135deg,#dc2626,#ef4444);color:white;font-size:11px;font-weight:700;padding:3px 12px;border-radius:20px;box-shadow:0 3px 10px rgba(220,38,38,.3);">3.9 L V8</span>',
    '<span id="cd-engine-spec" style="background:linear-gradient(135deg,#dc2626,#ef4444);color:white;font-size:11px;font-weight:700;padding:3px 12px;border-radius:20px;box-shadow:0 3px 10px rgba(220,38,38,.3);">3.9 L V8</span>'
)

# cd-year
$html = $html.Replace(
    '<div class="det-lbl">Year</div><div class="det-val">2025</div>',
    '<div class="det-lbl">Year</div><div class="det-val" id="cd-year">2025</div>'
)

# cd-fuel
$html = $html.Replace(
    '<div class="det-lbl">Fuel Type</div><div class="det-val">Petrol</div>',
    '<div class="det-lbl">Fuel Type</div><div class="det-val" id="cd-fuel">Petrol</div>'
)

# cd-mileage
$html = $html.Replace(
    '<div class="det-lbl">Mileage</div><div class="det-val">6,700 km</div>',
    '<div class="det-lbl">Mileage</div><div class="det-val" id="cd-mileage">6,700 km</div>'
)

# cd-last-service
$html = $html.Replace(
    '<div class="det-lbl">Last Service</div><div class="det-val">Mar 02, 2026 · Next: Sep 2026</div>',
    '<div class="det-lbl">Last Service</div><div class="det-val" id="cd-last-service">Mar 02, 2026 · Next: Sep 2026</div>'
)

# cd-sla-time
$html = $html.Replace(
    '<p class="hud-value grad-blue">15 mins</p>',
    '<p class="hud-value grad-blue" id="cd-sla-time">15 mins</p>'
)

# cd-next-service-due
$html = $html.Replace(
    '<p class="hud-value grad-blue">12 July 2026</p>',
    '<p class="hud-value grad-blue" id="cd-next-service-due">12 July 2026</p>'
)

# cd-next-service-sub
$html = $html.Replace(
    '<p class="hud-sub">4,500 KM / 150 Days Left</p>',
    '<p class="hud-sub" id="cd-next-service-sub">4,500 KM / 150 Days Left</p>'
)

# cd-coverage-pct
$html = $html.Replace(
    '<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#1e293b;">68%</span>',
    '<span id="cd-coverage-pct" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#1e293b;">68%</span>'
)

# cd-coverage-arc
$html = $html.Replace(
    '<circle cx="26" cy="26" r="20" fill="none" stroke="url(#cg)" stroke-width="5" stroke-dasharray="85.4 125.7" stroke-linecap="round" transform="rotate(-90 26 26)"/>',
    '<circle id="cd-coverage-arc" cx="26" cy="26" r="20" fill="none" stroke="url(#cg)" stroke-width="5" stroke-dasharray="85.4 125.7" stroke-linecap="round" transform="rotate(-90 26 26)"/>'
)

# ── 7. Inject data-binding script + MCP bundle before </body> ────────────────
$bindingScript = "`n<script>`n" + $binding + "`n</script>`n"
$mcpScript     = "`n<script>`ntry {`n" + $bundle + "`n} catch(e) { console.warn('[CustomerDashboard] MCP init error:', e); }`n</script>`n"
$html = $html.Replace('</body>', $bindingScript + $mcpScript + '</body>')

# ── 8. Write output ───────────────────────────────────────────────────────────
New-Item -ItemType Directory -Force (Split-Path $outPath) | Out-Null
[System.IO.File]::WriteAllText($outPath, $html, $enc)
$sizeKB = [Math]::Round((Get-Item $outPath).Length / 1024)
Write-Host "Built: $outPath (${sizeKB}KB)"
