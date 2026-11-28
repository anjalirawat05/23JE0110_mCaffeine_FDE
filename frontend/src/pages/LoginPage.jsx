import LoginForm from '../components/LoginForm.jsx';

export default function LoginPage({ auth }) {
  return (
    <main className="login-layout">
      <section className="login-story">
        <span className="eyebrow">PEP BRANDS / OPERATIONS</span>
        <h1>Every purchase.<br />A clear paper trail.</h1>
        <p>Read purchase orders, review the numbers, and keep every approval in one place.</p>
        <div className="brand-line">mCaffeine <span>×</span> HYPHEN</div>
      </section>
      <section className="login-panel"><div className="login-card">
        <span className="eyebrow">PURCHASE ORDER WORKSPACE</span>
        <h2>Welcome back</h2><p className="muted">Sign in with your assigned account.</p>
        <LoginForm onLogin={auth.login} busy={auth.busy} />
        {auth.error && <p className="alert error" role="alert">{auth.error}</p>}
      </div></section>
    </main>
  );
}
