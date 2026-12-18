import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import SearchableSelect from '../components/common/SearchableSelect.jsx';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import api from '../services/api.js';

const initialForm = {
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  role: 'Donor',
};

export default function SignupPage() {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const { data } = await api.post('/auth/signup', form);
      navigate('/login', {
        replace: true,
        state: { message: data.message },
      });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || 'Could not create your account.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <section className="auth-signup-content">
        <p className="auth-eyebrow">Create an account</p>
        <h1>Sign up</h1>
        <ErrorMessage message={error} />
        <form className="auth-form auth-signup-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="first_name">First name</label>
            <input
              id="first_name"
              autoComplete="given-name"
              name="first_name"
              onChange={updateField}
              required
              value={form.first_name}
            />
          </div>
          <div className="auth-field">
            <label htmlFor="last_name">Last name</label>
            <input
              id="last_name"
              autoComplete="family-name"
              name="last_name"
              onChange={updateField}
              required
              value={form.last_name}
            />
          </div>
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
            <label htmlFor="password">Password (at least 8 characters)</label>
            <div className="auth-password-wrap">
              <input
                id="password"
                autoComplete="new-password"
                minLength={8}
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
          <div className="auth-field">
            <label htmlFor="role">Account type</label>
            <SearchableSelect
              id="role"
              name="role"
              onChange={updateField}
              value={form.role}
              options={['Donor', 'Volunteer', 'Receiver'].map((role) => ({ value: role, label: role }))}
              clearable={false}
              placeholder="Select account type"
            />
          </div>
          <button className="auth-submit-button" disabled={submitting} type="submit">
            {submitting ? 'Creating account...' : 'Create account'}
            {!submitting && <span aria-hidden="true"> →</span>}
          </button>
        </form>
        <p className="auth-footnote">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </AuthLayout>
  );
}
