import React from 'react';

const styles = {
  primary: 'btn btn-primary',
  secondary: 'btn btn-secondary'
};

export default function Button({ variant = 'primary', className = '', children, ...props }) {
  return (
    <button className={`${styles[variant] || styles.primary} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}
