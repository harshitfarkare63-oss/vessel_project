import { useState } from 'react';
import { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    username: '',
    password: '',
    email: '',
    first_name: '',
    last_name: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError('');
  }

  function fillDemo(username, password) {
    setMode('login');
    setForm((prev) => ({ ...prev, username, password }));
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(form.username.trim(), form.password);
      } else {
        await register({
          username: form.username.trim(),
          password: form.password,
          email: form.email.trim(),
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
        });
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-wrapper">
        <div className="login-brand-panel">
          <div className="login-logo">⚓</div>
          <h1>Vessel Market Performance Analysis System</h1>
          <p>
            Track daily vessel hire rates against benchmark market rates across global shipping
            regions, backed by Django REST Framework and PostgreSQL.
          </p>

          <div className="demo-box">
            <h3>Demo Accounts (Click to Fill)</h3>
            <div className="demo-grid">
              <button
                type="button"
                className="demo-card"
                onClick={() => fillDemo('admin', 'Admin@1234')}
              >
                <span className="role-badge role-admin">Office Admin</span>
                <code>admin / Admin@1234</code>
                <small>Full CRUD + manage vessels &amp; regions</small>
              </button>
              <button
                type="button"
                className="demo-card"
                onClick={() => fillDemo('user', 'User@1234')}
              >
                <span className="role-badge role-user">Office User</span>
                <code>user / User@1234</code>
                <small>Read-only dashboard &amp; filters</small>
              </button>
            </div>
          </div>
        </div>

        <div className="login-form-panel">
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Register User
            </button>
          </div>

          <h2>{mode === 'login' ? 'Welcome back' : 'Create read-only account'}</h2>
          <p className="auth-hint">
            {mode === 'login'
              ? 'Sign in with your Office Admin or Office User credentials.'
              : 'New self-registered accounts are created with Office User (read-only) access.'}
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="auth-username">Username *</label>
              <input
                id="auth-username"
                type="text"
                placeholder="Enter username"
                value={form.username}
                onChange={(e) => updateField('username', e.target.value)}
                required
              />
            </div>

            {mode === 'register' && (
              <>
                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="auth-first">First Name</label>
                    <input
                      id="auth-first"
                      type="text"
                      placeholder="First name"
                      value={form.first_name}
                      onChange={(e) => updateField('first_name', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="auth-last">Last Name</label>
                    <input
                      id="auth-last"
                      type="text"
                      placeholder="Last name"
                      value={form.last_name}
                      onChange={(e) => updateField('last_name', e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="auth-email">Email</label>
                  <input
                    id="auth-email"
                    type="email"
                    placeholder="name@company.com"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label htmlFor="auth-password">Password *</label>
              <input
                id="auth-password"
                type="password"
                placeholder="Enter password"
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                required
                minLength={mode === 'register' ? 6 : undefined}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
