export default function LoadingIndicator({ label = 'Loading...' }) {
  return (
    <p className="status-message" role="status">
      {label}
    </p>
  );
}
