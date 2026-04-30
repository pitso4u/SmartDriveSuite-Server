import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';

/**
 * Reusable Badge component for status indicators
 */
export const Badge = ({ 
  children, 
  variant = 'default',
  icon: Icon,
  size = 'md',
  className = ''
}) => {
  const baseClasses = 'inline-flex items-center gap-1 font-medium rounded-full';
  
  const variantClasses = {
    default: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
    success: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    danger: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    warning: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    info: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    online: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    offline: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
  };
  
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm',
  };
  
  const iconSizeClasses = {
    sm: 'h-3 w-3',
    md: 'h-3 w-3',
    lg: 'h-4 w-4',
  };

  return (
    <span className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}>
      {Icon && <Icon className={iconSizeClasses[size]} />}
      {children}
    </span>
  );
};

/**
 * StatusBadge specifically for online/offline status
 */
export const StatusBadge = ({ isOnline, showIcon = true }) => {
  const StatusIcon = isOnline ? Wifi : WifiOff;

  return (
    <Badge 
      variant={isOnline ? 'online' : 'offline'}
      icon={showIcon ? StatusIcon : null}
    >
      {isOnline ? 'Online' : 'Offline'}
    </Badge>
  );
};

export default Badge;

