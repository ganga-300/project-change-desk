import { createContext, useContext } from 'react';

export interface ShellState {
  pendingReviews: number;
  unreadAlerts: number;
  /** Pages call this after actions that change queue or alert counts. */
  refreshCounts: () => void;
}

export const ShellContext = createContext<ShellState>({ pendingReviews: 0, unreadAlerts: 0, refreshCounts: () => {} });
export const useShell = () => useContext(ShellContext);
