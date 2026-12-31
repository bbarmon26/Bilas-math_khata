/* ==========================================================================
   BILAS ACADEMY — Secure Firebase Auth & Real-Time Firestore Sync
   Google Sign-In (signInWithPopup) • Named Enterprise DB (bilas-academy-db)
   Real-time 2-phone cross-device sync + Editable Profile (Name/Bio/Photo)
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
const AVATAR_DATA_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_AVATAR_LEN = 62000;

let currentUser = null;
let progressUnsub = null;
let pushTimer = null;
let isApplyingRemote = false;
let hasHydratedCloud = false;
let lastSyncStatus = 'offline'; // 'offline' | 'syncing' | 'synced' | 'error'
let lastSyncError = '';

// Local draft state for profile editor so typing isn't clobbered by snapshots
let draftAvatarDataUrl = null; // null = unchanged, '' = removed, string = new data URL
let profileFormDirty = false;
let guestProfileMode = false;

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

function safeAvatarDataUrl(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.length <= 65000 && AVATAR_DATA_RE.test(trimmed)) return trimmed;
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

function sanitizeProfile(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  return {
    displayName: String(p.displayName || '').trim().slice(0, 60),
    targetExam: String(p.targetExam || '').trim().slice(0, 60),
    bio: String(p.bio || '').trim().slice(0, 140),
    avatarDataUrl: safeAvatarDataUrl(p.avatarDataUrl || '')
  };
}

function getEffectiveProfile() {
  const bridge = window.BilasSyncBridge;
  const custom = sanitizeProfile(bridge?.getCustomProfile?.());
  const displayName = custom.displayName || currentUser?.displayName || 'BILAS শিক্ষার্থী';
  const avatar = custom.avatarDataUrl || safeHttpsUrl(currentUser?.photoURL || '');
  return {
    displayName,
    targetExam: custom.targetExam,
    bio: custom.bio,
    avatarDataUrl: custom.avatarDataUrl,
    effectiveAvatar: avatar,
    custom
  };
}

function hasCustomProfileData(p) {
  return Boolean(p && (p.displayName || p.targetExam || p.bio || p.avatarDataUrl));
}

function buildProgressPayload(uid, snapshot) {
  const marks = snapshot.marks && typeof snapshot.marks === 'object' ? snapshot.marks : {};
  const lastRead = snapshot.lastRead && typeof snapshot.lastRead === 'object' ? snapshot.lastRead : null;
  const recent = Array.isArray(snapshot.recent) ? snapshot.recent.slice(0, 8) : [];
  const streak = snapshot.streak && typeof snapshot.streak === 'object' ? snapshot.streak : {};
  const profile = sanitizeProfile(snapshot.profile);
  const theme = snapshot.theme === 'dark' ? 'dark' : 'light';

  return {
    ownerId: uid,
    marksJson: boundJson(marks, 150000, {}),
    lastReadJson: boundJson(lastRead, 8000, null),
    recentJson: boundJson(recent, 40000, []),
    profileJson: boundJson(profile, 80000, {}),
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

  try {
    const initialSnap = await getDoc(ref);
    const bridge = window.BilasSyncBridge;

    if (initialSnap.exists() && bridge) {
      const data = initialSnap.data() || {};
      const local = bridge.getLocalSnapshot();
      const cloudMarks = safeJsonParse(data.marksJson, {});
      const cloudLastRead = safeJsonParse(data.lastReadJson, null);
      const cloudRecent = safeJsonParse(data.recentJson, []);
      const cloudProfile = sanitizeProfile(safeJsonParse(data.profileJson, null));
      const localProfile = sanitizeProfile(local.profile);

      // Prefer cloud profile if it has custom data; otherwise keep local custom profile and push up
      const useCloudProfile = hasCustomProfileData(cloudProfile);
      const mergedProfile = useCloudProfile ? cloudProfile : localProfile;
      const hadExtraLocalProfile = !useCloudProfile && hasCustomProfileData(localProfile);

      const mergedMarks = { ...local.marks, ...cloudMarks };
      const hadExtraLocal = Object.keys(local.marks || {}).some(k => !(k in cloudMarks));

      isApplyingRemote = true;
      bridge.applyRemoteSnapshot({
        marks: mergedMarks,
        lastRead: cloudLastRead || local.lastRead,
        recent: (Array.isArray(cloudRecent) && cloudRecent.length > 0) ? cloudRecent : local.recent,
        profile: mergedProfile,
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

      if (hadExtraLocal || hadExtraLocalProfile) {
        await pushProgressNow();
      }
    } else if (bridge) {
      hasHydratedCloud = true;
      await pushProgressNow();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    hasHydratedCloud = true;
  }

  // Real-time listener: instant sync across 2+ phones
  progressUnsub = onSnapshot(
    ref,
    { includeMetadataChanges: false },
    (snap) => {
      if (!snap.exists() || snap.metadata.hasPendingWrites) return;
      const bridge = window.BilasSyncBridge;
      if (!bridge) return;
      const data = snap.data() || {};
      const cloudProfile = data.profileJson !== undefined
        ? sanitizeProfile(safeJsonParse(data.profileJson, {}))
        : null;

      isApplyingRemote = true;
      try {
        bridge.applyRemoteSnapshot({
          marks: safeJsonParse(data.marksJson, {}),
          lastRead: safeJsonParse(data.lastReadJson, null),
          recent: safeJsonParse(data.recentJson, []),
          ...(cloudProfile ? { profile: cloudProfile } : {}),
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
   Avatar Image Compression (Canvas center-crop -> compact JPEG data URL)
   ------------------------------------------------------------------------ */
function compressAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(jpeg|jpg|png|webp|gif|bmp)$/i.test(file.type || '')) {
      reject(new Error('শুধুমাত্র ছবি (JPG, PNG বা WebP) আপলোড করুন।'));
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      reject(new Error('ছবিটি অনেক বড় (সর্বোচ্চ ১২ MB)।'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবি পড়া যায়নি।'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ছবিটি প্রসেস করা যায়নি।'));
      img.onload = () => {
        const attempts = [
          { size: 160, quality: 0.78 },
          { size: 160, quality: 0.62 },
          { size: 144, quality: 0.56 },
          { size: 128, quality: 0.50 },
          { size: 112, quality: 0.45 }
        ];
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        for (const a of attempts) {
          const canvas = document.createElement('canvas');
          canvas.width = a.size;
          canvas.height = a.size;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, a.size, a.size);
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, a.size, a.size);
          const dataUrl = canvas.toDataURL('image/jpeg', a.quality);
          if (dataUrl.length <= MAX_AVATAR_LEN && AVATAR_DATA_RE.test(dataUrl)) {
            resolve(dataUrl);
            return;
          }
        }
        reject(new Error('ছবিটি আরও ছোট করে আবার চেষ্টা করুন।'));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function renderAvatarInto(el, avatarSrc, displayName, imgClassName = '') {
  if (!el) return;
  el.textContent = '';
  if (avatarSrc) {
    const img = document.createElement('img');
    img.src = avatarSrc;
    img.alt = 'Profile';
    if (imgClassName) img.className = imgClassName;
    img.onerror = () => {
      el.textContent = (displayName || 'B').trim().charAt(0).toUpperCase();
    };
    el.appendChild(img);
  } else {
    el.textContent = (displayName || 'B').trim().charAt(0).toUpperCase();
  }
}

function populateProfileForm(force = false) {
  if (profileFormDirty && !force) return;
  const eff = getEffectiveProfile();
  const nameInput = document.getElementById('profileNameInput');
  const targetInput = document.getElementById('profileTargetInput');
  const bioInput = document.getElementById('profileBioInput');
  const removeBtn = document.getElementById('profileRemovePhotoBtn');

  if (nameInput) nameInput.value = eff.custom.displayName || (currentUser?.displayName || '');
  if (targetInput) targetInput.value = eff.custom.targetExam || '';
  if (bioInput) bioInput.value = eff.custom.bio || '';

  const previewAvatar = draftAvatarDataUrl !== null ? draftAvatarDataUrl : eff.effectiveAvatar;
  renderAvatarInto(document.getElementById('profileAvatar'), previewAvatar, nameInput?.value || eff.displayName);

  if (removeBtn) {
    const hasCustomPhoto = draftAvatarDataUrl !== null ? Boolean(draftAvatarDataUrl) : Boolean(eff.custom.avatarDataUrl);
    removeBtn.classList.toggle('hidden', !hasCustomPhoto);
  }
  if (force) {
    draftAvatarDataUrl = null;
    profileFormDirty = false;
  }
}

async function handleAvatarChange(e) {
  const file = e.target?.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await compressAvatarFile(file);
    draftAvatarDataUrl = dataUrl;
    profileFormDirty = true;
    const nameVal = document.getElementById('profileNameInput')?.value || getEffectiveProfile().displayName;
    renderAvatarInto(document.getElementById('profileAvatar'), dataUrl, nameVal);
    document.getElementById('profileRemovePhotoBtn')?.classList.remove('hidden');
    window.BilasSyncBridge?.toast?.('ছবি প্রস্তুত! "সংরক্ষণ করুন" চাপুন');
  } catch (err) {
    window.BilasSyncBridge?.toast?.(err?.message || 'ছবি আপলোড করা যায়নি');
  } finally {
    e.target.value = '';
  }
}

function handleRemoveAvatar() {
  draftAvatarDataUrl = '';
  profileFormDirty = true;
  const fallback = safeHttpsUrl(currentUser?.photoURL || '');
  const nameVal = document.getElementById('profileNameInput')?.value || getEffectiveProfile().displayName;
  renderAvatarInto(document.getElementById('profileAvatar'), fallback, nameVal);
  document.getElementById('profileRemovePhotoBtn')?.classList.add('hidden');
}

async function handleProfileSave(e) {
  e.preventDefault();
  const bridge = window.BilasSyncBridge;
  if (!bridge || typeof bridge.setCustomProfile !== 'function') return;

  const saveBtn = document.getElementById('profileSaveBtn');
  if (saveBtn) saveBtn.disabled = true;

  try {
    const existing = sanitizeProfile(bridge.getCustomProfile?.());
    const nextAvatar = draftAvatarDataUrl !== null ? draftAvatarDataUrl : existing.avatarDataUrl;
    const nextProfile = {
      displayName: (document.getElementById('profileNameInput')?.value || '').trim().slice(0, 60),
      targetExam: (document.getElementById('profileTargetInput')?.value || '').trim().slice(0, 60),
      bio: (document.getElementById('profileBioInput')?.value || '').trim().slice(0, 140),
      avatarDataUrl: nextAvatar
    };

    bridge.setCustomProfile(nextProfile);
    draftAvatarDataUrl = null;
    profileFormDirty = false;
    updateAccountUI();

    if (currentUser) {
      await pushProgressNow();
      window.BilasSyncBridge?.toast?.('প্রোফাইল সেভ ও সিঙ্ক হয়েছে ✓');
    } else {
      window.BilasSyncBridge?.toast?.('প্রোফাইল লোকালি সেভ হয়েছে ✓');
    }
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

/* ------------------------------------------------------------------------
   Auth Actions (signInWithPopup + localhost guard + iframe fallback)
   ------------------------------------------------------------------------ */
function showBrowserFallback(message) {
  const el = document.getElementById('authErrorBox');
  if (!el) return;
  el.textContent = '';
  const p = document.createElement('p');
  p.textContent = message;
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') standaloneUrl.hostname = 'localhost';
  const a = document.createElement('a');
  a.className = 'auth-fallback-link';
  a.href = standaloneUrl.toString();
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = 'ব্রাউজারে খুলে সাইন ইন করুন ↗';
  el.appendChild(p);
  el.appendChild(a);
  el.classList.remove('hidden');
}

function clearAuthError() {
  const el = document.getElementById('authErrorBox');
  if (!el) return;
  el.textContent = '';
  el.classList.add('hidden');
}

async function signInWithGoogle() {
  clearAuthError();

  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return;
  }

  const inIframe = (() => {
    try { return window.self !== window.top; } catch { return true; }
  })();

  const btn = document.getElementById('googleSignInBtn');
  if (btn) btn.disabled = true;

  try {
    await signInWithPopup(auth, provider);
    try { localStorage.setItem(WELCOME_DISMISSED_KEY, 'true'); } catch {}
    guestProfileMode = false;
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
  profileFormDirty = false;
  draftAvatarDataUrl = null;
  guestProfileMode = false;
  await fbSignOut(auth);
  lastSyncStatus = 'offline';
  closeAuthModal();
  window.BilasSyncBridge?.toast?.('সাইন আউট হয়েছে');
}

/* ------------------------------------------------------------------------
   UI Binding & Modal Controls (Full-Screen Login vs Profile Editor)
   ------------------------------------------------------------------------ */
function syncAuthThemeColor(isOpen, isLoginMode) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  if (isOpen && isLoginMode) {
    meta.setAttribute('content', isDark ? '#070b14' : '#eaf2ff');
  } else {
    meta.setAttribute('content', isDark ? '#070b14' : '#f2f5fb');
  }
}

function openAuthModal() {
  clearAuthError();
  guestProfileMode = false;
  draftAvatarDataUrl = null;
  profileFormDirty = false;
  populateProfileForm(true);
  updateAccountUI();
  const modal = document.getElementById('authModal');
  modal?.classList.add('active');
  document.body.style.overflow = 'hidden';
  syncAuthThemeColor(true, !currentUser && !guestProfileMode);
}

function closeAuthModal() {
  const modal = document.getElementById('authModal');
  modal?.classList.remove('active');
  document.body.style.overflow = '';
  guestProfileMode = false;
  profileFormDirty = false;
  draftAvatarDataUrl = null;
  try { localStorage.setItem(WELCOME_DISMISSED_KEY, 'true'); } catch {}
  syncAuthThemeColor(false, false);
}

function updateAccountUI() {
  const topBtn = document.getElementById('accountBtn');
  const modal = document.getElementById('authModal');
  const signedOutView = document.getElementById('authSignedOutView');
  const signedInView = document.getElementById('authSignedInView');
  const eff = getEffectiveProfile();

  if (topBtn) {
    topBtn.textContent = '';
    if (currentUser || hasCustomProfileData(eff.custom)) {
      if (eff.effectiveAvatar) {
        const img = document.createElement('img');
        img.src = eff.effectiveAvatar;
        img.alt = 'Profile';
        img.className = 'account-avatar';
        img.onerror = () => {
          topBtn.textContent = '';
          const span = document.createElement('span');
          span.className = 'account-initial';
          span.textContent = eff.displayName.trim().charAt(0).toUpperCase();
          topBtn.appendChild(span);
        };
        topBtn.appendChild(img);
      } else {
        const span = document.createElement('span');
        span.className = 'account-initial';
        span.textContent = eff.displayName.trim().charAt(0).toUpperCase();
        topBtn.appendChild(span);
      }
      if (currentUser) {
        const dot = document.createElement('span');
        dot.className = lastSyncStatus === 'error' ? 'sync-dot is-err' : lastSyncStatus === 'syncing' ? 'sync-dot is-sync' : 'sync-dot';
        topBtn.appendChild(dot);
      }
      topBtn.setAttribute('aria-label', 'প্রোফাইল ও সিঙ্ক সেটিংস');
    } else {
      topBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
      topBtn.setAttribute('aria-label', 'সাইন ইন করুন');
    }
  }

  const showProfileView = Boolean(currentUser) || guestProfileMode;
  if (modal) {
    modal.classList.toggle('is-login-screen', !showProfileView);
    modal.classList.toggle('is-profile-sheet', showProfileView);
  }

  if (signedOutView && signedInView) {
    if (showProfileView) {
      signedOutView.classList.add('hidden');
      signedInView.classList.remove('hidden');

      const nameEl = document.getElementById('profileName');
      const emailEl = document.getElementById('profileEmail');
      const targetBadge = document.getElementById('profileTargetBadge');
      const statusEl = document.getElementById('profileSyncStatus');
      const syncBtn = document.getElementById('authSyncNowBtn');
      const signOutBtn = document.getElementById('authSignOutBtn');
      const backLoginBtn = document.getElementById('guestBackToLoginBtn');

      if (nameEl) nameEl.textContent = eff.displayName;
      if (emailEl) {
        emailEl.textContent = currentUser
          ? (currentUser.email || '')
          : 'গেস্ট মোড — প্রোফাইল এই ডিভাইসে সেভ থাকবে';
      }
      if (targetBadge) {
        if (eff.custom.targetExam) {
          targetBadge.textContent = `লক্ষ্য: ${eff.custom.targetExam}`;
          targetBadge.classList.remove('hidden');
        } else {
          targetBadge.classList.add('hidden');
        }
      }

      if (!profileFormDirty) {
        populateProfileForm(false);
      } else {
        const previewAvatar = draftAvatarDataUrl !== null ? draftAvatarDataUrl : eff.effectiveAvatar;
        const nameVal = document.getElementById('profileNameInput')?.value || eff.displayName;
        renderAvatarInto(document.getElementById('profileAvatar'), previewAvatar, nameVal);
      }

      if (statusEl) {
        if (!currentUser) {
          statusEl.textContent = 'লোকাল মোড • Google সাইন ইন করলে সব মোবাইলে সিঙ্ক হবে';
          statusEl.className = 'sync-status-pill';
        } else if (lastSyncStatus === 'synced') {
          statusEl.textContent = '✓ রিয়েল-টাইম ক্লাউড সিঙ্ক চালু';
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

      syncBtn?.classList.toggle('hidden', !currentUser);
      signOutBtn?.classList.toggle('hidden', !currentUser);
      backLoginBtn?.classList.toggle('hidden', Boolean(currentUser));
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

  document.getElementById('guestProfileSetupBtn')?.addEventListener('click', () => {
    guestProfileMode = true;
    populateProfileForm(true);
    updateAccountUI();
    syncAuthThemeColor(true, false);
  });

  document.getElementById('guestBackToLoginBtn')?.addEventListener('click', () => {
    guestProfileMode = false;
    profileFormDirty = false;
    draftAvatarDataUrl = null;
    updateAccountUI();
    syncAuthThemeColor(true, true);
  });

  document.getElementById('profilePhotoInput')?.addEventListener('change', handleAvatarChange);
  document.getElementById('profileRemovePhotoBtn')?.addEventListener('click', handleRemoveAvatar);
  document.getElementById('profileEditForm')?.addEventListener('submit', handleProfileSave);

  ['profileNameInput', 'profileTargetInput', 'profileBioInput'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => {
      profileFormDirty = true;
      if (id === 'profileNameInput') {
        const val = document.getElementById(id)?.value || '';
        const previewAvatar = draftAvatarDataUrl !== null ? draftAvatarDataUrl : getEffectiveProfile().effectiveAvatar;
        if (!previewAvatar) {
          renderAvatarInto(document.getElementById('profileAvatar'), '', val);
        }
      }
    });
  });

  document.getElementById('authSyncNowBtn')?.addEventListener('click', async () => {
    await pushProgressNow();
    window.BilasSyncBridge?.toast?.('ক্লাউডে সিঙ্ক সম্পন্ন ✓');
  });
  document.getElementById('authSignOutBtn')?.addEventListener('click', signOutUser);

  const modal = document.getElementById('authModal');
  modal?.addEventListener('click', (e) => {
    if (e.target === modal && modal.classList.contains('is-profile-sheet')) {
      closeAuthModal();
    }
  });

  onAuthStateChanged(auth, async (user) => {
    currentUser = user || null;
    if (user) {
      guestProfileMode = false;
      updateAccountUI();
      await ensureUserProfile(user);
      await attachProgressSync(user);
    } else {
      progressUnsub?.();
      progressUnsub = null;
      hasHydratedCloud = false;
      lastSyncStatus = 'offline';
      updateAccountUI();

      // Show sleek full-screen welcome/login page once for first-time guests (dismissible)
      let dismissed = false;
      try { dismissed = localStorage.getItem(WELCOME_DISMISSED_KEY) === 'true'; } catch {}
      if (!dismissed) {
        setTimeout(() => {
          if (!currentUser && !document.getElementById('authModal')?.classList.contains('active')) {
            openAuthModal();
          }
        }, 420);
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
  refreshUI: updateAccountUI,
  getUser: () => currentUser
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCloudSync);
} else {
  initCloudSync();
}
