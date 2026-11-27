export default function VolunteerDashboard({ children, className = "" }) {
  return (
    <main className={`page-container ${className}`.trim()}>
      <section className="welcome-card">
        <h2>Volunteer Dashboard</h2>
        <p>View assigned tasks and volunteer activities.</p>
      </section>

      {children}
    </main>
  );
}
