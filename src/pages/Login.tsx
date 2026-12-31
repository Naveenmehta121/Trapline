import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Icon, Page, useTitle } from '../components/ui';
import { Knight } from '../components/Knight';
import { allLines, traps } from '../lib/content';
import { FREE_LINES } from '../lib/site';
import hero from '../assets/hero.webp';
import { canLogIn, loadAuth, logIn, logInWithGoogle, resetPassword, sayError, signUp, useUser } from '../lib/account';

const Google = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden><path fill="#4285F4" d="M46 24.500c0-1.600-.1-3.100-.4-4.500H24v9h12.400a10.600 10.600 0 0 1-4.600 7v5.800h7.400c4.400-4 6.800-10 6.800-17.300z" /><path fill="#34A853" d="M24 47c6.200 0 11.400-2 15.200-5.500L31.800 36c-2 1.400-4.700 2.200-7.800 2.200-6 0-11-4-12.900-9.500H3.500v5.900A23 23 0 0 0 24 47z" /><path fill="#FBBC05" d="M11.100 28.500a13.800 13.800 0 0 1 0-9v-5.900H3.500a23 23 0 0 0 0 20.800z" /><path fill="#EA4335" d="M24 10c3.400 0 6.400 1.200 8.800 3.500l6.500-6.500A23 23 0 0 0 3.500 13.600l7.600 5.900C13 14 18 10 24 10z" /></svg>
);

/** `gate`: shown in place of a lesson when a guest has used the free lines. The lesson opens after the login. */
export default function Login({ fresh = false, gate = false }: { fresh?: boolean; gate?: boolean }) {
  useTitle(gate || fresh ? 'Sign up' : 'Log in');
  const user = useUser();
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>(fresh || gate ? 'up' : 'in');
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [sent, setSent] = useState(false), [show, setShow] = useState(false);
  // Load Firebase now: browsers block the Google window if it opens too long after the click.
  useEffect(() => { if (canLogIn) void loadAuth().catch(() => {}); }, []);
  if (user && !busy && !gate) return <Navigate to="/progress" replace />;
  const run = async (job: () => Promise<unknown>) => {
    setBusy(true); setErr('');
    try { await job(); } catch (e) { setErr(sayError(e)); }
    setBusy(false);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(mode === 'in' ? () => logIn(email.trim(), pass) : mode === 'up' ? () => signUp(name.trim(), email.trim(), pass) : async () => { await resetPassword(email.trim()); setSent(true); });
  };
  const go = (m: typeof mode) => { setMode(m); setErr(''); setSent(false); };
  return (
    <Page className="full login">
      {gate ? <aside className="gate"><p>You learned {FREE_LINES} lines. Keep going.</p><Knight mood="happy" talking={false} /></aside> : <aside><img src={hero} alt="" /><p>Play every line. Spring every trap.</p></aside>}
      <section>
        <h1>{mode === 'in' ? 'Welcome back' : mode === 'up' ? 'Create your free account' : 'Reset your password'}</h1>
        {mode === 'up' && <ul className="perks"><li><Icon n="check" size={18} />All {allLines.length} lines and {traps.length} traps</li><li><Icon n="check" size={18} />Completely free. No card, no paid plan</li>{gate && <li><Icon n="check" size={18} />The progress you made here stays</li>}</ul>}
        {!canLogIn && <p className="nudge" role="status">Accounts open soon.</p>}
        <form onSubmit={submit}>
          <fieldset disabled={busy || !canLogIn}>
            {mode !== 'reset' && <><button type="button" className="b2 google" onClick={() => void run(logInWithGoogle)}><Google />Continue with Google</button><p className="or">or use your email</p></>}
            {mode === 'up' && <label>Name<input id="login-name" autoComplete="nickname" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /></label>}
            <label>Email<input id="login-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            {mode !== 'reset' && <label htmlFor="login-pass">Password<span className="pass"><input id="login-pass" type={show ? 'text' : 'password'} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required minLength={mode === 'up' ? 8 : undefined} value={pass} onChange={(e) => setPass(e.target.value)} /><button type="button" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></span>{mode === 'up' && <small>At least 8 characters</small>}</label>}
            {err && <p className="err" role="alert">{err}</p>}
            {sent && <p className="nudge" role="status">If there is an account for {email.trim()}, a reset link is on its way.</p>}
            <button className="b2 main xl">{busy ? 'One moment…' : mode === 'in' ? 'Log in' : mode === 'up' ? 'Create account' : 'Send the link'}</button>
          </fieldset>
        </form>
        {mode === 'up' && <p className="fine">We keep your name and email so that you can log in. <Link to="/privacy">Privacy</Link></p>}
        <p className="swap">
          {mode === 'in' ? <><button onClick={() => go('up')}>Create a free account</button><button onClick={() => go('reset')}>Forgot your password?</button></> : <button onClick={() => go('in')}>{mode === 'up' ? 'I already have an account' : 'Back to log in'}</button>}
        </p>
      </section>
    </Page>
  );
}
