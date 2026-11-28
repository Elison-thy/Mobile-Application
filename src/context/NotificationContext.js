import React, { createContext, useState, useEffect, useContext } from "react";
import { useAuth } from "./AuthContext";
import * as notifApi from "../api/notifications";

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  const refresh = async () => {
    if (!user) return;
    try {
      const res = await notifApi.list();
      if (res.ok) {
        setUnread(res.data.notifications.filter((n) => !n.IsRead).length);
      }
    } catch {}
  };

  useEffect(() => { refresh(); }, [user]);

  return (
    <NotificationContext.Provider value={{ unread, refresh }}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
