/**
 * Přihlášení a ukládání postupu.
 *  - S Firebase: přihlášení přes Google + Firestore (users/{uid}: e-mail, jméno, otevřená okénka, souhlas s newsletterem).
 *  - Bez Firebase (prázdný apiKey): ukázkový režim, přihlášení e-mailem bez ověření, data v localStorage.
 * Odpovědi z kvízů a her se nikam neukládají.
 */
import { FIREBASE, NEWSLETTER_CONSENT, firebaseEnabled } from './config';
import type { Progress, User } from './types';

const NEWSLETTER_KEY = 'oroom-newsletter-optin';
const LINK_EMAIL_KEY = 'oroom-link-email';
const LOCAL_USER = 'oroom-local-user';
const localKey = (uid: string, preview: boolean) => `oroom-progress-${preview ? 'nahled' : 'live'}-${uid}`;

export interface Backend {
  mode: 'firebase' | 'local';
  watch(cb: (u: User | null) => void): Promise<() => void>;
  signInGoogle(newsletter: boolean): Promise<void>;
  /** jen ukázkový režim bez Firebase */
  signInEmail(email: string, newsletter: boolean): Promise<void>;
  /** pošle přihlašovací odkaz do e-mailu (Firebase: přihlášení odkazem bez hesla) */
  sendEmailLink(email: string, newsletter: boolean): Promise<void>;
  /** uživatel přišel z odkazu v e-mailu, ale e-mail neznáme (otevřel ho na jiném zařízení) – je potřeba ho zadat */
  emailLinkNeedsEmail(): boolean;
  completeEmailLink(email: string): Promise<void>;
  signOut(): Promise<void>;
  load(u: User, preview: boolean): Promise<Progress>;
  markOpened(u: User, day: number, preview: boolean): Promise<void>;
  setNewsletter(u: User, v: boolean): Promise<void>;
  /** odpověď na jednorázovou nabídku newsletteru po otevření okénka */
  answerNewsletterOffer(u: User, v: boolean): Promise<void>;
  /** jen pro správce (ADMIN_EMAILS + firestore.rules) */
  exportData(): Promise<ExportData>;
}

export interface ContactRow { email: string; name: string; newsletter: boolean; consentStatus: string; newsletterAt: string; newsletterConsent: string; revokedAt: string; createdAt: string; lastSeenAt: string; opened: number }
export interface ExportData { contacts: ContactRow[] }

const EMPTY: Progress = { opened: {}, newsletter: false };

function localBackend(): Backend {
  let listener: ((u: User | null) => void) | null = null;
  const read = (): User | null => { try { return JSON.parse(localStorage.getItem(LOCAL_USER) || 'null'); } catch { return null; } };
  const getP = (u: User, p: boolean): Progress => { try { return { ...EMPTY, opened: {}, ...JSON.parse(localStorage.getItem(localKey(u.uid, p)) || '{}') }; } catch { return { ...EMPTY, opened: {} }; } };
  const setP = (u: User, p: boolean, v: Progress) => { try { localStorage.setItem(localKey(u.uid, p), JSON.stringify(v)); } catch { /* */ } };
  return {
    mode: 'local',
    async watch(cb) { listener = cb; cb(read()); return () => { listener = null; }; },
    async signInGoogle() { throw new Error('Přihlášení přes Google zatím není nastavené.'); },
    async signInEmail(email, newsletter) {
      const u: User = { uid: 'local:' + email.toLowerCase(), email: email.toLowerCase(), name: null };
      try { localStorage.setItem(LOCAL_USER, JSON.stringify(u)); } catch { /* */ }
      const p = getP(u, false); p.newsletter = p.newsletter || newsletter; setP(u, false, p);
      listener?.(u);
    },
    async sendEmailLink(email, newsletter) { await this.signInEmail(email, newsletter); },
    emailLinkNeedsEmail() { return false; },
    async completeEmailLink() { /* ukázkový režim */ },
    async signOut() { try { localStorage.removeItem(LOCAL_USER); } catch { /* */ } listener?.(null); },
    async load(u, preview) { return getP(u, preview); },
    async markOpened(u, day, preview) { const p = getP(u, preview); p.opened[day] ||= new Date().toISOString(); setP(u, preview, p); },
    async setNewsletter(u, v) { const p = getP(u, false); p.newsletter = v; setP(u, false, p); },
    async answerNewsletterOffer(u, v) { const p = getP(u, false); p.newsletter = p.newsletter || v; p.newsletterAsked = true; setP(u, false, p); },
    async exportData() { throw new Error('Export funguje až s nastaveným Firebase.'); },
  };
}

function firebaseBackend(): Backend {
  const sdk = (async () => {
    const [{ initializeApp, getApps }, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
    const app = getApps()[0] || initializeApp(FIREBASE);
    const a = auth.getAuth(app);
    a.languageCode = 'cs';
    return { a, auth, db: fs.getFirestore(app), fs };
  })();

  const toUser = (u: { uid: string; email: string | null; displayName: string | null }): User => ({ uid: u.uid, email: (u.email || '').toLowerCase(), name: u.displayName });
  const openedField = (preview: boolean) => (preview ? 'openedPreview' : 'opened');

  async function consentFields(v: boolean) {
    const { fs } = await sdk;
    return v
      ? { newsletter: true, newsletterAt: fs.serverTimestamp(), newsletterConsent: `${NEWSLETTER_CONSENT.version}: ${NEWSLETTER_CONSENT.text}` }
      : { newsletter: false, newsletterRevokedAt: fs.serverTimestamp() };
  }

  async function ensureProfile(u: User, newsletter: boolean) {
    const { db, fs } = await sdk;
    const ref = fs.doc(db, 'users', u.uid);
    const snap = await fs.getDoc(ref);
    const now = fs.serverTimestamp();
    const consent = newsletter ? { ...(await consentFields(true)), newsletterAsked: true } : {};
    if (!snap.exists()) await fs.setDoc(ref, { email: u.email, name: u.name, newsletter: false, createdAt: now, lastSeenAt: now, opened: {}, ...consent });
    else await fs.updateDoc(ref, { email: u.email, name: u.name, lastSeenAt: now, ...consent });
  }
  let linkNeedsEmail = false;
  async function finishLink(email: string) {
    const { a, auth } = await sdk;
    const res = await auth.signInWithEmailLink(a, email, location.href);
    await ensureProfile(toUser(res.user), pendingNewsletter());
    try { localStorage.removeItem(LINK_EMAIL_KEY); } catch { /* */ }
    linkNeedsEmail = false;
    // z adresy zmizí přihlašovací parametry (oobCode apod.)
    const url = new URL(location.href);
    ['apiKey', 'oobCode', 'mode', 'lang', 'continueUrl'].forEach((k) => url.searchParams.delete(k));
    history.replaceState(null, '', url);
  }
  const pendingNewsletter = () => { try { return localStorage.getItem(NEWSLETTER_KEY) === '1'; } catch { return false; } };

  return {
    mode: 'firebase',
    async watch(cb) {
      const { a, auth } = await sdk;
      // návrat z odkazu v e-mailu: pokud e-mail známe (stejné zařízení), přihlásíme automaticky
      if (auth.isSignInWithEmailLink(a, location.href)) {
        let known = '';
        try { known = localStorage.getItem(LINK_EMAIL_KEY) || ''; } catch { /* */ }
        if (known) await finishLink(known).catch(() => { linkNeedsEmail = true; });
        else linkNeedsEmail = true;
      }
      auth.getRedirectResult(a).then((r) => r?.user && ensureProfile(toUser(r.user), pendingNewsletter())).catch(() => {});
      return auth.onAuthStateChanged(a, (u) => cb(u ? toUser(u) : null));
    },
    async signInGoogle(newsletter) {
      const { a, auth } = await sdk;
      const provider = new auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        const res = await auth.signInWithPopup(a, provider);
        await ensureProfile(toUser(res.user), newsletter);
      } catch (e) {
        const code = (e as { code?: string }).code || '';
        if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
          try { localStorage.setItem(NEWSLETTER_KEY, newsletter ? '1' : '0'); } catch { /* */ }
          await auth.signInWithRedirect(a, provider);
          return;
        }
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') throw new Error('Přihlášení bylo zrušeno.');
        throw new Error(humanError(code));
      }
    },
    async signInEmail() { throw new Error('Přihlásit se jde přes Google nebo odkazem v e-mailu.'); },
    async sendEmailLink(email, newsletter) {
      const { a, auth } = await sdk;
      const url = new URL(location.href);
      ['apiKey', 'oobCode', 'mode', 'lang', 'continueUrl'].forEach((k) => url.searchParams.delete(k));
      try {
        await auth.sendSignInLinkToEmail(a, email, { url: url.origin + url.pathname + url.search, handleCodeInApp: true });
      } catch (e) {
        const code = (e as { code?: string }).code || '';
        if (code === 'auth/invalid-email') throw new Error('Zkontrolujte prosím e-mailovou adresu.');
        if (code === 'auth/quota-exceeded' || code === 'auth/too-many-requests') throw new Error('Dnes jsme poslali příliš mnoho odkazů. Přihlaste se prosím přes Google, nebo to zkuste později.');
        throw new Error(humanError(code));
      }
      try { localStorage.setItem(LINK_EMAIL_KEY, email); localStorage.setItem(NEWSLETTER_KEY, newsletter ? '1' : '0'); } catch { /* */ }
    },
    emailLinkNeedsEmail() { return linkNeedsEmail; },
    async completeEmailLink(email) {
      try { await finishLink(email.trim()); }
      catch (e) {
        const code = (e as { code?: string }).code || '';
        if (code === 'auth/invalid-action-code' || code === 'auth/expired-action-code') throw new Error('Odkaz už není platný. Nechte si poslat nový.');
        if (code === 'auth/invalid-email') throw new Error('Tento e-mail neodpovídá odkazu. Zadejte adresu, na kterou odkaz přišel.');
        throw new Error(humanError(code));
      }
    },
    async signOut() { const { a, auth } = await sdk; await auth.signOut(a); },
    async load(u, preview) {
      const { db, fs } = await sdk;
      const snap = await fs.getDoc(fs.doc(db, 'users', u.uid));
      if (!snap.exists()) { await ensureProfile(u, false); return { ...EMPTY, opened: {} }; }
      const d = snap.data();
      const raw = (d[openedField(preview)] || {}) as Record<string, { toDate?: () => Date } | string>;
      const opened: Record<number, string> = {};
      for (const [k, v] of Object.entries(raw)) opened[Number(k)] = typeof v === 'string' ? v : v?.toDate?.().toISOString() || '';
      return { opened, newsletter: !!d.newsletter, newsletterAsked: !!d.newsletterAsked };
    },
    async markOpened(u, day, preview) {
      const { db, fs } = await sdk;
      await fs.setDoc(fs.doc(db, 'users', u.uid), { [openedField(preview)]: { [day]: new Date().toISOString() } }, { merge: true });
    },
    async setNewsletter(u, v) {
      const { db, fs } = await sdk;
      await fs.setDoc(fs.doc(db, 'users', u.uid), { ...(await consentFields(v)), newsletterAsked: true }, { merge: true });
    },
    async answerNewsletterOffer(u, v) {
      const { db, fs } = await sdk;
      await fs.setDoc(fs.doc(db, 'users', u.uid), { ...(v ? await consentFields(true) : {}), newsletterAsked: true }, { merge: true });
    },
    async exportData() {
      const { db, fs } = await sdk;
      const iso = (v: unknown) => (v && typeof (v as { toDate?: () => Date }).toDate === 'function' ? (v as { toDate: () => Date }).toDate().toISOString() : typeof v === 'string' ? v : '');
      let users;
      try { users = await fs.getDocs(fs.collection(db, 'users')); }
      catch (e) {
        if ((e as { code?: string }).code === 'permission-denied') throw new Error('Tento účet nemá přístup ke kontaktům. Přidejte ho do ADMIN_EMAILS v config.ts i ve firestore.rules.');
        throw new Error('Data se nepodařilo načíst.');
      }
      const contacts: ContactRow[] = users.docs.map((d) => {
        const x = d.data();
        const consentStatus = x.newsletter ? 'souhlas' : x.newsletterRevokedAt ? 'odvolal' : x.newsletterAsked ? 'odmítl' : 'neodpověděl';
        return { email: x.email || '', name: x.name || '', newsletter: !!x.newsletter, consentStatus, newsletterAt: x.newsletter ? iso(x.newsletterAt) : '', newsletterConsent: x.newsletter ? x.newsletterConsent || '' : '', revokedAt: !x.newsletter ? iso(x.newsletterRevokedAt) : '', createdAt: iso(x.createdAt), lastSeenAt: iso(x.lastSeenAt), opened: Object.keys(x.opened || {}).length };
      }).sort((p, q) => p.createdAt.localeCompare(q.createdAt));
      return { contacts };
    },
  };
}

function humanError(code: string) {
  switch (code) {
    case 'auth/network-request-failed': return 'Nepodařilo se připojit. Zkontrolujte připojení k internetu.';
    case 'auth/too-many-requests':
    case 'auth/quota-exceeded': return 'Příliš mnoho pokusů. Zkuste to prosím za chvíli.';
    case 'auth/unauthorized-domain': return 'Tato doména zatím není ve Firebase povolená (Authentication → Settings → Authorized domains).';
    case 'auth/operation-not-allowed': return 'Tento způsob přihlášení není ve Firebase zapnutý.';
    case 'auth/invalid-continue-uri':
    case 'auth/unauthorized-continue-uri': return 'Tato adresa zatím není ve Firebase povolená (Authentication → Settings → Authorized domains).';
    default: return 'Přihlášení se nepodařilo. Zkuste to prosím znovu.';
  }
}

export const backend: Backend = firebaseEnabled() ? firebaseBackend() : localBackend();
