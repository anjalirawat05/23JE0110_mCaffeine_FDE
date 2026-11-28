import { useState } from 'react';

export default function LoginForm({ onLogin, busy }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    const succeeded = await onLogin(username, password);
    if (succeeded) setPassword('');
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Log in</h2>

      <p>
        <label htmlFor="username">Username</label>
        <br />
        <input
          id="username"
          name="username"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          maxLength={100}
          required
          disabled={busy}
        />
      </p>

      <p>
        <label htmlFor="password">Password</label>
        <br />
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          disabled={busy}
        />
      </p>

      <button type="submit" disabled={busy}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  );
}
