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
    // Hide fixed toggle on admin dashboard (it has its own topbar)
    const fixedToggle = document.getElementById('themeToggle');
    if (fixedToggle) fixedToggle.style.display = (id === 'page-admin-dashboard' || id === 'page-driver-dashboard') ? 'none' : '';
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

    if (isWelcome || pageHistory.length === 0) {
      btn.classList.remove('visible');
      return;
    }
    // On dashboard, the sidebar handles nav — hide global back
    if (isDashboard) {
      btn.classList.remove('visible');
      return;
    }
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

    // Validate role is selected
    if (!selectedRole) {
      roleSelect.style.borderColor = 'var(--red)';
      roleSelect.focus();
      return;
    }
    roleSelect.style.borderColor = '';

    const overlay = document.getElementById('successOverlay');
    const isAdmin = selectedRole === 'admin';

    document.getElementById('successMsg').textContent = 'Account Created!';
    document.getElementById('successSub').textContent = isAdmin
      ? 'Redirecting you to Admin login…'
      : 'Redirecting you to Driver login…';

    overlay.classList.add('show');
    setTimeout(() => {
      overlay.classList.remove('show');
      // Redirect to the login page matching the chosen role
      showPage(isAdmin ? 'page-login-admin' : 'page-login-driver');
    }, 2200);
  }

  // ── Login success (placeholder)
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
  // Restore saved preference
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

  // ── Set live date in dashboard banner
  (function setAdmDate() {
    const el = document.getElementById('admDate');
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleDateString('en-NA', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
  })();


  // ── Forgot password handler
  function handleForgotPassword() {
    const input = document.getElementById('forgot-input');
    if (!input || !input.value.trim()) {
      input.style.borderColor = 'var(--red)';
      input.focus();
      return;
    }
    input.style.borderColor = '';
    const overlay = document.getElementById('successOverlay');
    document.getElementById('successMsg').textContent = 'Reset Link Sent!';
    document.getElementById('successSub').textContent = 'Check your phone or email for instructions.';
    overlay.classList.add('show');
    setTimeout(() => {
      overlay.classList.remove('show');
      showPage('page-login-driver');
    }, 2200);
  }
  function drvNav(section) {
    document.querySelectorAll('.drv-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.drv-nav-item').forEach(n => n.classList.remove('active'));
    const sec = document.getElementById('drv-' + section);
    if (sec) sec.classList.add('active');
    const navBtn = document.getElementById('drv-nav-' + section);
    if (navBtn) navBtn.classList.add('active');
    // scroll to top of content
    const main = document.querySelector('.drv-main');
    if (main) main.scrollTop = 0;
  }

  // ── Toggle route card open/close
  function toggleRoute(cardId) {
    const card = document.getElementById(cardId);
    if (!card) return;
    card.classList.toggle('open');
  }

  // ── Set live date in driver banner
  (function setDrvDate() {
    const el = document.getElementById('drvDate');
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleDateString('en-NA', { weekday:'short', month:'short', day:'numeric' });
  })();

  // ── Sync driver toggle icon with theme
  function syncDrvToggle() {
    const t = document.getElementById('drvToggleIcon');
    if (t) t.textContent = document.body.classList.contains('light') ? '☀️' : '🌙';
  }


  // ── REWARD SYSTEM (static demo values — update when connecting data)
  const rewardData = {
    points: 320,
    warnings: 1
  };

  function renderRewardBadge() {
    const pts = rewardData.points;
    const warns = rewardData.warnings;

    document.getElementById('badgePts').textContent = pts;

    // 1 star per 160 pts, max 5
    const starCount = Math.min(5, Math.floor(pts / 160));
    for (let i = 1; i <= 5; i++) {
      const s = document.getElementById('bs' + i);
      if (s) s.classList.toggle('lit', i <= starCount);
    }

    // Warning dots
    for (let i = 1; i <= 3; i++) {
      const d = document.getElementById('bw' + i);
      if (d) d.classList.toggle('active', i <= warns);
    }
  }

  function openRewardPanel() {
    const pts = rewardData.points;
    const warns = rewardData.warnings;

    document.getElementById('panelPts').textContent = pts;

    // Panel stars
    const starCount = Math.min(5, Math.floor(pts / 160));
    const starRow = document.getElementById('panelStarRow');
    if (starRow) {
      starRow.querySelectorAll('.drv-star-lg').forEach((s, i) => s.classList.toggle('lit', i < starCount));
    }

    // Tier + progress bar
    let tier = 'Bronze', tierStars = '🥉', nextGoal = 200, nextLabel = 'Silver (200 pts)';
    if (pts >= 800)      { tier = 'Platinum'; tierStars = '💎'; nextGoal = 800; nextLabel = 'Max Tier Reached!'; }
    else if (pts >= 500) { tier = 'Gold';     tierStars = '🥇'; nextGoal = 800; nextLabel = 'Platinum (800 pts)'; }
    else if (pts >= 200) { tier = 'Silver';   tierStars = '🥈'; nextGoal = 500; nextLabel = 'Gold (500 pts)'; }

    document.getElementById('panelTier').textContent = tier;
    document.getElementById('panelStars').textContent = tierStars;
    document.querySelector('.drv-progress-label span:first-child').textContent = 'Progress to ' + nextLabel;

    const pct = Math.min(100, Math.round((pts / nextGoal) * 100));
    document.getElementById('progressBar').style.width = pct + '%';
    document.getElementById('progressPct').textContent = pct + '%';

    // Highlight current tier row
    ['bronze','silver','gold','platinum'].forEach(t => {
      const el = document.getElementById('tier-' + t);
      if (el) el.classList.remove('current-tier');
    });
    const curEl = document.getElementById('tier-' + tier.toLowerCase());
    if (curEl) curEl.classList.add('current-tier');

    // Warning dots in panel
    for (let i = 1; i <= 3; i++) {
      const d = document.getElementById('pw' + i);
      if (d) d.classList.toggle('active', i <= warns);
    }

    document.getElementById('rewardOverlay').classList.add('open');
  }

  function closeRewardPanel() {
    document.getElementById('rewardOverlay').classList.remove('open');
  }

  function closeRewardOnBg(e) {
    if (e.target === document.getElementById('rewardOverlay')) closeRewardPanel();
  }

  // Init badge on load
  renderRewardBadge();
