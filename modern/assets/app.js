/* ==========================================================================
   BILAS ACADEMY — Modern Study Hub Engine
   Zero-dependency Vanilla JS • Offline-first SWR • Bengali-first UX
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration & Constants
     ------------------------------------------------------------------------ */
  const SUBJECTS = [
    {
      id: 'bangla',
      name: 'বাংলা',
      shortName: 'বাংলা',
      subtitle: 'সাহিত্য ও ব্যাকরণ',
      color: '#059669',
      soft: 'rgba(5, 150, 105, 0.13)',
      icon: 'feather',
      csvUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQWvEMlB8yjZ96rWKGPmXIevhTjaFZ_SuLb_42IGHdRNAcljvveIJAPnSHlz13tu6wyr1X8D3lYUxJm/pub?gid=840059015&single=true&output=csv'
    },
    {
      id: 'english',
      name: 'English',
      shortName: 'English',
      subtitle: 'Grammar & Vocab',
      color: '#e11d48',
      soft: 'rgba(225, 29, 72, 0.12)',
      icon: 'bookOpen',
      csvUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQWvEMlB8yjZ96rWKGPmXIevhTjaFZ_SuLb_42IGHdRNAcljvveIJAPnSHlz13tu6wyr1X8D3lYUxJm/pub?gid=1921260160&single=true&output=csv'
    },
    {
      id: 'math',
      name: 'গণিত',
      shortName: 'গণিত',
      subtitle: 'শর্টকাট ও বেসিক',
      color: '#2563eb',
      soft: 'rgba(37, 99, 235, 0.12)',
      icon: 'calculator',
      csvUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQWvEMlB8yjZ96rWKGPmXIevhTjaFZ_SuLb_42IGHdRNAcljvveIJAPnSHlz13tu6wyr1X8D3lYUxJm/pub?gid=566628590&single=true&output=csv'
    },
    {
      id: 'gk',
      name: 'সাধারণ জ্ঞান',
      shortName: 'সা. জ্ঞান',
      subtitle: 'বাংলাদেশ ও আন্তর্জাতিক',
      color: '#d97706',
      soft: 'rgba(217, 119, 6, 0.13)',
      icon: 'globe',
      csvUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQWvEMlB8yjZ96rWKGPmXIevhTjaFZ_SuLb_42IGHdRNAcljvveIJAPnSHlz13tu6wyr1X8D3lYUxJm/pub?gid=570235809&single=true&output=csv'
    },
    {
      id: 'bcs',
      name: 'BCS প্রশ্ন ব্যাংক',
      shortName: 'BCS',
      subtitle: 'বিগত প্রশ্ন সমাধান',
      color: '#4f46e5',
      soft: 'rgba(79, 70, 229, 0.12)',
      icon: 'graduationCap',
      csvUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQWvEMlB8yjZ96rWKGPmXIevhTjaFZ_SuLb_42IGHdRNAcljvveIJAPnSHlz13tu6wyr1X8D3lYUxJm/pub?gid=78346882&single=true&output=csv'
    }
  ];

  const SUBJECT_MAP = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));

  // Backward-compatible localStorage keys
  const KEYS = {
    marks: 'bilas_academy_item_marks_v1',
    cachePrefix: 'bilas_academy_cache_',
    theme: 'bilas_academy_theme',
    lastRead: 'bilas_academy_last_read_v1',
    recent: 'bilas_academy_recent_v1',
    pwaDismissed: 'bilas_academy_pwa_dismissed'
  };

  const PAGES_ORIGIN_PREFIX = 'https://bbarmon26.github.io/Bilas-math_khata/';
  const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

  /* ------------------------------------------------------------------------
     2. Inline SVG Icon Registry (100% offline, instant render)
     ------------------------------------------------------------------------ */
  const ICONS = {
    feather: '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/>',
    bookOpen: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    calculator: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    graduationCap: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    clipboardCheck: '<rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    chevronRight: '<polyline points="9 18 15 12 9 6"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    playCircle: '<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    moreVertical: '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    zoomIn: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/>',
    zoomOut: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/>',
    rotateCcw: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    externalLink: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    wifiOff: '<line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>'
  };

  function svgIcon(name, cls = '') {
    const body = ICONS[name] || ICONS.fileText;
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  /* ------------------------------------------------------------------------
     3. Utility Helpers
     ------------------------------------------------------------------------ */
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toBnNum(val) {
    return String(val).replace(/\d/g, d => BN_DIGITS[Number(d)]);
  }

  function safeParseJSON(raw, fallback) {
    try {
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function loadStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? safeParseJSON(raw, fallback) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveStore(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch { /* quota or privacy mode */ }
  }

  function getGreeting() {
    const hr = new Date().getHours();
    if (hr >= 5 && hr < 12) return 'সুপ্রভাত';
    if (hr >= 12 && hr < 17) return 'শুভ দুপুর';
    if (hr >= 17 && hr < 20) return 'শুভ সন্ধ্যা';
    return 'শুভ রাত্রি';
  }

  function resolveStudyUrl(rawLink) {
    if (!rawLink) return '';
    const link = rawLink.trim();
    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (isLocal && link.startsWith(PAGES_ORIGIN_PREFIX)) {
      const prefix = location.pathname.includes('/modern/') ? '../' : './';
      return prefix + link.slice(PAGES_ORIGIN_PREFIX.length);
    }
    return link;
  }

  function getDriveFileId(url) {
    if (!url || !url.includes('drive.google.com')) return '';
    const match = url.match(/[-\w]{25,}/);
    return match ? match[0] : '';
  }

  function isInteractiveOrExternal(url) {
    if (!url) return false;
    const clean = url.trim();
    return (
      /\.html(\?|#|$)/i.test(clean) ||
      (clean.startsWith('http') &&
        !clean.includes('drive.google.com') &&
        !clean.includes('youtube.com') &&
        !clean.includes('youtu.be') &&
        !/\.(jpeg|jpg|gif|png|webp|pdf)(\?|#|$)/i.test(clean))
    );
  }

  function relativeTimeBn(ts) {
    if (!ts) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'এইমাত্র';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${toBnNum(diffMin)} মি. আগে`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${toBnNum(diffHr)} ঘ. আগে`;
    const diffDay = Math.floor(diffHr / 24);
    return `${toBnNum(diffDay)} দিন আগে`;
  }

  /* RFC-4180 Compliant CSV Parser */
  function parseCSV(text) {
    const clean = String(text || '').replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          field += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(field);
          field = '';
        } else if (ch === '\r' && next === '\n') {
          row.push(field);
          rows.push(row);
          row = [];
          field = '';
          i++;
        } else if (ch === '\n' || ch === '\r') {
          row.push(field);
          rows.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    if (rows.length < 2) return [];
    const headers = rows[0].map(h => h.trim());
    const result = [];

    for (let i = 1; i < rows.length; i++) {
      const cells = rows[i];
      if (cells.length < 2 || cells.every(c => !c.trim())) continue;
      const obj = {};
      headers.forEach((h, idx) => {
        if (!h) return;
        obj[h] = (cells[idx] ?? '').trim();
      });
      // Ensure required properties exist cleanly
      obj.Chapter = obj.Chapter || 'অন্যান্য';
      obj.Topic = obj.Topic || '';
      obj.Subtopic = obj.Subtopic || '';
      result.push(obj);
    }
    return result;
  }

  /* ------------------------------------------------------------------------
     4. Application State
     ------------------------------------------------------------------------ */
  const state = {
    view: 'home', // home | search | saved | subject | chapter | subtopic | viewer
    subjectId: null,
    chapterName: null,
    topicName: null,
    activeItem: null,

    // Filters
    localQuery: '',
    localFilter: 'all', // all | pending | done | star
    globalQuery: '',
    globalSubjectFilter: 'all',
    savedFilter: 'star', // star | done | hl-yellow | hl-green | hl-rose | hl-blue

    // Data store
    data: { bangla: [], english: [], math: [], gk: [], bcs: [] },
    loading: { bangla: false, english: false, math: false, gk: false, bcs: false },
    errors: {},
    marks: loadStore(KEYS.marks, {}),
    lastRead: loadStore(KEYS.lastRead, null),
    recent: loadStore(KEYS.recent, []),
    isSyncing: false,

    // Context sheet
    contextKey: null,
    contextTitle: '',
    sheetOpenedAt: 0,
    blockClickUntil: 0,

    // Lookup maps for safe click delegation (no fragile inline JSON in HTML)
    actionItems: [],

    // Fullscreen viewer
    fsRawLink: '',
    fsDriveId: '',
    fsMode: 'pdf',
    zoomScale: 1,
    panX: 0,
    panY: 0
  };

  /* ------------------------------------------------------------------------
     5. Marks & Progress Helpers (100% backward compatible)
     ------------------------------------------------------------------------ */
  function makeItemKey(subjectId, type, name) {
    return `${subjectId}__${type}__${name}`;
  }

  function makeNoteKey(item, subjectId) {
    const ch = item.Chapter || 'অন্যান্য';
    if (item.Subtopic) {
      return makeItemKey(subjectId, 'subtopic', `${ch}_${item.Topic}_${item.Subtopic}`);
    }
    return makeItemKey(subjectId, 'topic', `${ch}_${item.Topic}`);
  }

  function getMark(key) {
    if (state.marks[key]) return state.marks[key];
    // Fallback check for older keys that might have had trailing space
    const altKey = key + ' ';
    if (state.marks[altKey]) return state.marks[altKey];
    return { color: 'none', done: false, star: false };
  }

  function setMark(key, updater) {
    const current = { ...getMark(key) };
    updater(current);
    if (current.color === 'none' && !current.done && !current.star) {
      delete state.marks[key];
    } else {
      state.marks[key] = current;
    }
    saveStore(KEYS.marks, state.marks);
  }

  function getSubjectStats(subjectId) {
    const items = state.data[subjectId] || [];
    let done = 0;
    let starred = 0;
    items.forEach(item => {
      const m = getMark(makeNoteKey(item, subjectId));
      if (m.done) done++;
      if (m.star) starred++;
    });
    const total = items.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, starred, pct };
  }

  function getOverallStats() {
    let total = 0;
    let done = 0;
    let starred = 0;
    SUBJECTS.forEach(s => {
      const st = getSubjectStats(s.id);
      total += st.total;
      done += st.done;
      starred += st.starred;
    });
    // Include starred chapters/items that may not be leaf rows
    const markedStarKeys = Object.keys(state.marks).filter(k => state.marks[k]?.star).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, starred: Math.max(starred, markedStarKeys), pct };
  }

  function recordLastRead(item, subjectId) {
    const entry = {
      subjectId,
      item: { ...item },
      key: makeNoteKey(item, subjectId),
      timestamp: Date.now()
    };
    state.lastRead = entry;
    saveStore(KEYS.lastRead, entry);

    const nextRecent = [entry, ...state.recent.filter(r => r.key !== entry.key)].slice(0, 8);
    state.recent = nextRecent;
    saveStore(KEYS.recent, nextRecent);
  }

  /* ------------------------------------------------------------------------
     6. Theme & Toast
     ------------------------------------------------------------------------ */
  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(KEYS.theme); } catch {}
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'), false);
  }

  function applyTheme(theme, persist = true) {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0b1120' : '#0d9488');
    }
    const toggleBtn = document.getElementById('themeToggleBtn');
    if (toggleBtn) {
      toggleBtn.innerHTML = svgIcon(theme === 'dark' ? 'sun' : 'moon');
      toggleBtn.setAttribute('aria-label', theme === 'dark' ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন');
    }
    if (persist) {
      try { localStorage.setItem(KEYS.theme, theme); } catch {}
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
    showToast(next === 'dark' ? 'ডার্ক মোড চালু হয়েছে' : 'লাইট মোড চালু হয়েছে');
  }

  let toastTimer = null;
  function showToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ------------------------------------------------------------------------
     7. Data Fetching & SWR Caching
     ------------------------------------------------------------------------ */
  function hydrateFromCache() {
    SUBJECTS.forEach(s => {
      const cached = loadStore(KEYS.cachePrefix + s.id, null);
      if (Array.isArray(cached) && cached.length > 0) {
        state.data[s.id] = cached.map(row => ({
          ...row,
          Chapter: (row.Chapter || 'অন্যান্য').trim(),
          Topic: (row.Topic || '').trim(),
          Subtopic: (row.Subtopic || '').trim()
        }));
      }
    });
  }

  async function fetchSubject(subject, forceToast = false) {
    state.loading[subject.id] = true;
    delete state.errors[subject.id];
    try {
      const res = await fetch(`${subject.csvUrl}&_t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const parsed = parseCSV(text);
      if (parsed.length > 0) {
        const prevJson = JSON.stringify(state.data[subject.id]);
        const nextJson = JSON.stringify(parsed);
        state.data[subject.id] = parsed;
        saveStore(KEYS.cachePrefix + subject.id, parsed);
        if (prevJson !== nextJson) {
          return true; // changed
        }
      }
      return false;
    } catch (err) {
      state.errors[subject.id] = err.message || 'Network error';
      if (forceToast && state.data[subject.id].length === 0) {
        showToast('ইন্টারনেট কানেকশন চেক করুন');
      }
      return false;
    } finally {
      state.loading[subject.id] = false;
    }
  }

  async function syncAllSubjects(manual = false) {
    if (state.isSyncing) return;
    state.isSyncing = true;
    const syncBtn = document.getElementById('syncBtn');
    if (syncBtn) syncBtn.classList.add('is-spinning');

    const results = await Promise.all(SUBJECTS.map(s => fetchSubject(s, manual)));
    const anyChanged = results.some(Boolean);

    state.isSyncing = false;
    if (syncBtn) syncBtn.classList.remove('is-spinning');

    if (anyChanged || manual || state.view === 'home' || state.view === 'subject') {
      render();
    }
    if (manual) {
      const failedCount = Object.keys(state.errors).length;
      if (failedCount === SUBJECTS.length) {
        showToast('অফলাইন মোডে আছেন — সেভ করা নোট দেখাচ্ছে');
      } else {
        showToast('সব নোট আপডেট হয়েছে');
      }
    }
  }

  /* ------------------------------------------------------------------------
     8. Navigation & History
     ------------------------------------------------------------------------ */
  function navigate(nextState, push = true) {
    Object.assign(state, nextState);
    if (nextState.subjectId) {
      const sub = SUBJECT_MAP[nextState.subjectId];
      if (sub) {
        document.documentElement.style.setProperty('--subject-color', sub.color);
        document.documentElement.style.setProperty('--subject-soft', sub.soft);
      }
    } else {
      document.documentElement.style.setProperty('--subject-color', 'var(--accent)');
      document.documentElement.style.setProperty('--subject-soft', 'var(--accent-soft)');
    }

    if (push) {
      const histObj = {
        view: state.view,
        subjectId: state.subjectId,
        chapterName: state.chapterName,
        topicName: state.topicName
      };
      const hash = state.view === 'home'
        ? '#home'
        : state.subjectId
          ? `#${state.view}-${state.subjectId}`
          : `#${state.view}`;
      try { history.pushState(histObj, '', hash); } catch {}
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
    render();
  }

  function handleBack() {
    if (isSheetOpen()) {
      closeContextSheet();
      return;
    }
    if (isFullscreenOpen()) {
      closeFullscreen();
      return;
    }
    if (state.view === 'viewer') {
      if (state.topicName) {
        navigate({ view: 'subtopic', activeItem: null }, false);
      } else if (state.chapterName) {
        navigate({ view: 'chapter', activeItem: null }, false);
      } else {
        navigate({ view: 'subject', activeItem: null }, false);
      }
      return;
    }
    if (state.view === 'subtopic') {
      navigate({ view: 'chapter', topicName: null }, false);
      return;
    }
    if (state.view === 'chapter') {
      navigate({ view: 'subject', chapterName: null, localQuery: '' }, false);
      return;
    }
    if (state.view === 'subject' || state.view === 'search' || state.view === 'saved') {
      navigate({ view: 'home', subjectId: null, chapterName: null, topicName: null, localQuery: '', localFilter: 'all' }, false);
    }
  }

  /* ------------------------------------------------------------------------
     9. Topbar & Bottom Nav Chrome Sync
     ------------------------------------------------------------------------ */
  function updateChrome() {
    const backBtn = document.getElementById('topBackBtn');
    const brandMark = document.getElementById('topBrandMark');
    const titleEl = document.getElementById('topTitle');
    const subEl = document.getElementById('topSubtitle');

    const isRootTab = state.view === 'home' || state.view === 'search' || state.view === 'saved';
    document.body.classList.toggle('is-bookshelf-home', state.view === 'home');

    if (isRootTab) {
      backBtn.classList.add('hidden');
      brandMark.classList.remove('hidden');
      if (state.view === 'home') {
        titleEl.textContent = 'BILAS ACADEMY';
        subEl.textContent = 'স্মার্ট পড়াশোনা হাব';
      } else if (state.view === 'search') {
        titleEl.textContent = 'গ্লোবাল সার্চ';
        subEl.textContent = 'সব বিষয়ের নোট খুঁজুন';
      } else {
        titleEl.textContent = 'সংরক্ষিত নোট';
        subEl.textContent = 'গুরুত্বপূর্ণ, সম্পন্ন ও হাইলাইট';
      }
    } else {
      backBtn.classList.remove('hidden');
      brandMark.classList.add('hidden');
      const sub = SUBJECT_MAP[state.subjectId];
      if (state.view === 'subject' && sub) {
        titleEl.textContent = sub.name;
        subEl.textContent = sub.subtitle;
      } else if (state.view === 'chapter') {
        titleEl.textContent = state.chapterName || 'অধ্যায়';
        subEl.textContent = sub ? sub.name : '';
      } else if (state.view === 'subtopic') {
        titleEl.textContent = state.topicName || 'টপিক';
        subEl.textContent = `${sub ? sub.shortName + ' ▸ ' : ''}${state.chapterName || ''}`;
      } else if (state.view === 'viewer' && state.activeItem) {
        titleEl.textContent = state.activeItem.Subtopic || state.activeItem.Topic || 'নোট';
        subEl.textContent = sub ? sub.name : 'নোট ভিউয়ার';
      }
    }

    // Highlight active bottom tab
    document.querySelectorAll('.nav-tab[data-tab]').forEach(btn => {
      const tab = btn.getAttribute('data-tab');
      const isActive =
        (tab === 'home' && (state.view === 'home' || state.view === 'subject' || state.view === 'chapter' || state.view === 'subtopic' || state.view === 'viewer')) ||
        (tab === 'search' && state.view === 'search') ||
        (tab === 'saved' && state.view === 'saved');
      btn.classList.toggle('active', isActive);
    });
  }

  /* ------------------------------------------------------------------------
     10. Rendering Helpers & Views
     ------------------------------------------------------------------------ */
  function registerActionItem(itemObj) {
    const idx = state.actionItems.length;
    state.actionItems.push(itemObj);
    return idx;
  }

  function getBadgePills(item) {
    const pills = [];
    const link = (item.ImageLink || '').trim();
    if (link) {
      if (isInteractiveOrExternal(link)) {
        pills.push(`<span class="meta-pill is-html">ইন্টারেক্টিভ</span>`);
      } else if (link.includes('drive.google.com') || /\.pdf(\?|#|$)/i.test(link)) {
        pills.push(`<span class="meta-pill is-pdf">PDF</span>`);
      }
    }
    if (item.Video_Link && item.Video_Link.startsWith('http')) {
      pills.push(`<span class="meta-pill is-video">ভিডিও</span>`);
    }
    return pills.join('');
  }

  function renderItemCard({ idx, key, title, subtitle, metaHtml, iconName, colorOverride }) {
    const mark = getMark(key);
    const classes = ['item-card'];
    if (mark.color && mark.color !== 'none') classes.push(mark.color);
    if (mark.done) classes.push('is-completed');

    const iconStyle = colorOverride ? `style="color:${colorOverride}"` : '';
    const statusParts = [];
    if (mark.star) statusParts.push(`<span class="status-star" aria-label="গুরুত্বপূর্ণ">⭐</span>`);
    if (mark.done) statusParts.push(`<span class="meta-pill is-done">✓</span>`);

    return `
      <div class="${classes.join(' ')}" data-idx="${idx}" data-item-key="${escapeHtml(key)}" data-item-title="${escapeHtml(title)}" role="button" tabindex="0">
        <div class="item-leading" ${iconStyle}>${svgIcon(iconName || 'fileText')}</div>
        <div class="item-content">
          <div class="item-title">${escapeHtml(title)}</div>
          ${subtitle || metaHtml ? `<div class="item-meta">${subtitle ? `<span>${escapeHtml(subtitle)}</span>` : ''}${metaHtml || ''}</div>` : ''}
        </div>
        <div class="item-trailing">
          ${statusParts.join('')}
          <button type="button" class="item-more-btn" data-more-idx="${idx}" aria-label="হাইলাইট বা চিহ্নিত করুন">
            ${svgIcon('moreVertical')}
          </button>
        </div>
      </div>
    `;
  }

  function render() {
    state.actionItems = [];
    updateChrome();

    const main = document.getElementById('appMain');
    if (!main) return;

    let html = '';
    switch (state.view) {
      case 'home': html = renderHomeView(); break;
      case 'search': html = renderGlobalSearchView(); break;
      case 'saved': html = renderSavedView(); break;
      case 'subject': html = renderSubjectView(); break;
      case 'chapter': html = renderChapterView(); break;
      case 'subtopic': html = renderSubtopicView(); break;
      case 'viewer': html = renderNoteViewerView(); break;
      default: html = renderHomeView();
    }

    main.innerHTML = `<div class="view-panel">${html}</div>`;
    bindViewEvents(main);
  }

  /* --- Minimalist Braun-Style Wall Clock --- */
  function renderMiniClock() {
    const ticks = Array.from({ length: 12 }, (_, i) => {
      const major = i % 3 === 0 ? ' is-major' : '';
      return `<span class="mini-clock-tick${major}" style="transform:rotate(${i * 30}deg)"></span>`;
    }).join('');
    return `
      <div class="mini-clock" aria-hidden="true">
        ${ticks}
        <span class="mini-hand mini-hour" id="miniHourHand"></span>
        <span class="mini-hand mini-min" id="miniMinHand"></span>
        <span class="mini-hand mini-sec" id="miniSecHand"></span>
        <span class="mini-clock-dot"></span>
      </div>
    `;
  }

  function updateMiniClock() {
    const hh = document.getElementById('miniHourHand');
    const mm = document.getElementById('miniMinHand');
    const ss = document.getElementById('miniSecHand');
    if (!hh || !mm || !ss) return;
    const now = new Date();
    const s = now.getSeconds();
    const m = now.getMinutes();
    const h = now.getHours() % 12;
    ss.style.transform = `rotate(${s * 6}deg)`;
    mm.style.transform = `rotate(${m * 6 + s * 0.1}deg)`;
    hh.style.transform = `rotate(${h * 30 + m * 0.5}deg)`;
  }

  let miniClockTimer = null;
  function ensureMiniClockTicker() {
    updateMiniClock();
    if (!miniClockTimer) {
      miniClockTimer = setInterval(updateMiniClock, 1000);
    }
  }

  function renderBookSlot(entry) {
    if (entry.type === 'tracker') {
      return `
        <a href="../Study_Tracker.html" class="book-slot book-theme-tracker" aria-label="Study Tracker খুলুন">
          <div class="book-ribbon"></div>
          <div class="book-pages-edge"></div>
          <div class="book-front">
            <div class="book-spine-crease"></div>
            <div class="book-elastic"></div>
            <div class="book-emblem">${svgIcon('clipboardCheck')}</div>
            <div class="book-meta-center">
              <div class="book-title-text">ট্র্যাকার</div>
              <div class="book-sub-text">Study Tracker</div>
            </div>
            <div class="book-foot">
              <div class="book-foot-labels book-foot-center">
                <span>দৈনিক রুটিন</span>
              </div>
            </div>
          </div>
        </a>
      `;
    }

    const s = entry.subject;
    const st = getSubjectStats(s.id);
    const countLabel = st.total > 0 ? `${toBnNum(st.total)} টি` : (state.loading[s.id] ? 'লোড...' : '০ টি');
    const idx = registerActionItem({ kind: 'open-subject', subjectId: s.id });
    return `
      <button type="button" class="book-slot book-theme-${s.id}" data-click-idx="${idx}" data-book-open="true" aria-label="${escapeHtml(s.name)} বই খুলুন">
        <div class="book-ribbon"></div>
        <div class="book-pages-edge"></div>
        <div class="book-front">
          <div class="book-spine-crease"></div>
          <div class="book-frame"></div>
          <div class="book-emblem">${svgIcon(s.icon)}</div>
          <div class="book-meta-center">
            <div class="book-title-text">${escapeHtml(s.shortName)}</div>
            <div class="book-sub-text">${escapeHtml(s.subtitle)}</div>
          </div>
          <div class="book-foot">
            <div class="book-progress-track">
              <div class="book-progress-fill" style="width:${st.pct}%"></div>
            </div>
            <div class="book-foot-labels">
              <span>${countLabel}</span>
              <span>${toBnNum(st.pct)}%</span>
            </div>
          </div>
        </div>
      </button>
    `;
  }

  /* --- Home View: Modern Architectural Gallery Bookshelf --- */
  function renderHomeView() {
    const overall = getOverallStats();

    // Compact Continue Reading bar above shelves
    let continueHtml = '';
    if (state.lastRead && state.lastRead.item) {
      const sub = SUBJECT_MAP[state.lastRead.subjectId];
      const title = state.lastRead.item.Subtopic
        ? `${state.lastRead.item.Topic} ▸ ${state.lastRead.item.Subtopic}`
        : (state.lastRead.item.Topic || 'নোট');
      const idx = registerActionItem({
        kind: 'open-item',
        subjectId: state.lastRead.subjectId,
        item: state.lastRead.item
      });
      continueHtml = `
        <button type="button" class="shelf-continue" data-click-idx="${idx}">
          <span class="shelf-continue-badge">সর্বশেষ</span>
          <span class="shelf-continue-title">${sub ? escapeHtml(sub.shortName) + ' • ' : ''}${escapeHtml(title)}</span>
          ${svgIcon('chevronRight', 'shelf-continue-arrow')}
        </button>
      `;
    }

    // 5 Subject hardcovers + 1 Study Tracker folio = 6 balanced items
    const allItems = [
      ...SUBJECTS.map(s => ({ type: 'subject', subject: s })),
      { type: 'tracker' }
    ];

    // Desktop/Tablet (>=620px): 2 shelves × 3 books | Mobile: 3 shelves × 2 books
    const isWide = window.matchMedia && window.matchMedia('(min-width: 620px)').matches;
    const perShelf = isWide ? 3 : 2;
    const shelves = [];
    for (let i = 0; i < allItems.length; i += perShelf) {
      shelves.push(allItems.slice(i, i + perShelf));
    }

    const shelvesHtml = shelves.map(row => `
      <div class="shelf-row">
        <div class="shelf-items">
          ${row.map(renderBookSlot).join('')}
        </div>
        <div class="shelf-ledge" aria-hidden="true">
          <div class="shelf-ledge-top"></div>
          <div class="shelf-ledge-front"></div>
        </div>
      </div>
    `).join('');

    return `
      <div id="pwaBannerSlot"></div>

      <section class="gallery-header" aria-label="পড়াশোনার অগ্রগতি">
        <div class="gallery-header-text">
          <p class="gallery-greeting">${getGreeting()}</p>
          <h1 class="gallery-title">আপনার ডিজিটাল বুকশেলফ</h1>
          <div class="gallery-progress-row">
            <div class="gallery-progress-bar">
              <div class="gallery-progress-fill" style="width:${overall.pct}%"></div>
            </div>
            <span class="gallery-progress-meta"><strong>${toBnNum(overall.done)}</strong>/${toBnNum(overall.total)} সম্পন্ন • ${toBnNum(overall.pct)}%</span>
          </div>
        </div>
        ${renderMiniClock()}
      </section>

      ${continueHtml}

      <section class="library-shelves" aria-label="বিষয়ভিত্তিক বইয়ের শেলফ">
        ${shelvesHtml}
      </section>

      <footer class="shelf-footer">
        BILAS ACADEMY • স্মার্ট চাকরি প্রস্তুতি ২০২৬
      </footer>
    `;
  }

  /* --- Subject View (Chapters List) --- */
  function renderSubjectView() {
    const sub = SUBJECT_MAP[state.subjectId];
    if (!sub) return renderHomeView();

    const items = state.data[sub.id] || [];
    const st = getSubjectStats(sub.id);

    if (items.length === 0 && state.loading[sub.id]) {
      return `
        <div class="subject-banner">
          <div class="subject-banner-info">
            <h1 class="subject-banner-title">${escapeHtml(sub.name)}</h1>
            <p class="subject-banner-stats">নোট লোড হচ্ছে...</p>
          </div>
        </div>
        <div class="skeleton-stack">
          <div class="skeleton-card"></div>
          <div class="skeleton-card"></div>
          <div class="skeleton-card"></div>
          <div class="skeleton-card"></div>
        </div>
      `;
    }

    if (items.length === 0 && state.errors[sub.id]) {
      return `
        <div class="empty-state">
          <div class="empty-state-icon">${svgIcon('wifiOff')}</div>
          <h2 class="empty-state-title">নোট লোড করা যায়নি</h2>
          <p class="empty-state-desc">ইন্টারনেট কানেকশন চেক করে আবার চেষ্টা করুন।</p>
          <button type="button" class="btn-primary" style="margin-top:14px" id="retrySubjectBtn">আবার চেষ্টা করুন</button>
        </div>
      `;
    }

    // Group chapters
    const chapters = new Map();
    items.forEach(item => {
      const ch = item.Chapter || 'অন্যান্য';
      if (!chapters.has(ch)) chapters.set(ch, []);
      chapters.get(ch).push(item);
    });

    const q = state.localQuery.trim().toLowerCase();
    let listHtml = '';

    if (q) {
      const matched = items.filter(item =>
        matchesQuery(item, q, sub)
      ).filter(item => matchesFilter(makeNoteKey(item, sub.id), state.localFilter));

      listHtml = matched.length === 0
        ? renderEmptyState('search', 'কিছু পাওয়া যায়নি', 'অন্য কোনো শব্দ দিয়ে খুঁজে দেখুন।')
        : `<p class="result-summary">${toBnNum(matched.length)} টি ফলাফল</p>` +
          `<div class="item-list">` +
          matched.map(item => {
            const key = makeNoteKey(item, sub.id);
            const title = item.Subtopic ? `${item.Topic} ▸ ${item.Subtopic}` : item.Topic;
            const idx = registerActionItem({ kind: 'open-item', subjectId: sub.id, item, key, title });
            return renderItemCard({
              idx,
              key,
              title,
              subtitle: item.Chapter,
              metaHtml: getBadgePills(item),
              iconName: 'fileText'
            });
          }).join('') + `</div>`;
    } else {
      const cards = [];
      chapters.forEach((chItems, chName) => {
        const chKey = makeItemKey(sub.id, 'chapter', chName);
        if (!matchesFilter(chKey, state.localFilter)) {
          // If filtering by done/star, still check if any child matches
          if (state.localFilter === 'done' || state.localFilter === 'star') {
            const anyChild = chItems.some(ci => matchesFilter(makeNoteKey(ci, sub.id), state.localFilter));
            if (!anyChild) return;
          } else {
            return;
          }
        }
        const doneCount = chItems.filter(ci => getMark(makeNoteKey(ci, sub.id)).done).length;
        const idx = registerActionItem({ kind: 'open-chapter', subjectId: sub.id, chapterName: chName, key: chKey, title: chName });
        const metaHtml = `<span class="meta-pill">${toBnNum(doneCount)}/${toBnNum(chItems.length)} সম্পন্ন</span>`;
        cards.push(renderItemCard({
          idx,
          key: chKey,
          title: chName,
          subtitle: `${toBnNum(chItems.length)} টি নোট`,
          metaHtml,
          iconName: 'folder'
        }));
      });

      listHtml = cards.length === 0
        ? renderEmptyState('inbox', 'এই ফিল্টারে কোনো অধ্যায় নেই', 'ফিল্টার পরিবর্তন করে সব অধ্যায় দেখুন।')
        : `<div class="item-list">${cards.join('')}</div>`;
    }

    return `
      <div class="subject-banner">
        <div class="subject-banner-info">
          <h1 class="subject-banner-title">${escapeHtml(sub.name)}</h1>
          <div class="progress-track">
            <div class="progress-fill" style="width:${st.pct}%; background:${sub.color}"></div>
          </div>
          <p class="subject-banner-stats">${toBnNum(st.done)}/${toBnNum(st.total)} সম্পন্ন (${toBnNum(st.pct)}%) • ${toBnNum(chapters.size)} টি অধ্যায়</p>
        </div>
        <div class="subject-icon" style="background:${sub.soft}; color:${sub.color}">
          ${svgIcon(sub.icon)}
        </div>
      </div>

      ${renderSearchBox('localSearchInput', state.localQuery, `${sub.shortName}-এর অধ্যায় বা টপিক খুঁজুন...`)}
      ${renderFilterRow(state.localFilter, 'data-local-filter')}
      ${listHtml}
    `;
  }

  /* --- Chapter View (Topics List) --- */
  function renderChapterView() {
    const sub = SUBJECT_MAP[state.subjectId];
    if (!sub || !state.chapterName) return renderSubjectView();

    const chItems = (state.data[sub.id] || []).filter(i => (i.Chapter || 'অন্যান্য') === state.chapterName);
    const topicsMap = new Map();
    chItems.forEach(item => {
      const t = item.Topic || 'অজানা টপিক';
      if (!topicsMap.has(t)) topicsMap.set(t, []);
      topicsMap.get(t).push(item);
    });

    const cards = [];
    topicsMap.forEach((tItems, tName) => {
      const hasSub = tItems.some(i => i.Subtopic && i.Subtopic.trim() !== '');
      const itemKey = hasSub
        ? makeItemKey(sub.id, 'topic', `${state.chapterName}_${tName}`)
        : makeNoteKey(tItems[0], sub.id);

      if (!matchesFilter(itemKey, state.localFilter)) return;

      const idx = hasSub
        ? registerActionItem({ kind: 'open-subtopics', subjectId: sub.id, chapterName: state.chapterName, topicName: tName, key: itemKey, title: tName })
        : registerActionItem({ kind: 'open-item', subjectId: sub.id, item: tItems[0], key: itemKey, title: tName });

      const metaHtml = hasSub
        ? `<span class="meta-pill">${toBnNum(tItems.length)} টি পার্ট</span>`
        : getBadgePills(tItems[0]);

      cards.push(renderItemCard({
        idx,
        key: itemKey,
        title: tName,
        subtitle: '',
        metaHtml,
        iconName: hasSub ? 'layers' : 'fileText'
      }));
    });

    return `
      <div class="breadcrumb-bar">
        <button type="button" class="breadcrumb-btn" data-nav-subject="${sub.id}">${escapeHtml(sub.shortName)}</button>
        <span>▸</span>
        <span class="breadcrumb-current">${escapeHtml(state.chapterName)}</span>
      </div>
      ${renderFilterRow(state.localFilter, 'data-local-filter')}
      ${cards.length === 0 ? renderEmptyState('inbox', 'কোনো টপিক নেই', 'অন্য ফিল্টার চেষ্টা করুন।') : `<div class="item-list">${cards.join('')}</div>`}
    `;
  }

  /* --- Subtopic View --- */
  function renderSubtopicView() {
    const sub = SUBJECT_MAP[state.subjectId];
    if (!sub || !state.chapterName || !state.topicName) return renderChapterView();

    const items = (state.data[sub.id] || []).filter(
      i => (i.Chapter || 'অন্যান্য') === state.chapterName && (i.Topic || 'অজানা টপিক') === state.topicName
    );

    const cards = items.map(item => {
      const key = makeNoteKey(item, sub.id);
      if (!matchesFilter(key, state.localFilter)) return '';
      const subName = item.Subtopic || 'নোট';
      const idx = registerActionItem({ kind: 'open-item', subjectId: sub.id, item, key, title: subName });
      return renderItemCard({
        idx,
        key,
        title: subName,
        subtitle: '',
        metaHtml: getBadgePills(item),
        iconName: 'fileText'
      });
    }).filter(Boolean);

    return `
      <div class="breadcrumb-bar">
        <button type="button" class="breadcrumb-btn" data-nav-subject="${sub.id}">${escapeHtml(sub.shortName)}</button>
        <span>▸</span>
        <button type="button" class="breadcrumb-btn" data-nav-chapter="${escapeHtml(state.chapterName)}">${escapeHtml(state.chapterName)}</button>
        <span>▸</span>
        <span class="breadcrumb-current">${escapeHtml(state.topicName)}</span>
      </div>
      ${renderFilterRow(state.localFilter, 'data-local-filter')}
      ${cards.length === 0 ? renderEmptyState('inbox', 'কোনো নোট নেই', 'অন্য ফিল্টার চেষ্টা করুন।') : `<div class="item-list">${cards.join('')}</div>`}
    `;
  }

  /* --- Global Cross-Subject Search View --- */
  function renderGlobalSearchView() {
    const q = state.globalQuery.trim().toLowerCase();
    const subjectChips = [
      `<button type="button" class="filter-chip ${state.globalSubjectFilter === 'all' ? 'active' : ''}" data-gsub="all">সব বিষয়</button>`,
      ...SUBJECTS.map(s => `<button type="button" class="filter-chip ${state.globalSubjectFilter === s.id ? 'active' : ''}" data-gsub="${s.id}">${escapeHtml(s.shortName)}</button>`)
    ].join('');

    let resultsHtml = '';
    const pool = [];
    SUBJECTS.forEach(s => {
      if (state.globalSubjectFilter !== 'all' && state.globalSubjectFilter !== s.id) return;
      (state.data[s.id] || []).forEach(item => {
        if (!q || matchesQuery(item, q, s)) {
          pool.push({ subject: s, item });
        }
      });
    });

    if (!q) {
      const sample = pool.slice(0, 12);
      resultsHtml = `
        <p class="result-summary">মোট ${toBnNum(pool.length)} টি নোটের মধ্যে খুঁজুন</p>
        ${sample.length > 0 ? `<div class="item-list">${sample.map(({ subject, item }) => {
          const key = makeNoteKey(item, subject.id);
          const title = item.Subtopic ? `${item.Topic} ▸ ${item.Subtopic}` : item.Topic;
          const idx = registerActionItem({ kind: 'open-item', subjectId: subject.id, item, key, title });
          return renderItemCard({
            idx,
            key,
            title,
            subtitle: `${subject.shortName} • ${item.Chapter}`,
            metaHtml: getBadgePills(item),
            iconName: subject.icon,
            colorOverride: subject.color
          });
        }).join('')}</div>` : renderEmptyState('search', 'খোঁজার জন্য লিখুন', 'যেমন: সমাস, Voice, সংখ্যা, ICT, BCS...')}
      `;
    } else if (pool.length === 0) {
      resultsHtml = renderEmptyState('search', 'কোনো ফলাফল পাওয়া যায়নি', `"${state.globalQuery}" এর সাথে মিলছে না। অন্য শব্দ দিয়ে চেষ্টা করুন।`);
    } else {
      const shown = pool.slice(0, 80);
      resultsHtml = `
        <p class="result-summary">${toBnNum(pool.length)} টি ফলাফল পাওয়া গেছে</p>
        <div class="item-list">${shown.map(({ subject, item }) => {
          const key = makeNoteKey(item, subject.id);
          const title = item.Subtopic ? `${item.Topic} ▸ ${item.Subtopic}` : item.Topic;
          const idx = registerActionItem({ kind: 'open-item', subjectId: subject.id, item, key, title });
          return renderItemCard({
            idx,
            key,
            title,
            subtitle: `${subject.shortName} • ${item.Chapter}`,
            metaHtml: getBadgePills(item),
            iconName: subject.icon,
            colorOverride: subject.color
          });
        }).join('')}</div>
      `;
    }

    return `
      ${renderSearchBox('globalSearchInput', state.globalQuery, 'অধ্যায়, টপিক, কীওয়ার্ড বা বিষয় লিখুন...')}
      <div class="filter-row">${subjectChips}</div>
      ${resultsHtml}
    `;
  }

  /* --- Saved / Bookmarks View --- */
  function renderSavedView() {
    const filters = [
      { id: 'star', label: '⭐ গুরুত্বপূর্ণ' },
      { id: 'done', label: '✓ সম্পন্ন' },
      { id: 'hl-yellow', label: 'হলুদ', dot: '#eab308' },
      { id: 'hl-green', label: 'সবুজ', dot: '#16a34a' },
      { id: 'hl-rose', label: 'গোলাপি', dot: '#e11d48' },
      { id: 'hl-blue', label: 'নীল', dot: '#2563eb' }
    ];

    const filterHtml = filters.map(f => `
      <button type="button" class="filter-chip ${state.savedFilter === f.id ? 'active' : ''}" data-saved-filter="${f.id}">
        ${f.dot ? `<span class="filter-dot" style="background:${f.dot}"></span>` : ''}
        <span>${f.label}</span>
      </button>
    `).join('');

    // Build lookup index across all subjects
    const matched = [];
    const seenKeys = new Set();

    SUBJECTS.forEach(s => {
      (state.data[s.id] || []).forEach(item => {
        const key = makeNoteKey(item, s.id);
        const mark = getMark(key);
        if (matchesSavedFilter(mark, state.savedFilter)) {
          seenKeys.add(key);
          const title = item.Subtopic ? `${item.Topic} ▸ ${item.Subtopic}` : item.Topic;
          matched.push({ subject: s, item, key, title, isLeaf: true });
        }
      });

      // Also check marked chapters
      const chapters = new Set((state.data[s.id] || []).map(i => i.Chapter || 'অন্যান্য'));
      chapters.forEach(ch => {
        const chKey = makeItemKey(s.id, 'chapter', ch);
        if (!seenKeys.has(chKey) && matchesSavedFilter(getMark(chKey), state.savedFilter)) {
          seenKeys.add(chKey);
          matched.push({ subject: s, chapterName: ch, key: chKey, title: ch, isLeaf: false });
        }
      });
    });

    const listHtml = matched.length === 0
      ? renderEmptyState('bookmark', 'এখানে এখনো কোনো নোট নেই', 'যেকোনো অধ্যায় বা নোটের ⋯ বাটনে চাপ দিয়ে স্টার, সম্পন্ন বা হাইলাইট করে রাখুন।')
      : `<p class="result-summary">${toBnNum(matched.length)} টি সংরক্ষিত আইটেম</p>
         <div class="item-list">${matched.map(entry => {
           const idx = entry.isLeaf
             ? registerActionItem({ kind: 'open-item', subjectId: entry.subject.id, item: entry.item, key: entry.key, title: entry.title })
             : registerActionItem({ kind: 'open-chapter', subjectId: entry.subject.id, chapterName: entry.chapterName, key: entry.key, title: entry.title });
           return renderItemCard({
             idx,
             key: entry.key,
             title: entry.title,
             subtitle: entry.isLeaf ? `${entry.subject.shortName} • ${entry.item.Chapter}` : `${entry.subject.shortName} • অধ্যায়`,
             metaHtml: entry.isLeaf ? getBadgePills(entry.item) : '',
             iconName: entry.isLeaf ? entry.subject.icon : 'folder',
             colorOverride: entry.subject.color
           });
         }).join('')}</div>`;

    return `
      <div class="filter-row">${filterHtml}</div>
      ${listHtml}
    `;
  }

  /* --- Note Viewer (PDF / Image / Video) --- */
  function renderNoteViewerView() {
    const item = state.activeItem;
    const sub = SUBJECT_MAP[state.subjectId];
    if (!item) return renderHomeView();

    const key = makeNoteKey(item, state.subjectId);
    const mark = getMark(key);
    const title = item.Subtopic ? `${item.Topic} ▸ ${item.Subtopic}` : (item.Topic || 'নোট');
    const links = (item.ImageLink || '').split(/[,|\s]+/).map(l => l.trim()).filter(Boolean);

    const embedsHtml = links.length > 0
      ? links.map((lnk, i) => {
          const driveId = getDriveFileId(lnk);
          const previewUrl = driveId ? `https://drive.google.com/file/d/${driveId}/preview` : resolveStudyUrl(lnk);
          const enc = encodeURIComponent(lnk);
          return `
            <div class="note-embed-card">
              <div class="note-embed-toolbar">
                <button type="button" class="btn-primary" data-fs-link="${enc}" data-fs-mode="pdf">
                  ${svgIcon('bookOpen')} <span>সব পেজ পড়ুন (PDF)</span>
                </button>
                <button type="button" class="btn-secondary" data-fs-link="${enc}" data-fs-mode="image">
                  ${svgIcon('zoomIn')} <span>জুম</span>
                </button>
              </div>
              <iframe class="note-iframe" src="${escapeHtml(previewUrl)}" allow="autoplay" loading="lazy" title="${escapeHtml(title)} - ${i + 1}"></iframe>
            </div>
          `;
        }).join('')
      : renderEmptyState('fileText', 'কোনো ছবি বা PDF যুক্ত নেই', 'নিচে শর্ট নোট বা ভিডিও ক্লাস থাকলে দেখতে পারেন।');

    return `
      <div class="breadcrumb-bar">
        <button type="button" class="breadcrumb-btn" data-nav-subject="${sub ? sub.id : ''}">${escapeHtml(sub ? sub.shortName : '')}</button>
        ${item.Chapter ? `<span>▸</span><span>${escapeHtml(item.Chapter)}</span>` : ''}
      </div>

      <div class="note-viewer-header">
        <h1 class="note-viewer-title">${escapeHtml(title)}</h1>
        <div class="note-action-bar">
          <button type="button" class="action-pill ${mark.done ? 'is-active-done' : ''}" id="viewerDoneBtn" data-key="${escapeHtml(key)}">
            ${svgIcon('checkCircle')} <span>${mark.done ? 'পড়া শেষ ✓' : 'পড়া শেষ চিহ্নিত করুন'}</span>
          </button>
          <button type="button" class="action-pill ${mark.star ? 'is-active-star' : ''}" id="viewerStarBtn" data-key="${escapeHtml(key)}">
            ${svgIcon('star')} <span>${mark.star ? 'গুরুত্বপূর্ণ ⭐' : 'গুরুত্বপূর্ণ'}</span>
          </button>
        </div>
      </div>

      ${item.Short_Note ? `<div class="short-note-box"><strong>সংক্ষিপ্ত নোট:</strong> ${escapeHtml(item.Short_Note)}</div>` : ''}
      ${embedsHtml}
      ${item.Video_Link && item.Video_Link.startsWith('http')
        ? `<a href="${escapeHtml(item.Video_Link)}" target="_blank" rel="noopener" class="video-cta">${svgIcon('playCircle')} <span>ভিডিও ক্লাস দেখুন</span> ${svgIcon('externalLink')}</a>`
        : ''}
    `;
  }

  /* --- Shared Small UI Components --- */
  function renderSearchBox(id, value, placeholder) {
    return `
      <div class="search-box">
        ${svgIcon('search', 'search-box-icon')}
        <input id="${id}" type="search" class="search-input" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}" autocomplete="off" spellcheck="false">
        ${value ? `<button type="button" class="search-clear" data-clear-input="${id}" aria-label="মুছুন">${svgIcon('x')}</button>` : ''}
      </div>
    `;
  }

  function renderFilterRow(activeVal, attrName) {
    const opts = [
      { id: 'all', label: 'সব' },
      { id: 'pending', label: 'বাকি' },
      { id: 'done', label: '✓ সম্পন্ন' },
      { id: 'star', label: '⭐ গুরুত্বপূর্ণ' }
    ];
    return `
      <div class="filter-row">
        ${opts.map(o => `<button type="button" class="filter-chip ${activeVal === o.id ? 'active' : ''}" ${attrName}="${o.id}">${o.label}</button>`).join('')}
      </div>
    `;
  }

  function renderEmptyState(icon, title, desc) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${svgIcon(icon)}</div>
        <h2 class="empty-state-title">${escapeHtml(title)}</h2>
        <p class="empty-state-desc">${escapeHtml(desc)}</p>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     11. Search & Filter Logic
     ------------------------------------------------------------------------ */
  function matchesQuery(item, q, subject) {
    const hay = [
      item.Chapter,
      item.Topic,
      item.Subtopic,
      item.Keywords,
      item.Short_Note,
      subject?.name,
      subject?.shortName
    ].filter(Boolean).join(' ').toLowerCase();
    return hay.includes(q);
  }

  function matchesFilter(key, filter) {
    if (!filter || filter === 'all') return true;
    const mark = getMark(key);
    if (filter === 'done') return !!mark.done;
    if (filter === 'pending') return !mark.done;
    if (filter === 'star') return !!mark.star;
    return true;
  }

  function matchesSavedFilter(mark, filter) {
    if (filter === 'star') return !!mark.star;
    if (filter === 'done') return !!mark.done;
    return mark.color === filter;
  }

  /* ------------------------------------------------------------------------
     12. Event Binding
     ------------------------------------------------------------------------ */
  let searchDebounce = null;

  function bindViewEvents(root) {
    if (state.view === 'home') {
      ensureMiniClockTicker();
    }

    // Simple click actions (bookshelf books, continue reading)
    root.querySelectorAll('[data-click-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-click-idx'));
        if (btn.hasAttribute('data-book-open')) {
          btn.classList.add('is-opening');
          setTimeout(() => triggerAction(idx), 220);
        } else {
          triggerAction(idx);
        }
      });
    });

    // Bottom nav triggers from inline buttons
    root.querySelectorAll('[data-nav-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-nav-tab');
        navigate({ view: tab, subjectId: null, chapterName: null, topicName: null });
        if (tab === 'search') {
          setTimeout(() => document.getElementById('globalSearchInput')?.focus(), 80);
        }
      });
    });

    // Breadcrumbs
    root.querySelectorAll('[data-nav-subject]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sid = btn.getAttribute('data-nav-subject');
        if (sid) navigate({ view: 'subject', subjectId: sid, chapterName: null, topicName: null });
      });
    });

    root.querySelectorAll('[data-nav-chapter]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ch = btn.getAttribute('data-nav-chapter');
        if (ch) navigate({ view: 'chapter', chapterName: ch, topicName: null });
      });
    });

    // Retry button
    root.querySelector('#retrySubjectBtn')?.addEventListener('click', async () => {
      const sub = SUBJECT_MAP[state.subjectId];
      if (!sub) return;
      render();
      await fetchSubject(sub, true);
      render();
    });

    // Local search
    const localSearch = root.querySelector('#localSearchInput');
    if (localSearch) {
      localSearch.addEventListener('input', e => {
        state.localQuery = e.target.value;
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => {
          const caret = localSearch.selectionStart;
          render();
          const nextEl = document.getElementById('localSearchInput');
          if (nextEl) {
            nextEl.focus();
            try { nextEl.setSelectionRange(caret, caret); } catch {}
          }
        }, 180);
      });
    }

    // Global search
    const globalSearch = root.querySelector('#globalSearchInput');
    if (globalSearch) {
      globalSearch.addEventListener('input', e => {
        state.globalQuery = e.target.value;
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => {
          const caret = globalSearch.selectionStart;
          render();
          const nextEl = document.getElementById('globalSearchInput');
          if (nextEl) {
            nextEl.focus();
            try { nextEl.setSelectionRange(caret, caret); } catch {}
          }
        }, 180);
      });
    }

    // Clear search buttons
    root.querySelectorAll('[data-clear-input]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-clear-input');
        if (id === 'localSearchInput') state.localQuery = '';
        if (id === 'globalSearchInput') state.globalQuery = '';
        render();
        document.getElementById(id)?.focus();
      });
    });

    // Filter chips
    root.querySelectorAll('[data-local-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.localFilter = btn.getAttribute('data-local-filter');
        render();
      });
    });

    root.querySelectorAll('[data-gsub]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.globalSubjectFilter = btn.getAttribute('data-gsub');
        render();
      });
    });

    root.querySelectorAll('[data-saved-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.savedFilter = btn.getAttribute('data-saved-filter');
        render();
      });
    });

    // Fullscreen triggers inside Note Viewer
    root.querySelectorAll('[data-fs-link]').forEach(btn => {
      btn.addEventListener('click', () => {
        openFullscreen(btn.getAttribute('data-fs-link'), btn.getAttribute('data-fs-mode') || 'pdf');
      });
    });

    // Note viewer quick toggle buttons
    root.querySelector('#viewerDoneBtn')?.addEventListener('click', e => {
      const key = e.currentTarget.getAttribute('data-key');
      setMark(key, m => { m.done = !m.done; });
      const nowDone = getMark(key).done;
      showToast(nowDone ? 'পড়া শেষ হিসেবে চিহ্নিত হয়েছে ✓' : 'অসম্পন্ন হিসেবে রাখা হয়েছে');
      render();
    });

    root.querySelector('#viewerStarBtn')?.addEventListener('click', e => {
      const key = e.currentTarget.getAttribute('data-key');
      setMark(key, m => { m.star = !m.star; });
      const nowStar = getMark(key).star;
      showToast(nowStar ? 'গুরুত্বপূর্ণ তালিকায় যোগ হয়েছে ⭐' : 'স্টার সরানো হয়েছে');
      render();
    });

    // Item cards (tap, keyboard Enter, ⋯ button, AND long-press)
    root.querySelectorAll('.item-card[data-idx]').forEach(card => {
      const idx = Number(card.getAttribute('data-idx'));
      const key = card.getAttribute('data-item-key');
      const title = card.getAttribute('data-item-title');

      let holdTimer = null;
      let startX = 0;
      let startY = 0;
      let longPressed = false;

      const startHold = (x, y) => {
        longPressed = false;
        startX = x;
        startY = y;
        clearTimeout(holdTimer);
        card.classList.add('pressing-hold');
        holdTimer = setTimeout(() => {
          longPressed = true;
          card.classList.remove('pressing-hold');
          try { if (navigator.vibrate) navigator.vibrate(40); } catch {}
          openContextSheet(key, title);
        }, 420);
      };

      const cancelHold = () => {
        clearTimeout(holdTimer);
        holdTimer = null;
        card.classList.remove('pressing-hold');
      };

      card.addEventListener('touchstart', e => {
        if (e.target.closest('.item-more-btn')) return;
        if (e.touches.length === 1) startHold(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });

      card.addEventListener('touchmove', e => {
        if (holdTimer && e.touches.length === 1) {
          if (Math.abs(e.touches[0].clientX - startX) > 14 || Math.abs(e.touches[0].clientY - startY) > 14) {
            cancelHold();
          }
        }
      }, { passive: true });

      card.addEventListener('touchend', cancelHold, { passive: true });
      card.addEventListener('touchcancel', cancelHold, { passive: true });

      card.addEventListener('click', e => {
        if (e.target.closest('.item-more-btn')) return;
        if (longPressed || Date.now() < state.blockClickUntil || isSheetOpen()) {
          e.preventDefault();
          longPressed = false;
          return;
        }
        triggerAction(idx);
      });

      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          if (e.target.closest('.item-more-btn')) return;
          e.preventDefault();
          triggerAction(idx);
        }
      });

      const moreBtn = card.querySelector('.item-more-btn');
      if (moreBtn) {
        moreBtn.addEventListener('click', e => {
          e.stopPropagation();
          openContextSheet(key, title);
        });
      }
    });

    // Re-attach PWA banner if eligible
    renderPwaBannerIfReady();
  }

  function triggerAction(idx) {
    const action = state.actionItems[idx];
    if (!action) return;

    if (action.kind === 'open-subject') {
      navigate({ view: 'subject', subjectId: action.subjectId, chapterName: null, topicName: null, localQuery: '', localFilter: 'all' });
    } else if (action.kind === 'open-chapter') {
      navigate({ view: 'chapter', subjectId: action.subjectId, chapterName: action.chapterName, topicName: null, localFilter: 'all' });
    } else if (action.kind === 'open-subtopics') {
      navigate({ view: 'subtopic', subjectId: action.subjectId, chapterName: action.chapterName, topicName: action.topicName, localFilter: 'all' });
    } else if (action.kind === 'open-item') {
      openStudyItem(action.item, action.subjectId);
    }
  }

  function openStudyItem(item, subjectId) {
    recordLastRead(item, subjectId);
    const primaryLink = (item.ImageLink || item.Video_Link || '').trim();
    if (primaryLink && isInteractiveOrExternal(primaryLink)) {
      const targetUrl = resolveStudyUrl(primaryLink);
      window.location.href = targetUrl;
      return;
    }
    navigate({
      view: 'viewer',
      subjectId,
      chapterName: item.Chapter || state.chapterName,
      activeItem: item
    });
  }

  /* ------------------------------------------------------------------------
     13. Bottom Sheet (Highlight / Done / Star)
     ------------------------------------------------------------------------ */
  function isSheetOpen() {
    return document.getElementById('contextSheet')?.classList.contains('active');
  }

  function openContextSheet(key, title) {
    state.contextKey = key;
    state.contextTitle = title;
    state.sheetOpenedAt = Date.now();
    state.blockClickUntil = Date.now() + 450;

    const mark = getMark(key);
    document.getElementById('sheetTitle').textContent = title || 'নোট';
    document.querySelectorAll('.swatch-btn[data-color]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-color') === (mark.color || 'none'));
    });
    const doneBtn = document.getElementById('sheetDoneBtn');
    const starBtn = document.getElementById('sheetStarBtn');
    if (doneBtn) {
      doneBtn.classList.toggle('is-done', !!mark.done);
      doneBtn.innerHTML = `${svgIcon('checkCircle')} <span>${mark.done ? 'পড়া শেষ ✓' : 'পড়া শেষ'}</span>`;
    }
    if (starBtn) {
      starBtn.classList.toggle('is-star', !!mark.star);
      starBtn.innerHTML = `${svgIcon('star')} <span>${mark.star ? 'স্টারড ⭐' : 'গুরুত্বপূর্ণ'}</span>`;
    }

    document.getElementById('contextSheet')?.classList.add('active');
  }

  function closeContextSheet() {
    document.getElementById('contextSheet')?.classList.remove('active');
    state.contextKey = null;
    state.blockClickUntil = Date.now() + 200;
  }

  function bindSheetEvents() {
    const overlay = document.getElementById('contextSheet');
    overlay?.addEventListener('click', e => {
      if (e.target === overlay && Date.now() - state.sheetOpenedAt > 350) {
        closeContextSheet();
      }
    });
    document.getElementById('sheetCloseBtn')?.addEventListener('click', closeContextSheet);

    document.querySelectorAll('.swatch-btn[data-color]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!state.contextKey) return;
        const color = btn.getAttribute('data-color');
        setMark(state.contextKey, m => { m.color = color; });
        showToast(color === 'none' ? 'হাইলাইট মুছে ফেলা হয়েছে' : 'হাইলাইট রঙ সেভ হয়েছে');
        closeContextSheet();
        render();
      });
    });

    document.getElementById('sheetDoneBtn')?.addEventListener('click', () => {
      if (!state.contextKey) return;
      setMark(state.contextKey, m => { m.done = !m.done; });
      showToast(getMark(state.contextKey).done ? 'পড়া শেষ হিসেবে চিহ্নিত ✓' : 'অসম্পন্ন করা হয়েছে');
      closeContextSheet();
      render();
    });

    document.getElementById('sheetStarBtn')?.addEventListener('click', () => {
      if (!state.contextKey) return;
      setMark(state.contextKey, m => { m.star = !m.star; });
      showToast(getMark(state.contextKey).star ? 'গুরুত্বপূর্ণ তালিকায় যোগ ⭐' : 'স্টার সরানো হয়েছে');
      closeContextSheet();
      render();
    });
  }

  /* ------------------------------------------------------------------------
     14. Fullscreen PDF & Pinch-Zoom Image Viewer
     ------------------------------------------------------------------------ */
  function isFullscreenOpen() {
    return document.getElementById('fullscreenViewer')?.classList.contains('active');
  }

  function updateFsTransform() {
    const img = document.getElementById('fullscreenImg');
    const badge = document.getElementById('fsBadge');
    if (img) img.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoomScale})`;
    if (badge && state.fsMode === 'image') badge.textContent = `${Math.round(state.zoomScale * 100)}%`;
  }

  function resetFsZoom() {
    state.zoomScale = 1;
    state.panX = 0;
    state.panY = 0;
    updateFsTransform();
  }

  function applyFsMode(mode) {
    state.fsMode = mode;
    const img = document.getElementById('fullscreenImg');
    const frame = document.getElementById('fullscreenFrame');
    const zoomGroup = document.getElementById('fsZoomGroup');
    const modeBtn = document.getElementById('fsModeBtn');
    const badge = document.getElementById('fsBadge');
    const footer = document.getElementById('fsFooter');

    resetFsZoom();

    if (mode === 'pdf') {
      img.classList.add('hidden');
      frame.classList.remove('hidden');
      zoomGroup.classList.add('hidden');
      badge.textContent = 'PDF';
      modeBtn.textContent = 'জুম মোড';
      footer.textContent = 'নিচে স্ক্রল করে সব পেজ পড়ুন';
      const src = state.fsDriveId
        ? `https://drive.google.com/file/d/${state.fsDriveId}/preview`
        : resolveStudyUrl(state.fsRawLink);
      if (frame.src !== src) frame.src = src;
    } else {
      frame.classList.add('hidden');
      img.classList.remove('hidden');
      zoomGroup.classList.remove('hidden');
      badge.textContent = '100%';
      modeBtn.textContent = 'সব পেজ (PDF)';
      footer.textContent = 'দুই আঙুলে বা মাউস হুইলে জুম করুন • ডাবল ট্যাপে রিসেট';
      img.src = state.fsDriveId
        ? `https://drive.google.com/thumbnail?id=${state.fsDriveId}&sz=w1600`
        : resolveStudyUrl(state.fsRawLink);
      img.onerror = () => applyFsMode('pdf');
    }
  }

  function openFullscreen(encodedLink, preferredMode = 'pdf') {
    const raw = decodeURIComponent(encodedLink || '');
    if (!raw) return;
    state.fsRawLink = raw;
    state.fsDriveId = getDriveFileId(raw);

    const modeBtn = document.getElementById('fsModeBtn');
    modeBtn.classList.toggle('hidden', !state.fsDriveId);

    applyFsMode(preferredMode);
    document.getElementById('fullscreenViewer')?.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeFullscreen() {
    document.getElementById('fullscreenViewer')?.classList.remove('active');
    document.getElementById('fullscreenImg').src = '';
    document.getElementById('fullscreenFrame').src = '';
    resetFsZoom();
    document.body.style.overflow = '';
  }

  function bindFullscreenEvents() {
    document.getElementById('fsCloseBtn')?.addEventListener('click', closeFullscreen);
    document.getElementById('fsModeBtn')?.addEventListener('click', () => {
      applyFsMode(state.fsMode === 'pdf' ? 'image' : 'pdf');
    });
    document.getElementById('fsZoomInBtn')?.addEventListener('click', () => {
      state.zoomScale = Math.min(4.5, state.zoomScale + 0.35);
      updateFsTransform();
    });
    document.getElementById('fsZoomOutBtn')?.addEventListener('click', () => {
      state.zoomScale = Math.max(0.6, state.zoomScale - 0.35);
      if (state.zoomScale <= 1) { state.panX = 0; state.panY = 0; }
      updateFsTransform();
    });
    document.getElementById('fsResetBtn')?.addEventListener('click', resetFsZoom);

    const vp = document.getElementById('fsViewport');
    let isPanning = false;
    let startX = 0, startY = 0;
    let initDist = 0, initScale = 1, lastTap = 0;

    vp?.addEventListener('touchstart', e => {
      if (state.fsMode !== 'image') return;
      if (e.touches.length === 2) {
        isPanning = false;
        initDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        initScale = state.zoomScale;
      } else if (e.touches.length === 1) {
        const now = Date.now();
        if (now - lastTap < 280) {
          if (state.zoomScale > 1.2) resetFsZoom();
          else { state.zoomScale = 2.2; updateFsTransform(); }
          lastTap = 0;
          return;
        }
        lastTap = now;
        isPanning = true;
        startX = e.touches[0].clientX - state.panX;
        startY = e.touches[0].clientY - state.panY;
      }
    }, { passive: false });

    vp?.addEventListener('touchmove', e => {
      if (state.fsMode !== 'image') return;
      e.preventDefault();
      if (e.touches.length === 2 && initDist > 0) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        state.zoomScale = Math.min(4.5, Math.max(0.6, initScale * (d / initDist)));
        updateFsTransform();
      } else if (e.touches.length === 1 && isPanning) {
        state.panX = e.touches[0].clientX - startX;
        state.panY = e.touches[0].clientY - startY;
        updateFsTransform();
      }
    }, { passive: false });

    vp?.addEventListener('touchend', () => { isPanning = false; initDist = 0; });

    vp?.addEventListener('mousedown', e => {
      if (state.fsMode !== 'image') return;
      isPanning = true;
      startX = e.clientX - state.panX;
      startY = e.clientY - state.panY;
    });
    window.addEventListener('mousemove', e => {
      if (state.fsMode !== 'image' || !isPanning) return;
      state.panX = e.clientX - startX;
      state.panY = e.clientY - startY;
      updateFsTransform();
    });
    window.addEventListener('mouseup', () => { isPanning = false; });
    vp?.addEventListener('wheel', e => {
      if (state.fsMode !== 'image') return;
      e.preventDefault();
      state.zoomScale = Math.min(4.5, Math.max(0.6, state.zoomScale + (e.deltaY < 0 ? 0.2 : -0.2)));
      if (state.zoomScale <= 1) { state.panX = 0; state.panY = 0; }
      updateFsTransform();
    }, { passive: false });
  }

  /* ------------------------------------------------------------------------
     15. PWA Install Prompt & Service Worker
     ------------------------------------------------------------------------ */
  let deferredInstallPrompt = null;

  function renderPwaBannerIfReady() {
    const slot = document.getElementById('pwaBannerSlot');
    if (!slot || !deferredInstallPrompt) return;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    let dismissed = false;
    try { dismissed = localStorage.getItem(KEYS.pwaDismissed) === 'true'; } catch {}
    if (isStandalone || dismissed) {
      slot.innerHTML = '';
      return;
    }

    slot.innerHTML = `
      <div class="pwa-banner">
        <div class="pwa-banner-icon"><img src="./assets/icon-192.png" alt="BILAS Academy"></div>
        <div class="pwa-banner-text">
          <div class="pwa-banner-title">অ্যাপ হিসেবে ইনস্টল করুন</div>
          <div class="pwa-banner-desc">দ্রুত ও অফলাইনে পড়ার জন্য হোমস্ক্রিনে যোগ করুন</div>
        </div>
        <button type="button" class="btn-primary" id="pwaInstallBtn">ইনস্টল</button>
        <button type="button" class="btn-ghost-close" id="pwaDismissBtn" aria-label="বন্ধ করুন">${svgIcon('x')}</button>
      </div>
    `;

    document.getElementById('pwaInstallBtn')?.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      slot.innerHTML = '';
    });

    document.getElementById('pwaDismissBtn')?.addEventListener('click', () => {
      try { localStorage.setItem(KEYS.pwaDismissed, 'true'); } catch {}
      slot.innerHTML = '';
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  /* ------------------------------------------------------------------------
     16. Bootstrap
     ------------------------------------------------------------------------ */
  function hydrateStaticIcons() {
    const map = {
      topBackBtn: 'arrowLeft',
      syncBtn: 'refresh',
      navIconHome: 'home',
      navIconSearch: 'search',
      navIconSaved: 'bookmark',
      navIconTracker: 'clipboardCheck',
      fsZoomOutBtn: 'zoomOut',
      fsResetBtn: 'rotateCcw',
      fsZoomInBtn: 'zoomIn',
      fsCloseBtn: 'x'
    };
    Object.entries(map).forEach(([id, icon]) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = svgIcon(icon);
    });
  }

  function init() {
    initTheme();
    hydrateStaticIcons();
    hydrateFromCache();

    // Wire topbar buttons
    document.getElementById('topBackBtn')?.addEventListener('click', handleBack);
    document.getElementById('themeToggleBtn')?.addEventListener('click', toggleTheme);
    document.getElementById('syncBtn')?.addEventListener('click', () => syncAllSubjects(true));

    // Wire bottom nav tabs
    document.querySelectorAll('.nav-tab[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        navigate({ view: tab, subjectId: null, chapterName: null, topicName: null });
        if (tab === 'search') {
          setTimeout(() => document.getElementById('globalSearchInput')?.focus(), 80);
        }
      });
    });

    // Browser history back/forward
    window.addEventListener('popstate', e => {
      if (isFullscreenOpen()) { closeFullscreen(); return; }
      if (isSheetOpen()) { closeContextSheet(); return; }
      const st = e.state;
      if (st && st.view) {
        navigate({
          view: st.view,
          subjectId: st.subjectId || null,
          chapterName: st.chapterName || null,
          topicName: st.topicName || null,
          activeItem: null
        }, false);
      } else {
        navigate({ view: 'home', subjectId: null, chapterName: null, topicName: null }, false);
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', e => {
      const tag = document.activeElement?.tagName;
      if (e.key === 'Escape') {
        if (isFullscreenOpen()) closeFullscreen();
        else if (isSheetOpen()) closeContextSheet();
      } else if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && !isFullscreenOpen()) {
        e.preventDefault();
        navigate({ view: 'search', subjectId: null, chapterName: null, topicName: null });
        setTimeout(() => document.getElementById('globalSearchInput')?.focus(), 60);
      }
    });

    // PWA install prompt
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferredInstallPrompt = e;
      renderPwaBannerIfReady();
    });

    // Reflow bookshelf rows cleanly between mobile (3×2) and desktop (2×3)
    if (window.matchMedia) {
      const mq = window.matchMedia('(min-width: 620px)');
      const onBreak = () => { if (state.view === 'home') render(); };
      if (mq.addEventListener) mq.addEventListener('change', onBreak);
      else if (mq.addListener) mq.addListener(onBreak);
    }

    bindSheetEvents();
    bindFullscreenEvents();

    // Initial history state + immediate render from cache
    try { history.replaceState({ view: 'home' }, '', '#home'); } catch {}
    render();

    // Background SWR sync for all 5 subjects
    syncAllSubjects(false);
    registerServiceWorker();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
