"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ProductDTO } from "@/lib/format";
import { ensureCsrfToken, secureFetch } from "@/lib/csrf-client";
import { flyToCart } from "@/lib/motion";

export interface ClientUser {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: "CLIENT" | "ADMIN";
  city: string;
  address: string;
}

export interface CartItem {
  productId: number;
  name: string;
  imageUrl: string;
  retailPrice: number;
  stock: number;
  quantity: number;
  variant: string;
}

interface ToastMessage {
  id: number;
  text: string;
  type: "success" | "error" | "info";
}

interface StoreContextValue {
  user: ClientUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartPulse: boolean;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (
    product: ProductDTO,
    quantity?: number,
    variant?: string,
    sourceEl?: HTMLElement | null
  ) => void;
  updateCartQty: (productId: number, variant: string, quantity: number) => void;
  removeFromCart: (productId: number, variant: string) => void;
  clearCart: () => void;
  showToast: (text: string, type?: ToastMessage["type"]) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const CART_STORAGE_KEY = "bidossessi_cart_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartPulse, setCartPulse] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (text: string, type: ToastMessage["type"] = "success") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      }
    } catch {
      // ignore
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    ensureCsrfToken();
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCart(parsed);
        }
      }
    } catch {
      // ignore
    } finally {
      setCartHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, cartHydrated]);

  const triggerPulse = useCallback(() => {
    setCartPulse(true);
    setTimeout(() => setCartPulse(false), 450);
  }, []);

  const addToCart = useCallback(
    (
      product: ProductDTO,
      quantity = 1,
      variant?: string,
      sourceEl?: HTMLElement | null
    ) => {
      if (product.stock <= 0) {
        showToast("Cet article est momentanément en rupture de stock.", "error");
        return;
      }
      flyToCart(sourceEl, product.imageUrl);
      const chosenVariant = variant || product.variants[0] || "Standard";
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.variant === chosenVariant
        );
        if (idx >= 0) {
          const next = [...prev];
          const updatedQty = Math.min(product.stock, next[idx].quantity + quantity);
          next[idx] = { ...next[idx], quantity: updatedQty, stock: product.stock };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            imageUrl: product.imageUrl,
            retailPrice: product.retailPrice,
            stock: product.stock,
            quantity: Math.min(product.stock, Math.max(1, quantity)),
            variant: chosenVariant,
          },
        ];
      });
      triggerPulse();
      showToast(`"${product.name}" ajouté au panier`, "success");
    },
    [showToast, triggerPulse]
  );

  const updateCartQty = useCallback(
    (productId: number, variant: string, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) =>
          prev.filter((i) => !(i.productId === productId && i.variant === variant))
        );
        return;
      }
      setCart((prev) =>
        prev.map((i) =>
          i.productId === productId && i.variant === variant
            ? { ...i, quantity: Math.min(i.stock, quantity) }
            : i
        )
      );
    },
    []
  );

  const removeFromCart = useCallback((productId: number, variant: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.variant === variant))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const logout = useCallback(async () => {
    await secureFetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "CLIENT" }),
    });
    setUser(null);
    showToast("Déconnexion sécurisée effectuée.", "info");
  }, [showToast]);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        refreshUser,
        logout,
        cart,
        cartCount,
        cartPulse,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        showToast,
      }}
    >
      {children}

      {/* Toast notifications flottantes positionnées hors barre de navigation */}
      <div className="fixed bottom-24 md:bottom-5 right-4 z-[90] flex flex-col gap-2 pointer-events-none max-w-xs w-full px-3 sm:px-0">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto animate-slide-up rounded-2xl px-4 py-3 text-sm font-semibold shadow-xl border backdrop-blur-md ${
              t.type === "error"
                ? "bg-rose-600/95 text-white border-rose-500"
                : t.type === "info"
                ? "bg-[#0B2447]/95 text-white border-blue-800"
                : "bg-[#FF6B00] text-white border-orange-400"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
