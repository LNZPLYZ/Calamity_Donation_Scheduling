import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(form);
      navigate('/dashboard', { replace: true });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || 'Could not sign in.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <section className="auth-login-content">
        <p className="auth-eyebrow">Welcome back</p>
        <h1>Sign in</h1>
        {location.state?.message && (
          <p className="auth-success-message" role="status">
            {location.state.message}
          </p>
        )}
        <ErrorMessage message={error} />
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              autoComplete="email"
              name="email"
              onChange={updateField}
              required
              type="email"
              value={form.email}
            />
          </div>
          <div className="auth-field">
            <label htmlFor="password">Password</label>
            <div className="auth-password-wrap">
              <input
                id="password"
                autoComplete="current-password"
                name="password"
                onChange={updateField}
                required
                type={showPassword ? 'text' : 'password'}
                value={form.password}
              />
              <button
                className="auth-password-toggle"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
          <button className="auth-submit-button" disabled={submitting} type="submit">
            {submitting ? 'Signing in...' : 'Sign in'}
            {!submitting && <span aria-hidden="true"> →</span>}
          </button>
        </form>
        <p className="auth-footnote">
          Need an account? <Link to="/signup">Sign up</Link>
        </p>
      </section>
    </AuthLayout>
  );
}
