import { useEffect, useState } from 'react';
import { authService } from '../services/authService.js';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    function handleExpiry() {
      setUser(null);
      setError('Your login expired. Please sign in again.');
    }
    window.addEventListener('auth:expired', handleExpiry);
    return () => window.removeEventListener('auth:expired', handleExpiry);
  }, []);

  useEffect(() => {
    let active = true;

    authService.getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((failure) => {
        if (active && failure.status !== 401) {
          setError(failure.message);
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => { active = false; };
  }, []);

  async function login(username, password) {
    setBusy(true);
    setError('');

    try {
      const currentUser = await authService.login(username, password);
      setUser(currentUser);
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setError('');

    try {
      await authService.logout();
      setUser(null);
    } catch (failure) {
      if (failure.status === 401) {
        setUser(null);
      } else {
        setError(failure.message);
      }
    } finally {
      setBusy(false);
    }
  }

  return { user, checking, busy, error, login, logout };
}
