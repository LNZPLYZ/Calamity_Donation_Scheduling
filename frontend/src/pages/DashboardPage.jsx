import PageContainer from '../components/common/PageContainer.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <PageContainer>
      <section className="welcome-card">
        <p className="eyebrow">{user.role} account</p>
        <h1>Welcome, {user.first_name}.</h1>
        <p>You are signed in as {user.email}.</p>
        <p>This dashboard is a starting point for role-specific features.</p>
      </section>
    </PageContainer>
  );
}
