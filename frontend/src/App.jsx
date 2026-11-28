import { useEffect, useState } from 'react';
import { useAuth } from './hooks/useAuth.js';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import PurchaseOrderPage from './pages/PurchaseOrderPage.jsx';

export default function App() {
  const auth = useAuth();
  const [route, setRoute] = useState(window.location.hash || '#/');
  const [upload, setUpload] = useState(null);
  useEffect(() => {
    const update = () => setRoute(window.location.hash || '#/');
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useEffect(() => { if (!auth.user) setUpload(null); }, [auth.user]);
  if (auth.checking) return <main className="loading-screen" role="status">Opening your workspace…</main>;
  if (!auth.user) return <LoginPage auth={auth} />;
  const match = route.match(/^#\/po\/([a-f0-9]{24}|new)$/i);
  function uploaded(data) { setUpload(data); window.location.hash = '/po/new'; }
  async function logout() { await auth.logout(); }

  return (
    <>
      <header className="app-header">
        <a className="wordmark" href="#/">PEP<span> / PO WORKSPACE</span></a>
        <div className="account"><span>{auth.user.username}</span>
          <span className="role-label">{auth.user.roles.join(' + ')}</span>
          <button className="secondary" onClick={logout} disabled={auth.busy}>
            {auth.busy ? 'Logging out…' : 'Log out'}</button></div>
      </header>
      {auth.error && <p className="alert error" role="alert">{auth.error}</p>}
      {match ? <PurchaseOrderPage key={auth.user.id} id={match[1]} upload={upload} user={auth.user}
        onCreated={(id) => { window.location.hash = `/po/${id}`; }} />
        : <DashboardPage key={auth.user.id} user={auth.user} onUpload={uploaded} />}
    </>
  );
}
