
import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  color?: 'blue' | 'green' | 'red' | 'yellow' | 'gray' | 'purple';
  size?: 'sm' | 'md';
}

const Badge: React.FC<BadgeProps> = ({ children, color = 'gray', size = 'md' }) => {
  const colorClasses = {
    blue: 'bg-blue-900 text-blue-300',
    green: 'bg-green-900 text-green-300',
    red: 'bg-red-900 text-red-300',
    yellow: 'bg-yellow-900 text-yellow-300',
    gray: 'bg-gray-700 text-gray-300',
    purple: 'bg-purple-900 text-purple-300',
  };

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-0.5 text-sm',
  };

  return (
    <span className={`inline-flex items-center font-medium rounded-full ${sizeClasses[size]} ${colorClasses[color]}`}>
      {children}
    </span>
  );
};

export default Badge;
