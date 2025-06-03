import React, { createContext, useContext } from 'react';
import { useNotifications, type Notification } from '@/hooks/use-notifications';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';

interface NotificationContextType {
  addNotification: (notification: Omit<Notification, 'id'>) => string;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

export function useNotificationContext() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotificationContext must be used within NotificationProvider');
  }
  return context;
}

const iconMap = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const colorMap = {
  success: 'text-green-600 border-green-200 bg-green-50',
  error: 'text-red-600 border-red-200 bg-red-50',
  warning: 'text-yellow-600 border-yellow-200 bg-yellow-50',
  info: 'text-blue-600 border-blue-200 bg-blue-50',
};

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { notifications, addNotification, removeNotification, clearAll } = useNotifications();

  return (
    <NotificationContext.Provider value={{ addNotification, removeNotification, clearAll }}>
      {children}
      
      {/* Notification Container */}
      <div className="fixed top-4 right-4 z-50 space-y-2 max-w-md">
        {notifications.map((notification) => {
          const Icon = iconMap[notification.type];
          return (
            <Alert
              key={notification.id}
              className={`${colorMap[notification.type]} shadow-lg animate-in slide-in-from-right-full`}
            >
              <Icon className="h-4 w-4" />
              <div className="flex-1">
                <AlertTitle className="text-sm font-medium">
                  {notification.title}
                </AlertTitle>
                {notification.description && (
                  <AlertDescription className="text-xs mt-1">
                    {notification.description}
                  </AlertDescription>
                )}
                {notification.action && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 h-6 px-2 text-xs"
                    onClick={notification.action.onClick}
                  >
                    {notification.action.label}
                  </Button>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 hover:bg-black/5"
                onClick={() => removeNotification(notification.id)}
              >
                <X className="h-3 w-3" />
              </Button>
            </Alert>
          );
        })}
      </div>
    </NotificationContext.Provider>
  );
}