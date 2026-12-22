'use client';

import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import {
  buildCartLine,
  clampQuantity,
  getCartTotalCents,
  MAX_CART_LINES,
  mergeCartLine,
  normalizeNote,
  type CartLine,
  type SelectedOption,
} from './cart.logic';

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

export interface AddItemInput {
  productId: string;
  productName: string;
  basePriceCents: number;
  options: SelectedOption[];
  notes?: string | null;
  quantity?: number;
}

export interface CartState {
  lines: CartLine[];
  addItem: (input: AddItemInput) => { ok: boolean; reason?: 'line_limit' };
  increment: (lineId: string) => void;
  decrement: (lineId: string) => void;
  updateNote: (lineId: string, note: string) => void;
  removeLine: (lineId: string) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      addItem: (input) => {
        const line = buildCartLine(input);
        const existing = get().lines.find((item) => item.lineId === line.lineId);
        if (!existing && get().lines.length >= MAX_CART_LINES) {
          return { ok: false, reason: 'line_limit' };
        }
        set({ lines: mergeCartLine(get().lines, line) });
        return { ok: true };
      },
      increment: (lineId) =>
        set({
          lines: get().lines.map((line) =>
            line.lineId === lineId ? { ...line, quantity: clampQuantity(line.quantity + 1) } : line,
          ),
        }),
      decrement: (lineId) =>
        set({
          lines: get().lines.map((line) =>
            line.lineId === lineId ? { ...line, quantity: clampQuantity(line.quantity - 1) } : line,
          ),
        }),
      updateNote: (lineId, note) =>
        set({
          lines: get().lines.map((line) =>
            line.lineId === lineId ? { ...line, notes: normalizeNote(note) } : line,
          ),
        }),
      removeLine: (lineId) => set({ lines: get().lines.filter((line) => line.lineId !== lineId) }),
      clear: () => set({ lines: [] }),
    }),
    {
      name: 'nuna.cart.v1',
      version: 1,
      storage: createJSONStorage(() =>
        typeof window !== 'undefined' ? window.localStorage : noopStorage,
      ),
      partialize: (state) => ({ lines: state.lines }),
    },
  ),
);

export function selectCartCount(state: CartState): number {
  return state.lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function selectCartTotal(state: CartState): number {
  return getCartTotalCents(state.lines);
}
