'use client';
import * as React from 'react';
import { cn } from '@/lib/utils';
import { forwardRef } from 'react';

const base = 'inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium h-11 px-4 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-aqua focus-visible:ring-offset-2 transition-all duration-200 active:scale-95';

const variants = {
  default: 'bg-deep-forest text-white hover:bg-deep-forest/90 shadow-md hover:shadow-lg hover:-translate-y-0.5',
  secondary: 'bg-white text-deep-forest border-2 border-electric-aqua hover:bg-electric-aqua/10 shadow-sm hover:shadow-md',
  outline: 'border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 shadow-sm',
  ghost: 'hover:bg-gray-100 text-gray-700',
  destructive: 'bg-red-600 text-white hover:bg-red-700 shadow-md',
  link: 'text-deep-forest underline-offset-4 hover:underline',
};

export const Button = forwardRef(({ className, variant = 'default', size = 'default', asChild, children, ...props }, ref) => {
  const sizeClasses = {
    default: 'h-11 px-4 py-2',
    sm: 'h-9 rounded-md px-3',
    lg: 'h-12 rounded-md px-8 text-base',
    icon: 'h-10 w-10',
  };

  const classes = cn(base, variants[variant], sizeClasses[size] || sizeClasses.default, className);

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ...props,
      className: cn(classes, children.props.className),
      ref
    });
  }

  return (
    <button
      ref={ref}
      className={classes}
      {...props}
    >
      {children}
    </button>
  );
});

Button.displayName = 'Button';
