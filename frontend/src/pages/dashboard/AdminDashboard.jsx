export default function AdminDashboard({ children, className = '' }) {
  return (
    <main className={`page-container ${className}`.trim()}>
      <section className="welcome-card">
        <h2>Administrator Dashboard</h2>
        <p>Manage users, donations, transactions, and distribution.</p>
      </section>

      {children}
    </main>
  );
}