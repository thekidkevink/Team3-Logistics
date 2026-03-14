  // ── Navigation
  // ── Page history stack
  const pageHistory = [];
  const pageLabels = {
    'page-welcome':          'Welcome',
    'page-login-driver':     'Driver Login',
    'page-login-admin':      'Admin Login',
    'page-signup':           'Sign Up',
    'page-admin-dashboard':  'Dashboard',
    'page-forgot-password':  'Forgot Password'
  };

  function showPage(id) {
    const current = document.querySelector('.page.active');
    if (current && current.id !== id) {
      pageHistory.push(current.id);
    }
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    window.scrollTo(0, 0);
    updateBackBtn();
    const fixedToggle = document.getElementById('themeToggle');
    if (fixedToggle) fixedToggle.style.display = (id === 'page-admin-dashboard' || id === 'page-driver-dashboard') ? 'none' : '';
    // Load route data when driver dashboard is opened
    if (id === 'page-driver-dashboard') loadRoutes();
  }

  function goBack() {
    if (pageHistory.length === 0) return;
    const prev = pageHistory.pop();
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(prev).classList.add('active');
    window.scrollTo(0, 0);
    updateBackBtn();
  }

  function updateBackBtn() {
    const btn = document.getElementById('globalBack');
    const label = document.getElementById('globalBackLabel');
    const activePage = document.querySelector('.page.active');
    const isWelcome = activePage && activePage.id === 'page-welcome';
    const isDashboard = activePage && (activePage.id === 'page-admin-dashboard' || activePage.id === 'page-driver-dashboard');
    if (isWelcome || pageHistory.length === 0) { btn.classList.remove('visible'); return; }
    if (isDashboard) { btn.classList.remove('visible'); return; }
    const prevId = pageHistory[pageHistory.length - 1];
    label.textContent = pageLabels[prevId] || 'Back';
    btn.classList.add('visible');
  }

  // ── Login dropdown
  function toggleLoginDropdown(e) {
    if (e) e.stopPropagation();
    const wrap = document.getElementById('loginWrap');
    wrap.classList.toggle('open');
  }
  document.addEventListener('click', (e) => {
    const wrap = document.getElementById('loginWrap');
    if (wrap && !wrap.contains(e.target)) wrap.classList.remove('open');
  });

  function goToLogin(role) {
    document.getElementById('loginWrap').classList.remove('open');
    const target = (role === 'driver') ? 'page-login-driver' : 'page-login-admin';
    showPage(target);
  }

  // ── Password toggle
  function togglePw(inputId, btn) {
    const input = document.getElementById(inputId);
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    btn.innerHTML = isHidden
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  }

  // ── Signup handler
  function handleSignup() {
    const roleSelect = document.getElementById('signup-role');
    const selectedRole = roleSelect ? roleSelect.value : '';
    if (!selectedRole) {
      roleSelect.style.borderColor = 'var(--red)';
      roleSelect.focus();
      return;
    }
    roleSelect.style.borderColor = '';
    const overlay = document.getElementById('successOverlay');
    const isAdmin = selectedRole === 'admin';
    document.getElementById('successMsg').textContent = 'Account Created!';
    document.getElementById('successSub').textContent = isAdmin ? 'Redirecting you to Admin login…' : 'Redirecting you to Driver login…';
    overlay.classList.add('show');
    setTimeout(() => {
      overlay.classList.remove('show');
      showPage(isAdmin ? 'page-login-admin' : 'page-login-driver');
    }, 2200);
  }

  // ── Login success
  function showSuccess(role) {
    const overlay = document.getElementById('successOverlay');
    document.getElementById('successMsg').textContent = `Welcome, ${role}!`;
    document.getElementById('successSub').textContent = 'Loading your dashboard…';
    overlay.classList.add('show');
    setTimeout(() => {
      overlay.classList.remove('show');
      if (role === 'Admin') showPage('page-admin-dashboard');
      if (role === 'Driver') showPage('page-driver-dashboard');
    }, 2200);
  }

  // ── Theme toggle
  function toggleTheme() {
    const body = document.body;
    const isLight = body.classList.toggle('light');
    const icon = isLight ? '☀️' : '🌙';
    document.getElementById('toggleIcon').textContent = icon;
    const t = document.getElementById('topbarToggleIcon');
    if (t) t.textContent = icon;
    syncDrvToggle();
    localStorage.setItem('nepc-theme', isLight ? 'light' : 'dark');
  }
  (function() {
    if (localStorage.getItem('nepc-theme') === 'light') {
      document.body.classList.add('light');
      document.getElementById('toggleIcon').textContent = '☀️';
      const t = document.getElementById('topbarToggleIcon');
      if (t) t.textContent = '☀️';
    }
  })();

  // ── Admin dashboard navigation
  function admNav(section) {
    document.querySelectorAll('.adm-nav-item').forEach(i => i.classList.remove('active'));
    document.querySelectorAll('.adm-section').forEach(s => s.classList.remove('active'));
    const navItem = document.querySelector(`.adm-nav-item[onclick="admNav('${section}')"]`);
    if (navItem) navItem.classList.add('active');
    const sec = document.getElementById('adm-' + section);
    if (sec) sec.classList.add('active');
  }

  (function setAdmDate() {
    const el = document.getElementById('admDate');
    if (!el) return;
    el.textContent = new Date().toLocaleDateString('en-NA', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
  })();

  // ── Forgot password handler
  function handleForgotPassword() {
    const input = document.getElementById('forgot-input');
    if (!input || !input.value.trim()) { input.style.borderColor = 'var(--red)'; input.focus(); return; }
    input.style.borderColor = '';
    const overlay = document.getElementById('successOverlay');
    document.getElementById('successMsg').textContent = 'Reset Link Sent!';
    document.getElementById('successSub').textContent = 'Check your phone or email for instructions.';
    overlay.classList.add('show');
    setTimeout(() => { overlay.classList.remove('show'); showPage('page-login-driver'); }, 2200);
  }

  // ── Driver navigation
  function drvNav(section) {
    document.querySelectorAll('.drv-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.drv-nav-item').forEach(n => n.classList.remove('active'));
    const sec = document.getElementById('drv-' + section);
    if (sec) sec.classList.add('active');
    const navBtn = document.getElementById('drv-nav-' + section);
    if (navBtn) navBtn.classList.add('active');
    const main = document.querySelector('.drv-main');
    if (main) main.scrollTop = 0;
  }

  function toggleRoute(cardId) {
    const card = document.getElementById(cardId);
    if (!card) return;
    card.classList.toggle('open');
  }

  (function setDrvDate() {
    const el = document.getElementById('drvDate');
    if (!el) return;
    el.textContent = new Date().toLocaleDateString('en-NA', { weekday:'short', month:'short', day:'numeric' });
  })();

  function syncDrvToggle() {
    const t = document.getElementById('drvToggleIcon');
    if (t) t.textContent = document.body.classList.contains('light') ? '☀️' : '🌙';
  }

  // ════════════════════════════════════════════════════════
  //  BACKEND INTEGRATION — routes.json
  // ════════════════════════════════════════════════════════

  /**
   * Fetches routes.json and populates
   * the driver dashboard: route cards, stop counts, delivery
   * points, stats summary, and turn-by-turn navigation.
   *
   * PATH: adjust the fetch URL below to match where your
   * backend serves routes.json (e.g. an Express/FastAPI endpoint).
   *
   * Expected shape (matches current routes.json output):
   * {
   *   summary: { total_distance_m, active_trucks, total_assigned_stops,
   *              baseline_distance_m, optimized_distance_m,
   *              distance_saved_m, percent_improvement },
   *   routes:  [ { truck_id, load, distance_m, stops: [{location_name,
   *               latitude, longitude, demand}] } ],
   *   next_leg_navigation: { truck_id, from, to, distance_km,
   *                          duration_min, instruction_preview, geometry }
   * }
   */
  async function loadRoutes() {
    const routeList = document.getElementById('drv-route-list-dynamic');

    // Show loading state
    if (routeList) {
      routeList.innerHTML = `
        <div style="text-align:center;padding:2rem;color:var(--muted);
             font-family:'DM Mono',monospace;font-size:0.78rem;letter-spacing:0.08em;">
          ⏳ LOADING ROUTES…
        </div>`;
    }

    let data;
    try {
      // ── Adjust this URL when you set up the backend server ──
      const response = await fetch('routes.json');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      data = await response.json();
    } catch (err) {
      console.warn('routes.json not reachable yet:', err.message);
      if (routeList) {
        routeList.innerHTML = `
          <div style="text-align:center;padding:2rem;color:var(--muted);
               font-family:'DM Mono',monospace;font-size:0.75rem;letter-spacing:0.08em;
               background:var(--surface);border-radius:12px;border:1px solid rgba(255,255,255,0.06);">
            ⚠️ ROUTES NOT LOADED YET<br>
            <span style="font-size:0.65rem;opacity:0.6;margin-top:0.4rem;display:block;">
              Connect backend to populate
            </span>
          </div>`;
      }
      return;
    }

    populateDashboard(data);
  }

  /**
   * Takes the parsed routes.json object and updates all
   * driver dashboard elements with real data.
   */
  function populateDashboard(data) {
    const { summary, routes, next_leg_navigation } = data;

    // ── 1. Stats strip ───────────────────────────────────────
    const totalEl   = document.getElementById('drv-stat-total');
    const doneEl    = document.getElementById('drv-stat-done');
    const pendingEl = document.getElementById('drv-stat-pending');

    if (totalEl)   totalEl.textContent   = summary.total_assigned_stops;
    if (doneEl)    doneEl.textContent    = '0';   // will update as driver marks stops done
    if (pendingEl) pendingEl.textContent = summary.total_assigned_stops;

    // ── 2. Route cards ───────────────────────────────────────
    const routeList = document.getElementById('drv-route-list-dynamic');
    if (!routeList) return;

    routeList.innerHTML = '';   // clear loading / old content

    // Only render active routes (stops > depot only)
    const activeRoutes = routes.filter(r => r.stops.length > 2);

    activeRoutes.forEach((route, idx) => {
      const cardId   = `route-card-dyn-${idx + 1}`;
      const pointsId = `points-dyn-${idx + 1}`;

      // Delivery stops = all stops except first and last (depot)
      const deliveryStops = route.stops.slice(1, -1);
      const stopCount     = deliveryStops.length;
      const distKm        = (route.distance_m / 1000).toFixed(1);

      // Short area label from first stop's location_name
      const areaLabel = shortAreaName(route.stops[1]?.location_name || `Route ${idx + 1}`);

      // Build numbered delivery points HTML
      const pointsHTML = deliveryStops.map((stop, i) => `
        <div class="drv-point-row">
          <div class="drv-point-num">${i + 1}</div>
          <div class="drv-point-name">${cleanLocationName(stop.location_name)}</div>
          <span class="drv-point-status badge badge-pending">Pending</span>
        </div>`).join('');

      // Nav instructions for this truck (if it's the first truck)
      let navHTML = '';
      if (next_leg_navigation && next_leg_navigation.truck_id === route.truck_id) {
        const nav = next_leg_navigation;
        const instructions = (nav.instruction_preview || [])
          .map(instr => `<li style="padding:0.25rem 0;border-bottom:1px solid rgba(255,255,255,0.04);font-size:0.8rem;">${instr}</li>`)
          .join('');
        navHTML = `
          <div style="margin-bottom:0.9rem;background:var(--surface2);border-radius:10px;padding:0.9rem 1rem;border:1px solid rgba(0,56,168,0.25);">
            <div style="font-size:0.7rem;font-family:'DM Mono',monospace;letter-spacing:0.1em;text-transform:uppercase;color:#60a5fa;margin-bottom:0.5rem;">
              🧭 Next Leg · ${nav.distance_km} km · ~${nav.duration_min} min
            </div>
            <div style="font-size:0.78rem;color:var(--muted);margin-bottom:0.4rem;">
              <strong style="color:var(--text);">To:</strong> ${cleanLocationName(nav.to.location_name)}
            </div>
            <ul style="list-style:none;color:var(--muted);">${instructions}</ul>
          </div>`;
      }

      routeList.innerHTML += `
        <div class="drv-route-card" id="${cardId}">
          <div class="drv-route-header" onclick="toggleRoute('${cardId}')">
            <div class="drv-route-left">
              <div class="drv-route-icon">📍</div>
              <div>
                <div class="drv-route-name">Truck ${route.truck_id} — ${areaLabel}</div>
                <div class="drv-route-meta">${stopCount} stops · ${distKm} km total</div>
              </div>
            </div>
            <div class="drv-route-right">
              <span class="drv-stops-badge">${stopCount} stops</span>
              <svg class="drv-chevron" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
          </div>
          <div class="drv-route-detail">
            <div class="drv-route-detail-inner">
              <!-- Map placeholder — replace src with Mapbox embed once API key is available -->
              <div style="background:var(--surface2);border-radius:10px;height:140px;
                   display:flex;flex-direction:column;align-items:center;justify-content:center;
                   gap:0.4rem;margin-bottom:0.9rem;border:1px dashed rgba(255,255,255,0.12);">
                <span style="font-size:1.8rem;">🗺️</span>
                <span style="font-size:0.68rem;color:var(--muted);font-family:'DM Mono',monospace;letter-spacing:0.08em;">
                  MAP — ADD MAPBOX EMBED
                </span>
              </div>
              <!-- Nav instructions -->
              ${navHTML}
              <!-- Deadline question -->
              <div class="drv-deadline-q">
                How many stops before 11am?
                <span style="color:var(--text);font-weight:700;margin-left:0.4rem;">${stopCount}</span>
              </div>
              <!-- Numbered delivery points -->
              <div class="drv-points-list" id="${pointsId}">
                ${pointsHTML}
              </div>
              <button class="drv-btn-start" onclick="startRoute(${route.truck_id})">
                🚀 Start Truck ${route.truck_id} Route
              </button>
            </div>
          </div>
        </div>`;
    });

    // ── 3. Performance summary (shown in route meta) ─────────
    console.log(`✅ Routes loaded | ${summary.active_trucks} trucks | ${summary.total_assigned_stops} stops | ${summary.percent_improvement}% improvement over baseline`);
  }

  /**
   * Extracts a short readable area name from long Namibian
   * address strings returned by the routing engine.
   * e.g. "Paul van Hartes Road,Grove Khomasdal..." → "Khomasdal"
   */
  function shortAreaName(fullName) {
    if (!fullName) return 'Unknown';
    const naMatch = fullName.match(/,([^,]+),\s*Namibia/);
    if (naMatch) {
      const parts = naMatch[1].split(',');
      return parts[parts.length - 1].trim().replace(/\s*\([A-Z]+\)\s*$/, '').trim();
    }
    const parts = fullName.split(',');
    return parts[Math.min(1, parts.length - 1)].trim();
  }

  /**
   * Cleans up verbose Namibian address strings for display.
   * Strips country suffix and cardinal direction codes.
   */
  function cleanLocationName(fullName) {
    if (!fullName) return 'Unknown';
    return fullName
      .replace(/,\s*Khomas,\s*Namibia\s*(\([A-Z]+\))?/g, '')
      .replace(/,\s*Namibia\s*(\([A-Z]+\))?/g, '')
      .replace(/\s*\([A-Z]+\)\s*$/, '')
      .trim();
  }

  /**
   * Called when driver taps "Start Route".
   * Placeholder — hook into your navigation / status update API.
   */
  function startRoute(truckId) {
    console.log(`🚀 Starting route for Truck ${truckId}`);
    // TODO: POST to backend to mark route as in-progress
    // TODO: Launch Mapbox turn-by-turn navigation view
    alert(`Route started for Truck ${truckId}!\n\nConnect backend to track progress.`);
  }

  // ════════════════════════════════════════════════════════
  //  REWARD SYSTEM
  // ════════════════════════════════════════════════════════

  const rewardData = {
    points: null,     // populated from backend
    warnings: null    // populated from backend
  };

  function renderRewardBadge() {
    const pts   = rewardData.points;
    const warns = rewardData.warnings;
    document.getElementById('badgePts').textContent = pts !== null ? pts : '—';
    const starCount = pts !== null ? Math.min(5, Math.floor(pts / 160)) : 0;
    for (let i = 1; i <= 5; i++) {
      const s = document.getElementById('bs' + i);
      if (s) s.classList.toggle('lit', i <= starCount);
    }
    const warnCount = warns !== null ? warns : 0;
    for (let i = 1; i <= 3; i++) {
      const d = document.getElementById('bw' + i);
      if (d) d.classList.toggle('active', i <= warnCount);
    }
  }

  function openRewardPanel() {
    const pts   = rewardData.points;
    const warns = rewardData.warnings;
    document.getElementById('panelPts').textContent = pts !== null ? pts : '—';
    const starCount = pts !== null ? Math.min(5, Math.floor(pts / 160)) : 0;
    const starRow = document.getElementById('panelStarRow');
    if (starRow) starRow.querySelectorAll('.drv-star-lg').forEach((s, i) => s.classList.toggle('lit', i < starCount));
    let tier = 'Bronze', tierStars = '🥉', nextGoal = 200, nextLabel = 'Silver (200 pts)';
    if (pts >= 800)      { tier = 'Platinum'; tierStars = '💎'; nextGoal = 800; nextLabel = 'Max Tier Reached!'; }
    else if (pts >= 500) { tier = 'Gold';     tierStars = '🥇'; nextGoal = 800; nextLabel = 'Platinum (800 pts)'; }
    else if (pts >= 200) { tier = 'Silver';   tierStars = '🥈'; nextGoal = 500; nextLabel = 'Gold (500 pts)'; }
    document.getElementById('panelTier').textContent = tier;
    document.getElementById('panelStars').textContent = tierStars;
    document.querySelector('.drv-progress-label span:first-child').textContent = 'Progress to ' + nextLabel;
    const pct = pts !== null ? Math.min(100, Math.round((pts / nextGoal) * 100)) : 0;
    document.getElementById('progressBar').style.width = pct + '%';
    document.getElementById('progressPct').textContent = pts !== null ? pct + '%' : '—%';
    ['bronze','silver','gold','platinum'].forEach(t => {
      const el = document.getElementById('tier-' + t);
      if (el) el.classList.remove('current-tier');
    });
    const curEl = document.getElementById('tier-' + tier.toLowerCase());
    if (curEl) curEl.classList.add('current-tier');
    const warnCount = warns !== null ? warns : 0;
    for (let i = 1; i <= 3; i++) {
      const d = document.getElementById('pw' + i);
      if (d) d.classList.toggle('active', i <= warnCount);
    }
    document.getElementById('rewardOverlay').classList.add('open');
  }

  function closeRewardPanel() {
    document.getElementById('rewardOverlay').classList.remove('open');
  }

  function closeRewardOnBg(e) {
    if (e.target === document.getElementById('rewardOverlay')) closeRewardPanel();
  }

  renderRewardBadge();
