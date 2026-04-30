import React from 'react';

const styles = {
  neutral: 'badge badge-info',
  success: 'badge badge-success',
  warning: 'badge badge-warning',
  error: 'badge badge-error'
};

export default function Badge({ variant = 'neutral', className = '', children }) {
  return <span className={`${styles[variant] || styles.neutral} ${className}`.trim()}>{children}</span>;
}
