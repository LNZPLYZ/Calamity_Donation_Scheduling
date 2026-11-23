import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import Form from '../components/common/Form.jsx';
import InputField from '../components/common/InputField.jsx';
import PageContainer from '../components/common/PageContainer.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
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
    <PageContainer>
      <section className="auth-card">
        <p className="eyebrow">Welcome back</p>
        <h1>Sign in</h1>
        {location.state?.message && (
          <p className="success-message" role="status">
            {location.state.message}
          </p>
        )}
        <ErrorMessage message={error} />
        <Form onSubmit={handleSubmit}>
          <InputField
            autoComplete="email"
            label="Email"
            name="email"
            onChange={updateField}
            required
            type="email"
            value={form.email}
          />
          <InputField
            autoComplete="current-password"
            label="Password"
            name="password"
            onChange={updateField}
            required
            type="password"
            value={form.password}
          />
          <Button disabled={submitting} type="submit">
            {submitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </Form>
        <p className="auth-footnote">
          Need an account? <Link to="/signup">Sign up</Link>
        </p>
      </section>
    </PageContainer>
  );
}
