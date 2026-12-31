/* ==========================================================================
   BILAS ACADEMY — Secure Firebase Auth & Real-Time Firestore Sync
   Google Sign-In (signInWithPopup) • Named Enterprise DB (bilas-academy-db)
   Real-time 2-phone cross-device sync with owner-only security rules
   ========================================================================== */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyA37BXh4arGtOXQCaWiS5tETHPkAlRzC7k',
  appId: '1:592269780316:web:63f1fdbb1181e87160cd99',
  authDomain: 'original-reporter-w3zd3.firebaseapp.com',
  messagingSenderId: '592269780316',
  projectId: 'original-reporter-w3zd3',
  storageBucket: 'original-reporter-w3zd3.firebasestorage.app',
  firestoreDatabaseId: 'bilas-academy-db'
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const provider = new GoogleAuthProvider();

const WELCOME_DISMISSED_KEY = 'bilas_academy_welcome_dismissed_v1';

let currentUser = null;
let progressUnsub = null;
let pushTimer = null;
let isApplyingRemote = false;
let hasHydratedCloud = false;
let lastSyncStatus = 'offline'; // 'offline' | 'syncing' | 'synced' | 'error'
let lastSyncError = '';

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid || null,
      email: u?.email || null,
      emailVerified: u?.emailVerified || false,
      isAnonymous: u?.isAnonymous || false,
      tenantId: u?.tenantId || null,
      providerInfo: u?.providerData?.map(p => ({ providerId: p.providerId, email: p.email })) || []
    }
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  lastSyncStatus = 'error';
  lastSyncError = errInfo.error;
  updateAccountUI();
  return errInfo;
}

function getDeviceLabel() {
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'Android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iPhone/iPad';
  if (/Mac/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows';
  return 'Web';
}

function safeHttpsUrl(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (/^https:\/\/\S+$/i.test(trimmed)) return trimmed.slice(0, 2048);
  return '';
}

function safeIsoDate(val) {
  if (typeof val !== 'string') return '';
  return /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : '';
}

function clampInt(n, min, max) {
  const v = Math.floor(Number(n) || 0);
  return Math.max(min, Math.min(max, v));
}

function boundJson(obj, maxLen, fallback) {
  try {
    const s = JSON.stringify(obj ?? fallback);
    if (s.length <= maxLen) return s;
  } catch {}
  return JSON.stringify(fallback);
}

function safeJsonParse(raw, fallback) {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function buildProgressPayload(uid, snapshot) {
  const marks = snapshot.marks && typeof snapshot.marks === 'object' ? snapshot.marks : {};
  const lastRead = snapshot.lastRead && typeof snapshot.lastRead === 'object' ? snapshot.lastRead : null;
  const recent = Array.isArray(snapshot.recent) ? snapshot.recent.slice(0, 8) : [];
  const streak = snapshot.streak && typeof snapshot.streak === 'object' ? snapshot.streak : {};
  const theme = snapshot.theme === 'dark' ? 'dark' : 'light';

  return {
    ownerId: uid,
    marksJson: boundJson(marks, 150000, {}),
    lastReadJson: boundJson(lastRead, 8000, null),
    recentJson: boundJson(recent, 40000, []),
    streakCount: clampInt(streak.count, 0, 10000),
    streakLastDate: safeIsoDate(streak.lastDate),
    streakTodayDone: clampInt(streak.todayDone, 0, 1000),
    theme,
    deviceLabel: getDeviceLabel().slice(0, 80),
    updatedAt: serverTimestamp()
  };
}

async function ensureUserProfile(user) {
  const ref = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(ref);
    const displayName = (user.displayName || 'BILAS Learner').slice(0, 120);
    const photoURL = safeHttpsUrl(user.photoURL || '');
    const email = user.emailVerified && user.email ? user.email.slice(0, 320) : '';

    if (!snap.exists()) {
      const payload = {
        uid: user.uid,
        displayName,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (email) payload.email = email;
      await setDoc(ref, payload);
    } else {
      const existing = snap.data() || {};
      if (existing.displayName !== displayName || (existing.photoURL || '') !== photoURL) {
        await setDoc(ref, {
          uid: existing.uid || user.uid,
          displayName,
          email: existing.email || '',
          photoURL,
          createdAt: existing.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function pushProgressNow() {
  if (!currentUser || !hasHydratedCloud || isApplyingRemote) return;
  const bridge = window.BilasSyncBridge;
  if (!bridge || typeof bridge.getLocalSnapshot !== 'function') return;

  const ref = doc(db, 'userProgress', currentUser.uid);
  const path = `userProgress/${currentUser.uid}`;
  lastSyncStatus = 'syncing';
  updateAccountUI();

  try {
    const payload = buildProgressPayload(currentUser.uid, bridge.getLocalSnapshot());
    await setDoc(ref, payload);
    lastSyncStatus = 'synced';
    lastSyncError = '';
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
  updateAccountUI();
}

function schedulePush() {
  if (!currentUser || !hasHydratedCloud || isApplyingRemote) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushProgressNow();
  }, 350);
}

async function attachProgressSync(user) {
  progressUnsub?.();
  progressUnsub = null;
  hasHydratedCloud = false;

  const ref = doc(db, 'userProgress', user.uid);
  const path = `userProgress/${user.uid}`;
  lastSyncStatus = 'syncing';
  updateAccountUI();

  // First check whether a cloud document already exists so we merge cleanly on initial login
  try {
    const initialSnap = await getDoc(ref);
    const bridge = window.BilasSyncBridge;

    if (initialSnap.exists() && bridge) {
      const data = initialSnap.data() || {};
      const local = bridge.getLocalSnapshot();
      const cloudMarks = safeJsonParse(data.marksJson, {});
      const cloudLastRead = safeJsonParse(data.lastReadJson, null);
      const cloudRecent = safeJsonParse(data.recentJson, []);

      // Merge local marks that are not yet in cloud so nothing is lost on first sign-in
      const mergedMarks = { ...local.marks, ...cloudMarks };
      const hadExtraLocal = Object.keys(local.marks || {}).some(k => !(k in cloudMarks));

      isApplyingRemote = true;
      bridge.applyRemoteSnapshot({
        marks: mergedMarks,
        lastRead: cloudLastRead || local.lastRead,
        recent: (Array.isArray(cloudRecent) && cloudRecent.length > 0) ? cloudRecent : local.recent,
        streak: {
          count: Math.max(Number(data.streakCount) || 0, Number(local.streak?.count) || 1),
          lastDate: data.streakLastDate || local.streak?.lastDate || '',
          todayDone: Math.max(Number(data.streakTodayDone) || 0, Number(local.streak?.todayDone) || 0)
        },
        theme: data.theme || local.theme
      });
      isApplyingRemote = false;

      hasHydratedCloud = true;
      lastSyncStatus = 'synced';
      updateAccountUI();

      if (hadExtraLocal) {
        await pushProgressNow();
      }
    } else if (bridge) {
      hasHydratedCloud = true;
      await pushProgressNow();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    hasHydratedCloud = true; // allow retry on next write
  }

  // Real-time listener: instant sync across 2+ phones!
  progressUnsub = onSnapshot(
    ref,
    { includeMetadataChanges: false },
    (snap) => {
      if (!snap.exists() || snap.metadata.hasPendingWrites) return;
      const bridge = window.BilasSyncBridge;
      if (!bridge) return;
      const data = snap.data() || {};
      isApplyingRemote = true;
      try {
        bridge.applyRemoteSnapshot({
          marks: safeJsonParse(data.marksJson, {}),
          lastRead: safeJsonParse(data.lastReadJson, null),
          recent: safeJsonParse(data.recentJson, []),
          streak: {
            count: Number(data.streakCount) || 1,
            lastDate: data.streakLastDate || '',
            todayDone: Number(data.streakTodayDone) || 0
          },
          theme: data.theme === 'dark' ? 'dark' : 'light'
        });
      } finally {
        isApplyingRemote = false;
      }
      lastSyncStatus = 'synced';
      lastSyncError = '';
      updateAccountUI();
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

/* ------------------------------------------------------------------------
   Auth Actions (signInWithPopup + localhost guard + iframe fallback)
   ------------------------------------------------------------------------ */
function showBrowserFallback(message) {
  const el = document.getElementById('authErrorBox');
  if (!el) return;
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') standaloneUrl.hostname = 'localhost';
  el.innerHTML = `
    <p>${message}</p>
    <a class="auth-fallback-link" href="${standaloneUrl.toString()}" target="_blank" rel="noopener noreferrer">
      ব্রাউজারে খুলে সাইন ইন করুন ↗
    </a>
  `;
  el.classList.remove('hidden');
}

function clearAuthError() {
  const el = document.getElementById('authErrorBox');
  if (!el) return;
  el.innerHTML = '';
  el.classList.add('hidden');
}

async function signInWithGoogle() {
  clearAuthError();

  // Firebase Auth authorizes localhost, not 127.0.0.1
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return;
  }

  // If inside embedded iframe preview, show direct link fallback alongside popup attempt
  const inIframe = (() => {
    try { return window.self !== window.top; } catch { return true; }
  })();

  const btn = document.getElementById('googleSignInBtn');
  if (btn) btn.disabled = true;

  try {
    await signInWithPopup(auth, provider);
    try { localStorage.setItem(WELCOME_DISMISSED_KEY, 'true'); } catch {}
    closeAuthModal();
    window.BilasSyncBridge?.toast?.('সাইন ইন সফল! ২-মোবাইল সিঙ্ক চালু হয়েছে ✓');
  } catch (err) {
    const code = err?.code || '';
    if (
      inIframe ||
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      showBrowserFallback(
        code === 'auth/unauthorized-domain'
          ? 'এই ডোমেইনটি অনুমোদিত হতে ~৬০ সেকেন্ড লাগতে পারে অথবা নিচের লিংক দিয়ে সরাসরি ব্রাউজারে খুলুন।'
          : 'পপ-আপ ব্লক হয়েছে বা বন্ধ করা হয়েছে। নিরাপদে লগইন করতে নিচের লিংক দিয়ে ব্রাউজারে খুলুন।'
      );
    } else {
      const box = document.getElementById('authErrorBox');
      if (box) {
        box.textContent = 'সাইন ইন করা যায়নি। আবার চেষ্টা করুন।';
        box.classList.remove('hidden');
      }
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function signOutUser() {
  clearTimeout(pushTimer);
  progressUnsub?.();
  progressUnsub = null;
  hasHydratedCloud = false;
  await fbSignOut(auth);
  lastSyncStatus = 'offline';
  closeAuthModal();
  window.BilasSyncBridge?.toast?.('সাইন আউট হয়েছে');
}

/* ------------------------------------------------------------------------
   UI Binding & Modal Controls
   ------------------------------------------------------------------------ */
function openAuthModal() {
  clearAuthError();
  updateAccountUI();
  document.getElementById('authModal')?.classList.add('active');
}

function closeAuthModal() {
  document.getElementById('authModal')?.classList.remove('active');
  try { localStorage.setItem(WELCOME_DISMISSED_KEY, 'true'); } catch {}
}

function updateAccountUI() {
  const topBtn = document.getElementById('accountBtn');
  const signedOutView = document.getElementById('authSignedOutView');
  const signedInView = document.getElementById('authSignedInView');

  if (topBtn) {
    if (currentUser) {
      const photo = safeHttpsUrl(currentUser.photoURL || '');
      const initial = (currentUser.displayName || 'U').trim().charAt(0).toUpperCase();
      const dotCls = lastSyncStatus === 'error' ? 'sync-dot is-err' : lastSyncStatus === 'syncing' ? 'sync-dot is-sync' : 'sync-dot';
      topBtn.innerHTML = photo
        ? `<img src="${photo}" alt="Profile" class="account-avatar"><span class="${dotCls}"></span>`
        : `<span class="account-initial">${initial}</span><span class="${dotCls}"></span>`;
      topBtn.setAttribute('aria-label', 'অ্যাকাউন্ট ও সিঙ্ক সেটিংস');
    } else {
      topBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
      topBtn.setAttribute('aria-label', 'সাইন ইন করুন');
    }
  }

  if (signedOutView && signedInView) {
    if (currentUser) {
      signedOutView.classList.add('hidden');
      signedInView.classList.remove('hidden');

      const nameEl = document.getElementById('profileName');
      const emailEl = document.getElementById('profileEmail');
      const avatarEl = document.getElementById('profileAvatar');
      const statusEl = document.getElementById('profileSyncStatus');

      if (nameEl) nameEl.textContent = currentUser.displayName || 'BILAS Learner';
      if (emailEl) emailEl.textContent = currentUser.email || '';
      if (avatarEl) {
        const photo = safeHttpsUrl(currentUser.photoURL || '');
        if (photo) {
          avatarEl.innerHTML = `<img src="${photo}" alt="Profile">`;
        } else {
          avatarEl.textContent = (currentUser.displayName || 'U').trim().charAt(0).toUpperCase();
        }
      }
      if (statusEl) {
        if (lastSyncStatus === 'synced') {
          statusEl.textContent = '✓ রিয়েল-টাইম ক্লাউড সিঙ্ক চালু (সব মোবাইলে এক সাথে আপডেট)';
          statusEl.className = 'sync-status-pill is-ok';
        } else if (lastSyncStatus === 'syncing') {
          statusEl.textContent = '⟳ ক্লাউডের সাথে সিঙ্ক হচ্ছে...';
          statusEl.className = 'sync-status-pill is-sync';
        } else if (lastSyncStatus === 'error') {
          statusEl.textContent = `⚠ সিঙ্ক সমস্যা: ${lastSyncError || 'আবার চেষ্টা করুন'}`;
          statusEl.className = 'sync-status-pill is-err';
        } else {
          statusEl.textContent = 'অফলাইন মোড';
          statusEl.className = 'sync-status-pill';
        }
      }
    } else {
      signedOutView.classList.remove('hidden');
      signedInView.classList.add('hidden');
    }
  }
}

function initCloudSync() {
  document.getElementById('accountBtn')?.addEventListener('click', openAuthModal);
  document.getElementById('authCloseBtn')?.addEventListener('click', closeAuthModal);
  document.getElementById('authSkipBtn')?.addEventListener('click', closeAuthModal);
  document.getElementById('googleSignInBtn')?.addEventListener('click', signInWithGoogle);
  document.getElementById('authSyncNowBtn')?.addEventListener('click', async () => {
    await pushProgressNow();
    window.BilasSyncBridge?.toast?.('ক্লাউডে সিঙ্ক সম্পন্ন ✓');
  });
  document.getElementById('authSignOutBtn')?.addEventListener('click', signOutUser);

  const modal = document.getElementById('authModal');
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeAuthModal();
  });

  onAuthStateChanged(auth, async (user) => {
    currentUser = user || null;
    if (user) {
      updateAccountUI();
      await ensureUserProfile(user);
      await attachProgressSync(user);
    } else {
      progressUnsub?.();
      progressUnsub = null;
      hasHydratedCloud = false;
      lastSyncStatus = 'offline';
      updateAccountUI();

      // Show sleek welcome/login modal once for first-time guests (dismissible)
      let dismissed = false;
      try { dismissed = localStorage.getItem(WELCOME_DISMISSED_KEY) === 'true'; } catch {}
      if (!dismissed) {
        setTimeout(() => {
          if (!currentUser && !document.getElementById('authModal')?.classList.contains('active')) {
            openAuthModal();
          }
        }, 550);
      }
    }
  });

  updateAccountUI();
}

window.BilasCloud = {
  signIn: signInWithGoogle,
  signOut: signOutUser,
  pushNow: pushProgressNow,
  schedulePush,
  openAuthModal,
  closeAuthModal,
  getUser: () => currentUser
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCloudSync);
} else {
  initCloudSync();
}
