"use client";

import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "serviq_customer_favorites";

/**
 * Browser localStorage-based favorites management for anonymous QR menu customers.
 * No account required. Favorites persist across page refreshes on the same device.
 */
export function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>([]);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setFavorites(JSON.parse(stored));
      }
    } catch {
      // Ignore parse errors
    }
  }, []);

  // Persist to localStorage whenever favorites change
  const persist = useCallback((updated: string[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Storage full or unavailable
    }
  }, []);

  const addFavorite = useCallback((dishId: string) => {
    setFavorites((prev) => {
      if (prev.includes(dishId)) return prev;
      const updated = [...prev, dishId];
      persist(updated);
      return updated;
    });
  }, [persist]);

  const removeFavorite = useCallback((dishId: string) => {
    setFavorites((prev) => {
      const updated = prev.filter((id) => id !== dishId);
      persist(updated);
      return updated;
    });
  }, [persist]);

  const toggleFavorite = useCallback((dishId: string) => {
    setFavorites((prev) => {
      const updated = prev.includes(dishId)
        ? prev.filter((id) => id !== dishId)
        : [...prev, dishId];
      persist(updated);
      return updated;
    });
  }, [persist]);

  const isFavorite = useCallback((dishId: string) => {
    return favorites.includes(dishId);
  }, [favorites]);

  return {
    favorites,
    addFavorite,
    removeFavorite,
    toggleFavorite,
    isFavorite,
  };
}
