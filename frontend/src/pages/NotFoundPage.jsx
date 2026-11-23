import { Link } from 'react-router-dom';
import PageContainer from '../components/common/PageContainer.jsx';

export default function NotFoundPage() {
  return (
    <PageContainer>
      <section className="welcome-card">
        <p className="eyebrow">404</p>
        <h1>Page not found</h1>
        <p>The page you requested does not exist.</p>
        <Link className="text-link" to="/">
          Return home
        </Link>
      </section>
    </PageContainer>
  );
}
