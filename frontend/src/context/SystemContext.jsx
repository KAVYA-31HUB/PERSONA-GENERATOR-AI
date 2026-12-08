import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import { SystemContext } from "./useSystem";

export function SystemProvider({ children }) {
  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState(null);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((type, title, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const data = await api.getHealth();
      setHealth(data);
    } catch (error) {
      setHealth(null);
      setHealthError(error.message || "Backend unreachable");
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .getHealth()
      .then((data) => {
        if (!active) return;
        setHealth(data);
        setHealthError(null);
      })
      .catch((error) => {
        if (!active) return;
        setHealth(null);
        setHealthError(error.message || "Backend unreachable");
      })
      .finally(() => {
        if (active) setHealthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SystemContext.Provider
      value={{
        health,
        healthLoading,
        healthError,
        refreshHealth,
        toasts,
        addToast,
        dismissToast,
      }}
    >
      {children}
    </SystemContext.Provider>
  );
}
