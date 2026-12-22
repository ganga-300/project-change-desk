import { createContext, useContext } from 'react';

export interface ShellState {
  pendingReviews: number;
  unreadAlerts: number;
  outdatedMaterials: number;
  /** Pages call this after actions that change queue, alert or material counts. */
  refreshCounts: () => void;
  /** Short confirmation shown after an action succeeds. */
  notify: (message: string) => void;
}

export const ShellContext = createContext<ShellState>({
  pendingReviews: 0,
  unreadAlerts: 0,
  outdatedMaterials: 0,
  refreshCounts: () => {},
  notify: () => {},
});
export const useShell = () => useContext(ShellContext);
