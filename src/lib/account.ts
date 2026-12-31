import { useSyncExternalStore } from 'react';
import type { Auth, User } from 'firebase/auth';
import { firebaseConfig } from '../firebase-config';

export type Account = { name: string; email: string };
const KEY = 'trapline.user', emulator = import.meta.env.VITE_AUTH_EMULATOR as string | undefined;
const config = emulator ? { apiKey: 'demo', authDomain: 'localhost', projectId: 'demo-trapline', appId: 'demo' } : firebaseConfig;
export const canLogIn = !!config.apiKey;

// The name is remembered so the page does not flicker while Firebase loads. Firebase itself keeps the session.
let user: Account | null = null;
try { user = canLogIn ? JSON.parse(localStorage.getItem(KEY) ?? 'null') : null; } catch { /* private mode */ }
const subs = new Set<() => void>();
function put(u: User | null) {
  user = u ? { name: u.displayName ?? '', email: u.email ?? '' } : null;
  try { if (user) localStorage.setItem(KEY, JSON.stringify(user)); else localStorage.removeItem(KEY); } catch { /* private mode */ }
  subs.forEach((f) => f());
}
export const useUser = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => user);

type Kit = typeof import('firebase/auth') & { auth: Auth };
let kit: Promise<Kit> | undefined;
/** Firebase is only downloaded when someone logs in or is already logged in. */
export const loadAuth = () => (kit ??= (async () => {
  const [{ initializeApp }, m] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const auth = m.getAuth(initializeApp(config));
  auth.useDeviceLanguage();
  if (emulator) m.connectAuthEmulator(auth, emulator, { disableWarnings: true });
  m.onAuthStateChanged(auth, put);
  return { ...m, auth };
})().catch((e) => { kit = undefined; throw e; }));
if (user) void loadAuth().catch(() => {});

export async function logInWithGoogle() { const k = await loadAuth(); await k.signInWithPopup(k.auth, new k.GoogleAuthProvider()); }
export async function logIn(email: string, password: string) { const k = await loadAuth(); await k.signInWithEmailAndPassword(k.auth, email, password); }
export async function signUp(name: string, email: string, password: string) {
  const k = await loadAuth();
  const { user: u } = await k.createUserWithEmailAndPassword(k.auth, email, password);
  await k.updateProfile(u, { displayName: name });
  put(u);
}
export async function resetPassword(email: string) { const k = await loadAuth(); await k.sendPasswordResetEmail(k.auth, email); }
export async function logOut() { const k = await loadAuth(); await k.signOut(k.auth); put(null); }

/** Firebase error codes in plain words. An empty string means there is nothing to say. */
export function sayError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const say: Record<string, string> = {
    'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '',
    'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
    'auth/email-already-in-use': 'There is already an account with this email. Log in instead.',
    'auth/invalid-email': 'That email address does not look right.',
    'auth/weak-password': 'Use at least 6 characters for the password.',
    'auth/invalid-credential': 'The email or password is not right.', 'auth/wrong-password': 'The email or password is not right.', 'auth/user-not-found': 'The email or password is not right.',
    'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
    'auth/network-request-failed': 'No connection. Check your internet and try again.',
  };
  return say[code] ?? 'Something went wrong. Please try again.';
}
