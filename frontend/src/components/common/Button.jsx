export default function Button({
  children,
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button className={`button ${className}`.trim()} type={type} {...props}>
      {children}
    </button>
  );
} 
