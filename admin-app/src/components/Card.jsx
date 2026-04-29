import React from 'react';

/**
 * Reusable Card component with modern styling
 */
export const Card = ({ children, className = '', onClick, hover = false }) => {
  const baseClasses = 'bg-surface rounded-lg shadow-md p-6 border border-border';
  const hoverClasses = hover ? 'hover:shadow-lg transition-shadow duration-200 cursor-pointer' : '';
  const clickClasses = onClick ? 'cursor-pointer' : '';
  
  return (
    <div 
      className={`${baseClasses} ${hoverClasses} ${clickClasses} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
};

/**
 * StatCard component for displaying statistics
 */
export const StatCard = ({ title, value, icon: Icon, color = 'blue', subtitle, loading = false }) => {
  const colorClasses = {
    blue: 'border-l-blue-500 text-blue-500',
    green: 'border-l-green-500 text-green-500',
    purple: 'border-l-purple-500 text-purple-500',
    red: 'border-l-red-500 text-red-500',
    orange: 'border-l-orange-500 text-orange-500',
  };

  return (
    <Card className={`border-l-4 ${colorClasses[color] || colorClasses.blue}`}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-textSecondary">{title}</p>
          {loading ? (
            <div className="animate-pulse bg-border h-8 w-16 rounded mt-1"></div>
          ) : (
            <p className="text-2xl font-bold text-text mt-1">{value}</p>
          )}
          {subtitle && (
            <p className="text-xs text-textSecondary mt-1">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={`${colorClasses[color]?.split(' ')[1] || 'text-blue-500'}`}>
            <Icon className="h-8 w-8" />
          </div>
        )}
      </div>
    </Card>
  );
};

export default Card;

