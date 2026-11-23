import { useEffect, useState } from 'react';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import LoadingIndicator from '../components/common/LoadingIndicator.jsx';
import PageContainer from '../components/common/PageContainer.jsx';
import api from '../services/api.js';

export default function HomePage() {
  const [health, setHealth] = useState({ loading: true, message: '', error: '' });

  useEffect(() => {
    let active = true;

    api
      .get('/health')
      .then(({ data }) => {
        if (active) setHealth({ loading: false, message: data.message, error: '' });
      })
      .catch(() => {
        if (active) {
          setHealth({
            loading: false,
            message: '',
            error: 'Could not reach the API. Start the backend and check VITE_API_URL.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <PageContainer>
      <section className="welcome-card">
        <p className="eyebrow">Your starting point</p>
        <h1>Build your next project, one module at a time.</h1>
        <p>
          Add pages and API features as you need them. The starter keeps the
          frontend and backend organized and ready to grow.
        </p>
        <div className="api-status">
          <strong>API status</strong>
          {health.loading ? (
            <LoadingIndicator label="Checking the backend..." />
          ) : health.error ? (
            <ErrorMessage message={health.error} />
          ) : (
            <p className="success-message" role="status">
              {health.message}
            </p>
          )}
        </div>
      </section>
    </PageContainer>
  );
}
