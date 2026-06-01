(function() {
  var ENT_STYLES = [
    { from: '#3b82f6', to: '#6366f1', bg: 'linear-gradient(135deg,#3b82f6,#6366f1)', icon: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' },
    { from: '#8b5cf6', to: '#ec4899', bg: 'linear-gradient(135deg,#8b5cf6,#ec4899)', icon: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>' },
    { from: '#f59e0b', to: '#f97316', bg: 'linear-gradient(135deg,#f59e0b,#f97316)', icon: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>' },
    { from: '#10b981', to: '#059669', bg: 'linear-gradient(135deg,#10b981,#059669)', icon: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>' },
    { from: '#06b6d4', to: '#3b82f6', bg: 'linear-gradient(135deg,#06b6d4,#3b82f6)', icon: '<path d="M5 17H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3"/><rect x="9" y="11" width="14" height="10" rx="2"/><circle cx="12" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>' }
  ];

  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function formatDate(str) {
    if (!str) return str;
    var d = new Date(str);
    if (isNaN(d.getTime())) return str;
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }

  function setText(id, val) {
    var el = document.getElementById(id);
    if (el && val != null && val !== '') el.textContent = val;
  }

  function renderEntitlements(entitlements) {
    var grid = document.getElementById('cd-ent-grid');
    if (!grid || !entitlements || !entitlements.length) return;
    var cols = Math.min(entitlements.length, 6);
    grid.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
    grid.innerHTML = entitlements.map(function(ent, i) {
      var s = ENT_STYLES[i % ENT_STYLES.length];
      var pct = ent.progressPct != null ? ent.progressPct : 0;
      var status = (ent.status || 'ACTIVE').toUpperCase();
      var validTill = formatDate(ent.validTill) || ent.validTill || '';
      return '<div class="ent-card">' +
        '<div class="ent-icon-circle" style="background:' + s.bg + ';">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + s.icon + '</svg></div>' +
        '<p class="ent-title">' + (ent.title || '') + '</p>' +
        '<span class="ent-badge"><span class="ent-badge-dot"></span>' + status + '</span>' +
        '<p class="ent-val">' + (ent.description || 'Valid till') + '<br/><strong>' + validTill + '</strong></p>' +
        '<div><div class="prog-track"><div class="prog-fill" style="width:' + pct + '%;background:linear-gradient(90deg,' + s.from + ',' + s.to + ');"></div></div>' +
        '<p class="prog-pct">' + (ent.progressLabel || pct + '%') + '</p></div></div>';
    }).join('');
  }

  function updateCoverageArc(pct) {
    var arc = document.getElementById('cd-coverage-arc');
    if (arc) {
      var c = 2 * Math.PI * 20;
      arc.setAttribute('stroke-dasharray', (pct / 100 * c).toFixed(1) + ' ' + c.toFixed(1));
    }
    setText('cd-coverage-pct', pct + '%');
  }

  function updateDashboard(data) {
    if (!data) return;
    var c = data.contact || {};
    var v = data.vehicle || {};

    // Contact fields
    setText('cd-name', c.fullName);
    setText('cd-account-id', c.accountName);   // label renamed to Account Name
    setText('cd-email', c.email);
    setText('cd-phone', c.phone);
    setText('cd-plan-name', c.plan);
    if (c.plan) setText('cd-plan-badge', (c.plan || '').toUpperCase());
    if (c.membershipLevel) setText('cd-membership-level', (c.membershipLevel || '').toUpperCase() + ' MEMBER');

    // Vehicle fields
    if (v.make || v.model) {
      var h2 = document.getElementById('cd-car-name');
      if (h2) {
        var span = h2.querySelector('span');
        var colorText = (span && v.color) ? v.color : (span ? span.textContent : '');
        h2.textContent = ((v.make || '') + ' ' + (v.model || '')).trim() + ' ';
        if (span) { span.textContent = colorText; h2.appendChild(span); }
      }
    }
    if (v.vin) setText('vin-val', v.vin);
    if (v.engineSpec) setText('cd-engine-spec', v.engineSpec);
    setText('cd-year', v.year ? String(v.year) : null);
    setText('cd-fuel', v.fuelType);
    setText('cd-mileage', v.mileage);
    if (v.lastService) {
      var svcText = formatDate(v.lastService) + (v.nextService ? ' · Next: ' + formatDate(v.nextService) : '');
      setText('cd-last-service', svcText);
    }

    // Entitlements
    if (data.entitlements && data.entitlements.length) renderEntitlements(data.entitlements);

    // Summary metrics always use sample data from HTML — no update from Dataverse
  }

  window.__updateCustomerDashboard = updateDashboard;
})();
