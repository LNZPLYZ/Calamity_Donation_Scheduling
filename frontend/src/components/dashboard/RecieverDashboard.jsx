export default function RecieverDashboard({ children, className = '' }) {
  return (
    <main className={`page-container ${className}`.trim()}>
      <section className="welcome-card">
        <h2>Reciever Dashboard</h2>
        <p>Manage and confirm received donations.</p>
      </section>

      {children}
    </main>
  );
}
