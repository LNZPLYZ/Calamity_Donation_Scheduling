export default function Form({ children, className = '', ...props }) {
  return (
    <form className={`form ${className}`.trim()} {...props}>
      {children}
    </form>
  );
}
