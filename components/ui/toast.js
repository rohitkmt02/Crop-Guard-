'use client';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export function Toast({ message, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={cn('fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-gray-900 text-white text-sm shadow-lg animate-pulse')}>
      {message}
    </div>
  );
}

export function useToast() {
  const [toast, setToast] = useState(null);
  const showToast = (msg) => setToast(msg);
  const clearToast = () => setToast(null);
  return { toast, showToast, clearToast };
}
