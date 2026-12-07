/* =========================================================
   XIMANTA — application logic
   The site is fully readable without this file. JavaScript
   adds the 3D artifact, motion, dialogs and live GitHub data.
   ========================================================= */

(() => {
  'use strict';

  /* ---------- 1. Utilities ---------- */
  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const lerp = (a, b, t) => a + (b - a) * t;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const debounce = (fn, delay = 150) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  };
  const safeSession = {
    get(key) {
      try { return sessionStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { sessionStorage.setItem(key, value); } catch { /* storage unavailable */ }
    }
  };

  const html = document.documentElement;
  const media = {
    reduce: window.matchMedia('(prefers-reduced-motion: reduce)'),
    fine: window.matchMedia('(hover: hover) and (pointer: fine)'),
    touch: window.matchMedia('(hover: none), (pointer: coarse)')
  };
  let reducedMotion = media.reduce.matches;
  const hasFinePointer = media.fine.matches;
  const isTouch = media.touch.matches;

  const hasGsap = typeof window.gsap !== 'undefined';
  const hasScrollTrigger = hasGsap && typeof window.ScrollTrigger !== 'undefined';
  const hasFlip = hasGsap && typeof window.Flip !== 'undefined';

  if (hasScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    if (hasFlip) gsap.registerPlugin(Flip);
  }

  window.__ximantaIntroDone = false;
  window.__ximantaScene = { section: 'hero', explode: 0 };

  /* ---------- 2. Theme ---------- */
  const THEME_KEY = 'ximanta:theme';

  function readTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  }

  function applyTheme(theme) {
    const next = theme === 'light' ? 'light' : 'dark';
    html.dataset.theme = next;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'light' ? '#f1eee6' : '#0a0a0b');

    $$('[data-theme-toggle]').forEach((button) => {
      button.setAttribute('aria-label', next === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
      button.setAttribute('aria-pressed', String(next === 'light'));
    });

    try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
    document.dispatchEvent(new CustomEvent('ximanta:theme', { detail: { theme: next } }));
  }

  applyTheme(readTheme());

  $$('[data-theme-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      applyTheme(html.dataset.theme === 'light' ? 'dark' : 'light');
    });
  });

  /* ---------- 3. Year & Lucide ---------- */
  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  if (window.lucide) {
    try { window.lucide.createIcons(); } catch { /* icons are decorative */ }
  }

  /* ---------- 4. Project data ---------- */
  const projects = {
    xurify: {
      kicker: 'Featured · In progress',
      title: 'Xurify',
      body: [
        'Xurify is a music application I am building slowly and in the open. It is where I am working through playback, library structure and a visual language for sound.',
        'There is no public repository yet. When it is ready, it will appear on GitHub first. I am not going to pretend it has features or numbers that do not exist.'
      ],
      tags: ['Android', 'Audio', 'In progress'],
      links: []
    },
    daymark: {
      kicker: 'Android · Full stack',
      title: 'Daymark',
      body: [
        'Daymark is a lightweight, privacy-first journaling application for Android. Entries are captured across nine categories, stored locally in SQLite first, and optionally synced to a private GitHub repository through a dedicated Express backend.',
        'The backend uses a GitHub App to write dated Markdown files. Groq formats entries without changing facts. Sync is protected by a passcode and runs as a foreground service; the app remains usable offline and queues entries when the network is unavailable.',
        'The project is open source under the MIT License.'
      ],
      tags: ['Kotlin', 'SQLite', 'Node.js', 'Express', 'Groq', 'GitHub App'],
      links: [
        { label: 'GitHub repository', href: 'https://github.com/realximanta/daymark' }
      ]
    },
    fampay: {
      kicker: 'Full stack · Production architecture',
      title: 'FamPay Autopay',
      body: [
        'FamPay Autopay verifies FamApp UPI payments without a payment gateway, webhook or manual reconciliation. The current architecture is a Go backend plus a Cloudflare Worker.',
        'The backend handles Google OAuth, a dashboard, QR generation, verification, admin tools and API keys. The Worker listens for FamApp payment emails, validates SPF/DKIM/DMARC, extracts the amount and UTR, creates an HMAC signature and stores the record in Cloudflare KV.',
        'QR amounts include a tiny randomized paise offset so the exact amount becomes a unique fingerprint. The backend verifies the stored record, prevents replay and checks API-key validity. The repository replaces the older split verify-api and qr-api layout.'
      ],
      tags: ['Go', 'Cloudflare Workers', 'KV', 'OAuth', 'HMAC'],
      links: [
        { label: 'GitHub repository', href: 'https://github.com/realximanta/fampay-autopay' },
        { label: 'Live website', href: 'https://auto-payment.ximanta.xyz' }
      ]
    },
    pdfhelper: {
      kicker: 'Android · Privacy-first',
      title: 'PDF Helper',
      body: [
        'PDF Helper is a free, offline PDF toolbox for Android. Every operation runs entirely on the device. The app does not request the INTERNET permission, so it cannot upload files or phone home.',
        'Tools include merge, split, rotate, reorder, remove pages, images to PDF, text or Markdown to PDF, PDF to images, watermarks, page numbers and password protect or unlock. The stack is Kotlin 2.0, Jetpack Compose with Material 3, PDFBox-Android and PdfRenderer.',
        'Releases are built and signed in GitHub Actions. The app is not on the Play Store; signed APKs ship from GitHub Releases.'
      ],
      tags: ['Kotlin', 'Jetpack Compose', 'Material 3', 'PDFBox-Android', 'GitHub Actions'],
      links: [
        { label: 'GitHub repository', href: 'https://github.com/realximanta/PDF-helper' },
        { label: 'Live website', href: 'https://pdf-app.ximanta.xyz' }
      ]
    },
    jdsg: {
      kicker: 'Full stack · Internal',
      title: 'JDSG College Portal',
      body: [
        'A college portal for notices, student profiles and day-to-day information. The project combines a native Android app and a responsive web interface.',
        'A Go API and a Python scraper connect the clients to college information. The Android client is built with Kotlin and Jetpack Compose; Cloudflare supports deployment.',
        'There is no public repository for this project.'
      ],
      tags: ['Kotlin', 'Compose', 'Go', 'Python', 'Cloudflare'],
      links: []
    },
    daybell: {
      kicker: 'Android · Offline task manager',
      title: 'Daybell',
      body: [
        'Daybell is a calm, private and dependable task reminder for Android. It supports one-time and repeating alarms, advance alerts, snooze from the notification and local JSON backup and restore.',
        'The app is fully offline: no account, no cloud and no network requirement. It uses Room for tasks and reminders, DataStore for preferences, AlarmManager with exact alarms and a Material 3 Compose interface.',
        'Android auto-backup is explicitly disabled so tasks never leave the device. The project is MIT licensed.'
      ],
      tags: ['Kotlin', 'Jetpack Compose', 'Material 3', 'Room', 'DataStore', 'AlarmManager'],
      links: [
        { label: 'GitHub repository', href: 'https://github.com/realximanta/daybell' }
      ]
    },
    cfbot: {
      kicker: 'Developer tools · Automation',
      title: 'CF Telegram Bot',
      body: [
        'A long-polling Telegram bot for managing Cloudflare DNS records without opening the dashboard on mobile data. Inline buttons list domains, records are paginated, the proxy can be toggled and deletions require confirmation.',
        'The bot is locked to whitelisted Telegram chat IDs. A full DNS change uses under 1 KB compared with 2–5 MB on the web UI. It ships a /health endpoint for Render and UptimeRobot and runs on free tiers.',
        'Built with Python, the Cloudflare API and the Telegram Bot API.'
      ],
      tags: ['Python', 'Telegram Bot API', 'Cloudflare API', 'Render'],
      links: [
        { label: 'GitHub repository', href: 'https://github.com/realximanta/cf-telegram-bot' }
      ]
    },
    bannerforge: {
      kicker: 'Developer tools · PyPI package',
      title: 'BannerForge',
      body: [
        'BannerForge renders colorful terminal banners with automatic rendering and subtitle support. The simplest call is one line: banner("HELLO", "World").',
        'It supports explicit rendering for CI and tests, rendering to a string, left/right/center subtitle alignment and custom colors. It is distributed through PyPI and uses cfonts and Colorama.',
        'The project uses a custom attribution license: you can use, modify and redistribute it, but you must credit Himanta Bhuyan and link back to the repository.'
      ],
      tags: ['Python', 'PyPI', 'cfonts', 'Colorama'],
      links: [
        { label: 'GitHub repository', href: 'https://github.com/realximanta/bannerforge' },
        { label: 'PyPI package', href: 'https://pypi.org/project/bannerforge/' }
      ]
    },
    deepseek: {
      kicker: 'Developer tools · Backup utility',
      title: 'DeepSeek Backup',
      body: [
        'DeepSeek Backup archives every DeepSeek chat into an individual text file, with chat titles, per-message timestamps in 12-hour AM/PM format and chronological organization.',
        'The project started as a fragile Selenium scraper and evolved into a direct API tool. It uses DeepSeek’s own /api/v0/ endpoints at runtime — no browser automation, no DOM scraping and no selectors that break when the UI changes.',
        'A separate helper script grabs the token and cookies from Chrome. The repository documents the full six-iteration journey and the final message shape.'
      ],
      tags: ['Python', 'HTTP', 'Text archives', 'DevTools'],
      links: [
        { label: 'GitHub repository', href: 'https://github.com/realximanta/deepseek-backup' }
      ]
    },
    reelvault: {
      kicker: 'Android · Local media utility',
      title: 'ReelVault',
      body: [
        'ReelVault checks Instagram links and keeps local copies of videos you are allowed to save. It does not scrape Instagram HTML, impersonate the page or require an Instagram sign-in.',
        'The app needs no backend, direct network access or broad media or storage permission. It works with Android’s share sheet and file pickers, and saves to Movies/ReelVault on Android 10 or later.',
        'The current version removes scraping, remote thumbnails and login walls. It is built for Android 7.0 and above and includes privacy and terms documents in the repository.'
      ],
      tags: ['Kotlin', 'Android', 'MediaStore'],
      links: [
        { label: 'GitHub repository', href: 'https://github.com/realximanta/reelvault' }
      ]
    }
  };

  /* ---------- 5. Project dialog ---------- */
  const dialog = $('#project-dialog');
  let lastFocused = null;

  function openProject(id) {
    const data = projects[id];
    if (!data || !dialog) return;

    lastFocused = document.activeElement;

    $('#dialog-kicker').textContent = data.kicker;
    $('#dialog-title').textContent = data.title;

    const body = $('#dialog-body');
    body.replaceChildren();
    data.body.forEach((paragraph) => {
      const p = document.createElement('p');
      p.textContent = paragraph;
      body.appendChild(p);
    });

    const tagList = $('#dialog-tags');
    tagList.replaceChildren();
    data.tags.forEach((tag) => {
      const li = document.createElement('li');
      li.textContent = tag;
      tagList.appendChild(li);
    });

    const linkList = $('#dialog-links');
    linkList.replaceChildren();
    if (data.links.length === 0) {
      const note = document.createElement('p');
      note.className = 'dialog-note';
      note.textContent = id === 'xurify'
        ? 'No public repository yet. This project is still in progress.'
        : 'No public repository for this project.';
      linkList.appendChild(note);
    } else {
      data.links.forEach((link) => {
        const a = document.createElement('a');
        a.href = link.href;
        a.textContent = link.label;
        a.className = 'dialog-link';
        if (link.href.startsWith('http')) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        linkList.appendChild(a);
      });
    }

    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');

    document.body.classList.add('dialog-open');
    if (lenis) lenis.stop();

    const closeButton = $('#dialog-close');
    if (closeButton) closeButton.focus();
  }

  function closeDialog() {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  if (dialog) {
    dialog.addEventListener('close', () => {
      document.body.classList.remove('dialog-open');
      if (lenis) lenis.start();
      if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    });

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeDialog();
    });

    dialog.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const focusables = $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', dialog)
        .filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  const dialogClose = $('#dialog-close');
  if (dialogClose) dialogClose.addEventListener('click', closeDialog);

  $$('[data-project-open]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      openProject(button.dataset.projectOpen);
    });
  });

  $$('.project').forEach((row) => {
    row.addEventListener('click', (event) => {
      if (event.target.closest('a, button')) return;
      const button = row.querySelector('[data-project-open]');
      if (button) openProject(button.dataset.projectOpen);
    });
  });

  /* ---------- 6. Mobile menu ---------- */
  const menu = $('#mobile-menu');
  const menuToggle = $('#menu-toggle');
  let menuOpen = false;

  function openMenu() {
    if (!menu || !menuToggle || menuOpen) return;
    menuOpen = true;
    menu.hidden = false;
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Close menu');
    document.body.classList.add('menu-open');
    if (lenis) lenis.stop();
    requestAnimationFrame(() => menu.classList.add('is-open'));
    const firstLink = menu.querySelector('a, button');
    if (firstLink) firstLink.focus();
  }

  function closeMenu() {
    if (!menu || !menuToggle || !menuOpen) return;
    menuOpen = false;
    menu.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open menu');
    document.body.classList.remove('menu-open');
    if (lenis) lenis.start();
    window.setTimeout(() => {
      if (!menuOpen) menu.hidden = true;
    }, reducedMotion ? 0 : 420);
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      if (menuOpen) closeMenu();
      else openMenu();
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (menuOpen) closeMenu();
    }
  });

  if (menu) {
    menu.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const focusables = $$('a[href], button:not([disabled])', menu);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  /* ---------- 7. Smooth scrolling & anchors ---------- */
  let lenis = null;

  function initLenis() {
    if (reducedMotion || !window.Lenis) return;

    lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.1
    });

    if (hasGsap && hasScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (link.classList.contains('skip-link')) return;
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = $(href);
      if (!target) return;

      event.preventDefault();
      closeMenu();

      if (lenis) {
        lenis.scrollTo(target, { offset: -70 });
      } else {
        target.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start'
        });
      }
    });
  });

  /* ---------- 8. Scroll progress & active navigation ---------- */
  const progressBar = $('#scroll-progress-bar');

  function updateScrollProgress() {
    if (!progressBar) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
    progressBar.style.transform = `scaleX(${progress})`;
  }

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  updateScrollProgress();

  const navLinks = $$('.nav-link');
  const observedSections = $$('main section[id]');

  if ('IntersectionObserver' in window && observedSections.length) {
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const isActive = link.getAttribute('href') === `#${entry.target.id}`;
          link.classList.toggle('is-active', isActive);
          if (isActive) link.setAttribute('aria-current', 'page');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-42% 0px -54% 0px', threshold: 0 });

    observedSections.forEach((section) => navObserver.observe(section));
  }

  /* ---------- 9. Copy email ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        const ok = document.execCommand('copy');
        textarea.remove();
        if (ok) resolve();
        else reject(new Error('Copy command failed'));
      } catch (error) {
        textarea.remove();
        reject(error);
      }
    });
  }

  $$('[data-copy-email]').forEach((button) => {
    button.addEventListener('click', async () => {
      const email = button.dataset.copyEmail || 'realximanta@gmail.com';
      const status = $('#copy-status');
      const label = button.querySelector('[data-copy-label]');
      try {
        await copyText(email);
        button.classList.add('is-copied');
        if (label) label.textContent = 'Copied';
        if (status) status.textContent = 'Email copied to clipboard.';
        window.setTimeout(() => {
          button.classList.remove('is-copied');
          if (label) label.textContent = 'Copy';
          if (status) status.textContent = '';
        }, 2200);
      } catch {
        if (status) status.textContent = 'Copy failed. The email is realximanta@gmail.com.';
      }
    });
  });

  /* ---------- 10. Back to top ---------- */
  const backToTop = $('#back-to-top');
  if (backToTop) {
    backToTop.addEventListener('click', () => {
      if (lenis) lenis.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- 11. GitHub activity ---------- */
  const GITHUB_USER = 'realximanta';
  const GITHUB_API = `https://api.github.com/users/${GITHUB_USER}`;
  const GITHUB_REPOS = `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`;

  function setGitHubStatus(message) {
    const el = $('#github-status');
    if (el) el.textContent = message;
  }

  function renderStats(user, repos) {
    const container = $('#github-stats');
    if (!container) return;

    const totalStars = repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);
    const languageCounts = new Map();
    repos.filter((repo) => !repo.fork).forEach((repo) => {
      if (repo.language) languageCounts.set(repo.language, (languageCounts.get(repo.language) || 0) + 1);
    });
    const topLanguage = [...languageCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

    const stats = [
      { label: 'Public repositories', value: user.public_repos, note: 'on GitHub' },
      { label: 'Followers', value: user.followers, note: 'building in public' },
      { label: 'Stars across repos', value: totalStars, note: 'public repositories' },
      { label: 'Primary language', value: topLanguage, note: 'by repository count' }
    ];

    container.replaceChildren();
    stats.forEach((stat) => {
      const card = document.createElement('div');
      card.className = 'stat-card';

      const label = document.createElement('span');
      label.textContent = stat.label;

      const value = document.createElement('strong');
      value.textContent = String(stat.value);

      const note = document.createElement('small');
      note.textContent = stat.note;

      card.append(label, value, note);
      container.appendChild(card);
    });
  }

  function renderLanguages(repos) {
    const container = $('#language-bars');
    if (!container) return;

    const counts = new Map();
    repos.filter((repo) => !repo.fork).forEach((repo) => {
      if (repo.language) counts.set(repo.language, (counts.get(repo.language) || 0) + 1);
    });

    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    if (sorted.length === 0) {
      container.replaceChildren();
      const empty = document.createElement('p');
      empty.className = 'dialog-note';
      empty.textContent = 'No language data available.';
      container.appendChild(empty);
      return;
    }

    const total = sorted.reduce((sum, [, count]) => sum + count, 0);
    const shown = sorted.slice(0, 5);
    if (sorted.length > 5) {
      const other = sorted.slice(5).reduce((sum, [, count]) => sum + count, 0);
      shown.push(['Other', other]);
    }

    container.replaceChildren();
    shown.forEach(([language, count]) => {
      const row = document.createElement('div');
      row.className = 'language-row';

      const label = document.createElement('div');
      label.className = 'language-label';
      const name = document.createElement('span');
      name.textContent = language;
      const amount = document.createElement('span');
      amount.textContent = `${count} ${count === 1 ? 'repo' : 'repos'}`;
      label.append(name, amount);

      const track = document.createElement('div');
      track.className = 'language-track';
      const fill = document.createElement('div');
      fill.className = 'language-fill';
      fill.style.width = `${Math.round((count / total) * 100)}%`;
      track.appendChild(fill);

      row.append(label, track);
      container.appendChild(row);
    });
  }

  function renderRecentRepos(repos) {
    const container = $('#recent-repos');
    if (!container) return;

    const recent = repos
      .filter((repo) => !repo.fork)
      .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
      .slice(0, 6);

    if (recent.length === 0) {
      container.replaceChildren();
      const li = document.createElement('li');
      const p = document.createElement('p');
      p.className = 'dialog-note';
      p.textContent = 'No public repositories found.';
      li.appendChild(p);
      container.appendChild(li);
      return;
    }

    container.replaceChildren();
    recent.forEach((repo) => {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'repo-link';
      link.href = repo.html_url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';

      const name = document.createElement('span');
      name.className = 'repo-name';
      name.textContent = repo.name;

      const meta = document.createElement('span');
      meta.className = 'repo-meta';
      meta.textContent = `${repo.language || '—'} · ★ ${repo.stargazers_count || 0}`;

      const desc = document.createElement('span');
      desc.className = 'repo-desc';
      desc.textContent = repo.description || 'No description provided.';

      link.append(name, meta, desc);
      li.appendChild(link);
      container.appendChild(li);
    });
  }

  function showGitHubError(message) {
    const stats = $('#github-stats');
    if (stats) {
      stats.replaceChildren();
      const card = document.createElement('div');
      card.className = 'stat-card';
      const label = document.createElement('span');
      label.textContent = 'GitHub';
      const value = document.createElement('strong');
      value.textContent = 'Unavailable';
      const note = document.createElement('small');
      note.textContent = 'Try the profile directly';
      card.append(label, value, note);
      stats.appendChild(card);
    }

    const languages = $('#language-bars');
    if (languages) languages.replaceChildren();

    const recent = $('#recent-repos');
    if (recent) {
      recent.replaceChildren();
      const li = document.createElement('li');
      const p = document.createElement('p');
      p.className = 'dialog-note';
      p.textContent = 'Live GitHub data could not be loaded right now.';
      li.appendChild(p);
      recent.appendChild(li);
    }

    setGitHubStatus(message);
  }

  async function initGitHub() {
    if (!GITHUB_API) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 9000);

    try {
      const [userResponse, reposResponse] = await Promise.all([
        fetch(GITHUB_API, { signal: controller.signal, headers: { Accept: 'application/vnd.github+json' } }),
        fetch(GITHUB_REPOS, { signal: controller.signal, headers: { Accept: 'application/vnd.github+json' } })
      ]);

      window.clearTimeout(timeout);

      if (userResponse.status === 403 || reposResponse.status === 403) {
        showGitHubError('GitHub API rate limit reached. The profile is still available on GitHub.');
        return;
      }

      if (!userResponse.ok || !reposResponse.ok) {
        throw new Error(`GitHub responded with ${userResponse.status} / ${reposResponse.status}`);
      }

      const user = await userResponse.json();
      const repos = await reposResponse.json();

      renderStats(user, repos);
      renderLanguages(repos);
      renderRecentRepos(repos);
      setGitHubStatus('Updated from the public GitHub API just now.');
    } catch (error) {
      window.clearTimeout(timeout);
      if (error.name === 'AbortError') {
        showGitHubError('GitHub took too long to respond. The profile is still available on GitHub.');
      } else {
        showGitHubError('GitHub data is unavailable right now. The profile is still available on GitHub.');
      }
    }
  }

  /* ---------- 12. Intro sequence ---------- */
  const loader = $('#loader');
  const loaderPercent = $('#loader-percent');
  const loaderProgress = $('#loader-progress');
  const introWordmark = $('#intro-wordmark');
  const introSkip = $('#intro-skip');

  let progressValue = 0;
  let introTimeline = null;
  let experienceStarted = false;

  function setProgress(value) {
    progressValue = Math.max(progressValue, value);
    const percent = Math.round(clamp(progressValue, 0, 1) * 100);
    if (loaderPercent) loaderPercent.textContent = String(percent).padStart(2, '0');
    if (loaderProgress) loaderProgress.style.transform = `scaleX(${percent / 100})`;
  }

  function markIntroDone() {
    window.__ximantaIntroDone = true;
    document.body.classList.add('intro-done');
    safeSession.set('ximanta:visited', '1');
  }

  function hideIntroImmediate() {
    markIntroDone();
    if (loader) loader.hidden = true;
    if (introWordmark) introWordmark.hidden = true;
  }

  function startExperience() {
    if (experienceStarted) return;
    experienceStarted = true;
    initLenis();
    initReveals();
    initSplitText();
    initSceneScroll();
    initMagnetic();
    initCursor();
    initProjectHovers();
  }

  function playIntro() {
    if (!loader || !introWordmark) {
      hideIntroImmediate();
      startExperience();
      return;
    }

    if (!hasGsap || reducedMotion) {
      hideIntroImmediate();
      startExperience();
      window.__ximantaArtifact?.reveal();
      return;
    }

    const chars = $$('.intro-mark span', introWordmark);
    introTimeline = gsap.timeline({ defaults: { ease: 'power3.inOut' } });

    introTimeline
      .to(loader, {
        opacity: 0,
        duration: 0.35,
        onComplete: () => { loader.hidden = true; }
      })
      .fromTo(chars,
        { yPercent: 120, opacity: 0 },
        { yPercent: 0, opacity: 1, stagger: 0.045, duration: 0.65 },
        '-=0.1'
      )
      .fromTo('.intro-sub',
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.35 },
        '-=0.25'
      )
      .to({}, { duration: 0.5 })
      .to(introWordmark, { opacity: 0, scale: 1.03, duration: 0.45 })
      .add(() => {
        introWordmark.hidden = true;
        hideIntroImmediate();
        startExperience();
        window.__ximantaArtifact?.reveal();
      });
  }

  function skipIntro() {
    if (introTimeline) introTimeline.kill();
    hideIntroImmediate();
    startExperience();
    window.__ximantaArtifact?.reveal();
  }

  if (introSkip) introSkip.addEventListener('click', skipIntro);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !window.__ximantaIntroDone) skipIntro();
  });

  /* ---------- 13. Reveals & typography ---------- */
  function initReveals() {
    if (!hasGsap || !hasScrollTrigger || reducedMotion) return;

    const elements = $$('[data-reveal]');
    if (elements.length === 0) return;

    elements.forEach((el) => gsap.set(el, { opacity: 0, y: 28 }));

    ScrollTrigger.batch(elements, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.85,
          stagger: 0.08,
          ease: 'power3.out',
          overwrite: true
        });
      }
    });

    // Safety net: if ScrollTrigger never fires, reveal content anyway.
    window.setTimeout(() => {
      elements.forEach((el) => {
        if (window.getComputedStyle(el).opacity === '0') {
          gsap.to(el, { opacity: 1, y: 0, duration: 0.6, overwrite: true });
        }
      });
    }, 4800);
  }

  function initSplitText() {
    if (!hasGsap || !hasScrollTrigger || reducedMotion || !window.SplitType) return;

    $$('.split').forEach((el) => {
      if (el.dataset.splitDone === 'true') return;
      const text = el.textContent.trim();
      if (!text) return;

      el.setAttribute('aria-label', text);
      const split = new SplitType(el, { types: 'words,chars' });
      split.chars.forEach((char) => char.setAttribute('aria-hidden', 'true'));

      gsap.set(split.chars, { yPercent: 115, opacity: 0 });

      ScrollTrigger.create({
        trigger: el,
        start: 'top 94%',
        once: true,
        onEnter: () => {
          gsap.to(split.chars, {
            yPercent: 0,
            opacity: 1,
            duration: 0.8,
            stagger: 0.018,
            ease: 'power3.out',
            overwrite: true
          });
        }
      });

      // Safety net for elements already above the trigger zone.
      window.setTimeout(() => {
        gsap.to(split.chars, {
          yPercent: 0,
          opacity: 1,
          duration: 0.5,
          stagger: 0.01,
          overwrite: true
        });
      }, 4200);

      el.dataset.splitDone = 'true';
    });
  }

  /* ---------- 14. Magnetic buttons ---------- */
  function initMagnetic() {
    if (!hasFinePointer || reducedMotion) return;

    $$('[data-magnetic]').forEach((el) => {
      const strength = 16;

      el.addEventListener('pointermove', (event) => {
        const rect = el.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;
        const offsetX = (x / rect.width) * strength;
        const offsetY = (y / rect.height) * strength;

        if (hasGsap) {
          gsap.to(el, { x: offsetX, y: offsetY, duration: 0.35, ease: 'power2.out', overwrite: true });
        } else {
          el.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
        }
      });

      el.addEventListener('pointerleave', () => {
        if (hasGsap) {
          gsap.to(el, { x: 0, y: 0, duration: 0.45, ease: 'elastic.out(1, 0.6)', overwrite: true });
        } else {
          el.style.transform = '';
        }
      });
    });
  }

  /* ---------- 15. Cursor ---------- */
  function initCursor() {
    if (!hasFinePointer || reducedMotion) return;

    const cursor = $('#cursor');
    if (!cursor) return;

    const dot = cursor.querySelector('.cursor-dot');
    const ring = cursor.querySelector('.cursor-ring');
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;

    window.addEventListener('pointermove', (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (dot) dot.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;
    }, { passive: true });

    function loop() {
      ringX = lerp(ringX, mouseX, 0.16);
      ringY = lerp(ringY, mouseY, 0.16);
      if (ring) ring.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);

    document.addEventListener('pointerover', (event) => {
      if (!ring) return;
      if (event.target.closest('a, button, [data-magnetic]')) ring.classList.add('is-active');
      else ring.classList.remove('is-active');
    });
  }

  /* ---------- 16. Project hover direction ---------- */
  function initProjectHovers() {
    if (!hasFinePointer || reducedMotion) return;

    $$('.project').forEach((row) => {
      const visual = row.querySelector('.project-visual');
      if (!visual) return;

      row.addEventListener('pointerenter', (event) => {
        const rect = row.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const fromX = x < rect.width / 2 ? -1 : 1;
        const fromY = y < rect.height / 2 ? -1 : 1;

        if (hasGsap) {
          gsap.fromTo(visual,
            { x: 34 * fromX, y: 18 * fromY, opacity: 0 },
            { x: 0, y: 0, opacity: 0.9, duration: 0.55, ease: 'power3.out', overwrite: true }
          );
        }
      });

      row.addEventListener('pointerleave', () => {
        if (hasGsap) {
          gsap.to(visual, { opacity: 0, duration: 0.35, ease: 'power2.out', overwrite: true });
        }
      });
    });
  }

  /* ---------- 17. Scroll-linked scene sections ---------- */
  function initSceneScroll() {
    const scene = window.__ximantaScene;
    if (!scene) return;

    if (hasScrollTrigger) {
      $$('main section[id]').forEach((section) => {
        ScrollTrigger.create({
          trigger: section,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => { scene.section = section.id; },
          onEnterBack: () => { scene.section = section.id; }
        });
      });

      const work = $('#work');
      if (work) {
        ScrollTrigger.create({
          trigger: work,
          start: 'top 80%',
          end: 'bottom 20%',
          scrub: true,
          onUpdate: (self) => { scene.explode = self.progress; }
        });
      }
      return;
    }

    // Fallback when ScrollTrigger is unavailable.
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) scene.section = entry.target.id;
        });
      }, { rootMargin: '-42% 0px -54% 0px', threshold: 0 });
      $$('main section[id]').forEach((section) => observer.observe(section));
    }

    window.addEventListener('scroll', () => {
      const work = $('#work');
      if (!work) return;
      const rect = work.getBoundingClientRect();
      const total = rect.height + window.innerHeight;
      scene.explode = clamp((window.innerHeight * 0.8 - rect.top) / total, 0, 1);
    }, { passive: true });
  }

  /* ---------- 18. Three.js artifact ---------- */
  function supportsWebGL() {
    try {
      const canvas = document.createElement('canvas');
      return Boolean(
        window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
      );
    } catch {
      return false;
    }
  }

  function showArtifactFallback() {
    const canvas = $('#artifact-canvas');
    const fallback = $('#artifact-fallback');
    if (canvas) canvas.style.display = 'none';
    if (fallback) fallback.hidden = false;
  }

  async function initArtifact() {
    const canvas = $('#artifact-canvas');
    if (!canvas) return;

    if (!supportsWebGL()) {
      showArtifactFallback();
      return;
    }

    let THREE;
    let RoomEnvironment;
    let EffectComposer;
    let RenderPass;
    let UnrealBloomPass;
    let OutputPass;

    try {
      THREE = await import('three');
      ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
      ({ EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js'));
      ({ RenderPass } = await import('three/addons/postprocessing/RenderPass.js'));
      ({ UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js'));
      ({ OutputPass } = await import('three/addons/postprocessing/OutputPass.js'));
    } catch {
      showArtifactFallback();
      return;
    }

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);
      camera.position.set(0, 0, 12.5);

      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isTouch,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouch ? 1.5 : 1.85));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.shadowMap.enabled = !isTouch;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const pmrem = new THREE.PMREMGenerator(renderer);
      const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = environment;

      let composer = null;
      let bloomPass = null;

      if (!isTouch) {
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(window.innerWidth, window.innerHeight),
          0.55,
          0.35,
          0.86
        );
        composer.addPass(bloomPass);
        composer.addPass(new OutputPass());
      }

      const currentTheme = html.dataset.theme;
      scene.background = new THREE.Color(currentTheme === 'light' ? 0xf1eee6 : 0x0a0a0b);

      // Lighting
      const hemisphere = new THREE.HemisphereLight(0xffffff, 0x1a1d18, 0.75);
      scene.add(hemisphere);

      const keyLight = new THREE.DirectionalLight(0xfff1dc, 3.1);
      keyLight.position.set(5, 8, 6);
      keyLight.castShadow = !isTouch;
      if (!isTouch) {
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 20;
        keyLight.shadow.camera.left = -5;
        keyLight.shadow.camera.right = 5;
        keyLight.shadow.camera.top = 5;
        keyLight.shadow.camera.bottom = -5;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x9fc4ff, 2.0);
      rimLight.position.set(-6, -3, 4);
      scene.add(rimLight);

      const accentLight = new THREE.PointLight(0xc8ff4d, 6, 6, 2);
      accentLight.position.set(0, 0, 0);
      scene.add(accentLight);

      // Materials
      const metal = new THREE.MeshPhysicalMaterial({
        color: 0x9aa0a8,
        metalness: 1,
        roughness: 0.24,
        envMapIntensity: 1.45,
        clearcoat: 0.4,
        clearcoatRoughness: 0.3
      });

      const darkMetal = new THREE.MeshStandardMaterial({
        color: 0x2b2e34,
        metalness: 0.95,
        roughness: 0.34
      });

      const accentMaterial = new THREE.MeshStandardMaterial({
        color: 0x1a1d18,
        emissive: 0xc8ff4d,
        emissiveIntensity: 2.2,
        metalness: 0.55,
        roughness: 0.32
      });

      const paleMetal = new THREE.MeshStandardMaterial({
        color: 0xf1eee6,
        metalness: 0.7,
        roughness: 0.36
      });

      function mesh(geometry, material, options = {}) {
        const m = new THREE.Mesh(geometry, material);
        m.castShadow = options.cast !== false && !isTouch;
        m.receiveShadow = options.receive !== false && !isTouch;
        return m;
      }

      // Hierarchy: root (scroll rotation) -> tilt (pointer) -> spin (auto rotation)
      const artifactRoot = new THREE.Group();
      const tilt = new THREE.Group();
      const spin = new THREE.Group();
      artifactRoot.add(tilt);
      tilt.add(spin);
      scene.add(artifactRoot);

      const parts = [];
      const rings = [];
      const gears = [];
      const pistons = [];
      const shards = [];

      function registerPart(object, explodeOffset) {
        object.userData.home = object.position.clone();
        object.userData.exploded = object.position.clone().add(explodeOffset);
        parts.push(object);
        return object;
      }

      // Central core
      const core = mesh(new THREE.IcosahedronGeometry(0.95, 1), darkMetal);
      spin.add(core);

      const coreInner = mesh(new THREE.IcosahedronGeometry(0.52, 2), accentMaterial);
      spin.add(coreInner);

      const coreEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(core.geometry),
        new THREE.LineBasicMaterial({ color: 0xc8ff4d, transparent: true, opacity: 0.36 })
      );
      core.add(coreEdges);

      // Orbital rings
      for (let i = 0; i < 3; i += 1) {
        const ring = mesh(
          new THREE.TorusGeometry(1.28 + i * 0.16, 0.028, 8, 64),
          i === 1 ? accentMaterial : metal
        );
        ring.rotation.x = Math.PI / 2 + i * 0.5;
        ring.rotation.y = i * 0.7;
        ring.userData.speed = 0.14 + i * 0.07;
        spin.add(ring);
        rings.push(ring);
      }

      // Armor petals
      for (let i = 0; i < 6; i += 1) {
        const angle = (i / 6) * Math.PI * 2;
        const geometry = new THREE.CylinderGeometry(
          1.42, 1.42, 0.78, 24, 1, true,
          angle, Math.PI / 3 - 0.12
        );
        const petal = mesh(geometry, darkMetal);
        petal.material.side = THREE.DoubleSide;
        const outward = new THREE.Vector3(Math.cos(angle) * 0.9, 0, Math.sin(angle) * 0.9);
        registerPart(petal, outward);
        spin.add(petal);
      }

      // Memory blades
      for (let i = 0; i < 5; i += 1) {
        const blade = mesh(
          new THREE.BoxGeometry(1.5 - i * 0.08, 0.055, 0.9),
          i % 2 === 0 ? metal : paleMetal
        );
        blade.position.y = -0.5 + i * 0.25;
        blade.rotation.y = i * 0.12;
        registerPart(blade, new THREE.Vector3(0, 0.35 + i * 0.16, 0));
        spin.add(blade);
      }

      // Circuit plates
      for (let i = 0; i < 4; i += 1) {
        const group = new THREE.Group();
        const plate = mesh(new THREE.BoxGeometry(0.72, 0.9, 0.035), darkMetal);
        group.add(plate);

        for (let j = 0; j < 5; j += 1) {
          const trace = mesh(
            new THREE.BoxGeometry(0.035, 0.12 + Math.random() * 0.32, 0.01),
            accentMaterial,
            { cast: false }
          );
          trace.position.set(-0.22 + j * 0.11, -0.2 + Math.random() * 0.3, 0.03);
          group.add(trace);
        }

        const angle = (i / 4) * Math.PI * 2 + 0.3;
        group.position.set(Math.cos(angle) * 1.05, 0.1, Math.sin(angle) * 1.05);
        group.lookAt(0, 0, 0);
        registerPart(group, new THREE.Vector3(Math.cos(angle) * 0.8, 0.2, Math.sin(angle) * 0.8));
        spin.add(group);
      }

      // Pistons
      for (let i = 0; i < 4; i += 1) {
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const piston = new THREE.Group();

        const housing = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.9, 12), darkMetal);
        piston.add(housing);

        const rod = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 8), accentMaterial);
        rod.position.y = 0.25;
        piston.add(rod);

        piston.position.set(Math.cos(angle) * 1.7, Math.sin(angle) * 0.4, Math.sin(angle) * 1.7);
        const direction = piston.position.clone().normalize();
        piston.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);

        registerPart(piston, direction.clone().multiplyScalar(0.9));
        spin.add(piston);
        pistons.push({ rod, base: rod.position.y, phase: i * 1.7 });
      }

      // Gears
      function makeGear(teeth, radius, thickness, material) {
        const group = new THREE.Group();
        const ring = mesh(new THREE.TorusGeometry(radius, thickness, 8, 32), material);
        group.add(ring);

        const toothGeometry = new THREE.BoxGeometry(0.08, thickness * 2.2, 0.12);
        for (let i = 0; i < teeth; i += 1) {
          const angle = (i / teeth) * Math.PI * 2;
          const tooth = mesh(toothGeometry, material, { cast: false });
          tooth.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
          tooth.rotation.z = angle;
          group.add(tooth);
        }
        return group;
      }

      const gearOne = makeGear(12, 0.55, 0.05, metal);
      gearOne.position.set(0.55, 0.55, 0.15);
      gearOne.rotation.x = Math.PI / 2;
      spin.add(gearOne);
      gears.push({ object: gearOne, speed: 0.35 });

      const gearTwo = makeGear(9, 0.4, 0.05, accentMaterial);
      gearTwo.position.set(-0.55, -0.45, -0.2);
      gearTwo.rotation.x = Math.PI / 2;
      spin.add(gearTwo);
      gears.push({ object: gearTwo, speed: -0.5 });

      // Central data column
      const column = mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.4, 12), paleMetal);
      spin.add(column);

      for (let i = 0; i < 7; i += 1) {
        const band = mesh(new THREE.TorusGeometry(0.17, 0.015, 6, 24), accentMaterial, { cast: false });
        band.rotation.x = Math.PI / 2;
        band.position.y = -1.0 + i * 0.33;
        spin.add(band);
      }

      // Floating shards
      for (let i = 0; i < 28; i += 1) {
        const geometry = i % 3 === 0
          ? new THREE.TetrahedronGeometry(0.07)
          : new THREE.OctahedronGeometry(0.06);
        const material = i % 5 === 0 ? accentMaterial : metal;
        const shard = mesh(geometry, material, { cast: false });

        const radius = 2.0 + Math.random() * 1.1;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);

        shard.userData.orbit = {
          radius,
          theta,
          phi,
          speed: 0.05 + Math.random() * 0.08
        };
        shard.position.setFromSphericalCoords(radius, phi, theta);
        spin.add(shard);
        shards.push(shard);
      }

      // Shadow plane (desktop only)
      if (!isTouch) {
        const shadowPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(20, 20),
          new THREE.ShadowMaterial({ opacity: 0.22 })
        );
        shadowPlane.rotation.x = -Math.PI / 2;
        shadowPlane.position.y = -2.1;
        shadowPlane.receiveShadow = true;
        scene.add(shadowPlane);
      }

      // Scene targets
      const sceneSections = {
        hero: { cam: [0, 0.3, 7.6], look: [0, 0, 0], rotY: 0, rotX: 0 },
        work: { cam: [2.9, 1.3, 5.4], look: [0, 0, 0], rotY: 0.5, rotX: 0.15 },
        about: { cam: [-3.0, -0.9, 5.6], look: [0, 0, 0], rotY: -0.4, rotX: -0.1 },
        toolkit: { cam: [1.8, -2.3, 5.0], look: [0, -0.1, 0], rotY: 0.9, rotX: 0.3 },
        activity: { cam: [-2.0, 2.4, 5.8], look: [0, 0.1, 0], rotY: -0.7, rotX: -0.2 },
        philosophy: { cam: [0.6, 1.8, 6.2], look: [0, 0, 0], rotY: 0.2, rotX: 0.1 },
        contact: { cam: [0, 0, 8.4], look: [0, 0, 0], rotY: 0, rotX: 0 }
      };

      const target = {
        cam: new THREE.Vector3(0, 0, 12.5),
        look: new THREE.Vector3(0, 0, 0),
        rotY: 0,
        rotX: 0
      };
      const lookCurrent = new THREE.Vector3(0, 0, 0);

      function setSection(name) {
        const section = sceneSections[name] || sceneSections.hero;
        const zOffset = isTouch ? 1.4 : 0;
        target.cam.set(section.cam[0], section.cam[1], section.cam[2] + zOffset);
        target.look.set(section.look[0], section.look[1], section.look[2]);
        target.rotY = section.rotY;
        target.rotX = section.rotX;
      }

      let introCamera = !window.__ximantaIntroDone;
      let lastSection = window.__ximantaScene?.section || 'hero';
      let workExplode = window.__ximantaScene?.explode || 0;
      let explodeCurrent = 0;
      let pointerX = 0;
      let pointerY = 0;

      if (isTouch) artifactRoot.scale.setScalar(0.86);

      function updateTheme(theme) {
        const light = theme === 'light';
        scene.background = new THREE.Color(light ? 0xf1eee6 : 0x0a0a0b);
        renderer.toneMappingExposure = light ? 1.05 : 1.15;
        if (bloomPass) bloomPass.strength = light ? 0.32 : 0.55;
        if (reducedMotion) renderFrame();
      }

      document.addEventListener('ximanta:theme', (event) => updateTheme(event.detail.theme));

      function renderFrame() {
        if (composer) composer.render();
        else renderer.render(scene, camera);
      }

      function animate() {
        const delta = Math.min(clock.getDelta(), 0.05);
        const damp = 1 - Math.pow(0.0015, delta);
        const elapsed = clock.elapsedTime;

        if (introCamera) {
          camera.position.lerp(new THREE.Vector3(0, 0, 12.5), damp);
          lookCurrent.lerp(new THREE.Vector3(0, 0, 0), damp);
        } else {
          camera.position.lerp(target.cam, damp);
          lookCurrent.lerp(target.look, damp);
        }
        camera.lookAt(lookCurrent);

        artifactRoot.rotation.y = lerp(artifactRoot.rotation.y, target.rotY, damp);
        artifactRoot.rotation.x = lerp(artifactRoot.rotation.x, target.rotX, damp);
        tilt.rotation.y = lerp(tilt.rotation.y, pointerX * 0.22, 0.08);
        tilt.rotation.x = lerp(tilt.rotation.x, pointerY * 0.16, 0.08);
        spin.rotation.y += delta * 0.12;

        rings.forEach((ring) => { ring.rotation.z += delta * ring.userData.speed; });
        gears.forEach((gear) => { gear.object.rotation.z += delta * gear.speed; });
        pistons.forEach((piston) => {
          piston.rod.position.y = piston.base + Math.sin(elapsed * 2.2 + piston.phase) * 0.16;
        });

        shards.forEach((shard) => {
          const orbit = shard.userData.orbit;
          orbit.theta += delta * orbit.speed;
          shard.position.setFromSphericalCoords(orbit.radius, orbit.phi, orbit.theta);
          shard.rotation.x += delta * 0.4;
          shard.rotation.y += delta * 0.3;
        });

        coreInner.material.emissiveIntensity = 1.8 + Math.sin(elapsed * 2.4) * 0.5;
        accentLight.intensity = 5 + Math.sin(elapsed * 2.0) * 1.5;

        const currentScene = window.__ximantaScene;
        if (currentScene) {
          if (currentScene.section !== lastSection) {
            lastSection = currentScene.section;
            setSection(lastSection);
          }
          workExplode = currentScene.explode;
        }

        const explodeTarget = workExplode * (isTouch ? 0.55 : 1);
        explodeCurrent = lerp(explodeCurrent, explodeTarget, damp);
        parts.forEach((part) => {
          part.position.lerpVectors(part.userData.home, part.userData.exploded, explodeCurrent);
        });

        renderFrame();
        requestAnimationFrame(animate);
      }

      function onPointerMove(event) {
        if (isTouch) return;
        pointerX = (event.clientX / window.innerWidth) * 2 - 1;
        pointerY = (event.clientY / window.innerHeight) * 2 - 1;
      }

      window.addEventListener('pointermove', onPointerMove, { passive: true });

      const onResize = debounce(() => {
        const width = window.innerWidth;
        const height = window.innerHeight;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
        if (composer) composer.setSize(width, height);
        if (reducedMotion) renderFrame();
      }, 150);

      window.addEventListener('resize', onResize);

      // Initial camera & section
      setSection(lastSection);
      if (window.__ximantaIntroDone) {
        introCamera = false;
      }

      updateTheme(html.dataset.theme);

      const clock = new THREE.Clock();
      renderFrame();

      window.__ximantaArtifact = {
        reveal() {
          introCamera = false;
          if (reducedMotion) {
            setSection(window.__ximantaScene?.section || 'hero');
            camera.position.copy(target.cam);
            lookCurrent.copy(target.look);
            camera.lookAt(lookCurrent);
            renderFrame();
          }
        },
        updateTheme
      };

      if (!reducedMotion) {
        requestAnimationFrame(animate);
      } else {
        setSection(window.__ximantaScene?.section || 'hero');
        camera.position.copy(target.cam);
        lookCurrent.copy(target.look);
        camera.lookAt(lookCurrent);
        renderFrame();
      }

      window.addEventListener('pagehide', () => {
        scene.traverse((object) => {
          if (object.geometry) object.geometry.dispose();
          if (object.material) {
            if (Array.isArray(object.material)) object.material.forEach((m) => m.dispose());
            else object.material.dispose();
          }
        });
        environment.dispose();
        pmrem.dispose();
        if (composer) composer.dispose();
        renderer.dispose();
      }, { once: true });
    } catch {
      showArtifactFallback();
    }
  }

  /* ---------- 19. Boot ---------- */
  const artifactPromise = initArtifact();

  artifactPromise.then(() => {
    if (window.__ximantaIntroDone) window.__ximantaArtifact?.reveal();
  });

  async function boot() {
    const returningVisitor = safeSession.get('ximanta:visited') === '1';

    if (returningVisitor || reducedMotion) {
      hideIntroImmediate();
      startExperience();
      artifactPromise.then(() => window.__ximantaArtifact?.reveal());
      return;
    }

    setProgress(0.08);

    const fontsTask = (document.fonts && document.fonts.ready
      ? document.fonts.ready
      : Promise.resolve()
    ).then(() => setProgress(0.32)).catch(() => setProgress(0.32));

    const loadTask = new Promise((resolve) => {
      if (document.readyState === 'complete') resolve();
      else window.addEventListener('load', resolve, { once: true });
    }).then(() => setProgress(0.62));

    const artifactTask = artifactPromise
      .then(() => setProgress(0.86))
      .catch(() => setProgress(0.86));

    await Promise.race([
      Promise.all([fontsTask, loadTask, artifactTask]),
      wait(3400)
    ]);

    setProgress(1);
    await wait(160);
    playIntro();
  }

  boot();
})();
