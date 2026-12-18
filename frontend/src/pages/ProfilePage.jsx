import { useEffect, useState } from 'react';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import SearchableSelect from '../components/common/SearchableSelect.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

const emptyProfile = {
  first_name: '',
  middle_name: '',
  last_name: '',
  suffix: '',
  email: '',
  birth_date: '',
  gender: '',
  contact_number: '',
  house_number: '',
  street: '',
  barangay: '',
  city_municipality: '',
  province: '',
  postal_code: '',
};

function toProfileForm(user) {
  const form = Object.fromEntries(
    Object.keys(emptyProfile).map((field) => [field, user?.[field] ?? '']),
  );
  form.birth_date = user?.birth_date ? String(user.birth_date).slice(0, 10) : '';
  return form;
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState(() => toProfileForm(user));
  const [savedForm, setSavedForm] = useState(() => toProfileForm(user));
  const [loading, setLoading] = useState(true);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    api.get('/auth/me')
      .then(({ data }) => {
        if (!active) return;
        const currentProfile = toProfileForm(data.data);
        setForm(currentProfile);
        setSavedForm(currentProfile);
        updateUser(data.data);
        setProfileLoaded(true);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message || 'Failed to load your profile.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [updateUser]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError('');
    setMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');

    try {
      const { data } = await api.patch('/auth/profile', form);
      const updatedProfile = toProfileForm(data.data);
      setForm(updatedProfile);
      setSavedForm(updatedProfile);
      updateUser(data.data);
      setMessage(data.message || 'Profile updated successfully.');
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || 'Failed to update your profile.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  const localToday = new Date();
  localToday.setMinutes(localToday.getMinutes() - localToday.getTimezoneOffset());
  const today = localToday.toISOString().slice(0, 10);
  const genderOptions = ['', 'Female', 'Male', 'Non-binary', 'Other', 'Prefer not to say'];

  return (
    <main className="page-container profile-page">
      <div className="page-header profile-page-header">
        <div>
          <p className="eyebrow">Account settings</p>
          <h1>My profile</h1>
          <p>Keep your contact and personal information up to date.</p>
        </div>
        <span className="profile-role">{user?.role || 'Account'}</span>
      </div>

      <ErrorMessage message={error} />
      {message && <p className="success-message profile-success" role="status">{message}</p>}

      {loading ? (
        <section className="profile-card" aria-live="polite">Loading your profile...</section>
      ) : !profileLoaded ? (
        <section className="profile-card">Your profile could not be loaded. Refresh and try again.</section>
      ) : (
        <form className="profile-card" onSubmit={handleSubmit}>
          <section className="profile-section">
            <div className="profile-section-heading">
              <h2>Personal information</h2>
              <p>Your name and sign-in email.</p>
            </div>
            <div className="profile-form-grid">
              <div className="input-field">
                <label htmlFor="first_name">First name</label>
                <input
                  id="first_name"
                  name="first_name"
                  autoComplete="given-name"
                  required
                  value={form.first_name}
                  onChange={updateField}
                />
              </div>
              <div className="input-field">
                <label htmlFor="middle_name">Middle name</label>
                <input
                  id="middle_name"
                  name="middle_name"
                  autoComplete="additional-name"
                  value={form.middle_name}
                  onChange={updateField}
                />
              </div>
              <div className="input-field">
                <label htmlFor="last_name">Last name</label>
                <input
                  id="last_name"
                  name="last_name"
                  autoComplete="family-name"
                  required
                  value={form.last_name}
                  onChange={updateField}
                />
              </div>
              <div className="input-field">
                <label htmlFor="suffix">Suffix</label>
                <input
                  id="suffix"
                  name="suffix"
                  autoComplete="honorific-suffix"
                  value={form.suffix}
                  onChange={updateField}
                />
              </div>
              <div className="input-field">
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={updateField}
                />
              </div>
              <div className="input-field">
                <label htmlFor="birth_date">Birth date</label>
                <input
                  id="birth_date"
                  name="birth_date"
                  type="date"
                  max={today}
                  autoComplete="bday"
                  value={form.birth_date}
                  onChange={updateField}
                />
              </div>
              <div className="input-field">
                <label htmlFor="gender">Gender</label>
                <SearchableSelect
                  id="gender"
                  name="gender"
                  value={form.gender}
                  onChange={updateField}
                  options={[
                    ...(!genderOptions.includes(form.gender) && form.gender
                      ? [{ value: form.gender, label: form.gender }]
                      : []),
                    { value: '', label: 'Prefer not to specify' },
                    ...genderOptions.slice(1).map((option) => ({ value: option, label: option })),
                  ]}
                  placeholder="Prefer not to specify"
                />
              </div>
            </div>
          </section>

          <section className="profile-section">
            <div className="profile-section-heading">
              <h2>Contact information</h2>
              <p>Used to coordinate donations and pickups.</p>
            </div>
            <div className="profile-form-grid">
              <div className="input-field">
                <label htmlFor="contact_number">Contact number</label>
                <input
                  id="contact_number"
                  name="contact_number"
                  type="tel"
                  autoComplete="tel"
                  value={form.contact_number}
                  onChange={updateField}
                />
              </div>
              <div className="input-field">
                <label htmlFor="house_number">House / unit number</label>
                <input
                  id="house_number"
                  name="house_number"
                  autoComplete="address-line1"
                  value={form.house_number}
                  onChange={updateField}
                />
              </div>
              <div className="input-field">
                <label htmlFor="street">Street</label>
                <input
                  id="street"
                  name="street"
                  value={form.street}
                  onChange={updateField}
                />
              </div>
              <div className="input-field">
                <label htmlFor="barangay">Barangay</label>
                <input
                  id="barangay"
                  name="barangay"
                  value={form.barangay}
                  onChange={updateField}
                />
              </div>
              <div className="input-field">
                <label htmlFor="city_municipality">City / municipality</label>
                <input
                  id="city_municipality"
                  name="city_municipality"
                  autoComplete="address-level2"
                  value={form.city_municipality}
                  onChange={updateField}
                />
              </div>
              <div className="input-field">
                <label htmlFor="province">Province</label>
                <input
                  id="province"
                  name="province"
                  autoComplete="address-level1"
                  value={form.province}
                  onChange={updateField}
                />
              </div>
              <div className="input-field">
                <label htmlFor="postal_code">Postal code</label>
                <input
                  id="postal_code"
                  name="postal_code"
                  autoComplete="postal-code"
                  value={form.postal_code}
                  onChange={updateField}
                />
              </div>
            </div>
          </section>

          <div className="profile-actions">
            <button
              className="button profile-reset-button"
              type="button"
              disabled={submitting}
              onClick={() => {
                setForm(savedForm);
                setError('');
                setMessage('');
              }}
            >
              Reset changes
            </button>
            <button className="button profile-save-button" type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save profile'}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
