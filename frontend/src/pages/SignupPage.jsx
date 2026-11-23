import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import Form from '../components/common/Form.jsx';
import InputField from '../components/common/InputField.jsx';
import PageContainer from '../components/common/PageContainer.jsx';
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
    <PageContainer>
      <section className="auth-card">
        <p className="eyebrow">Create an account</p>
        <h1>Sign up</h1>
        <ErrorMessage message={error} />
        <Form onSubmit={handleSubmit}>
          <InputField
            autoComplete="given-name"
            label="First name"
            name="first_name"
            onChange={updateField}
            required
            value={form.first_name}
          />
          <InputField
            autoComplete="family-name"
            label="Last name"
            name="last_name"
            onChange={updateField}
            required
            value={form.last_name}
          />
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
            autoComplete="new-password"
            label="Password (at least 8 characters)"
            minLength={8}
            name="password"
            onChange={updateField}
            required
            type="password"
            value={form.password}
          />
          <div className="input-field">
            <label htmlFor="role">Account type</label>
            <select
              id="role"
              name="role"
              onChange={updateField}
              value={form.role}
            >
              <option value="Donor">Donor</option>
              <option value="Volunteer">Volunteer</option>
              <option value="Receiver">Receiver</option>
            </select>
          </div>
          <Button disabled={submitting} type="submit">
            {submitting ? 'Creating account...' : 'Create account'}
          </Button>
        </Form>
        <p className="auth-footnote">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </PageContainer>
  );
}
