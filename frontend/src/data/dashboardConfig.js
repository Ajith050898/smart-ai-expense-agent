import {
  Activity,
  Bot,
  CreditCard,
  LayoutDashboard,
  MoreHorizontal,
  Plane,
  ReceiptText,
  Settings,
  ShoppingBag,
  Utensils,
  Wallet
} from "lucide-react";

const configuredApiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000/api" : "");

if (!configuredApiUrl) {
  throw new Error("VITE_API_URL must be configured for production builds.");
}

export const API_URL = configuredApiUrl.replace(/\/$/, "");

export const categories = ["Food", "Travel", "Shopping", "Bills", "Other"];

export const categoryMeta = {
  Food: { icon: Utensils, color: "orange" },
  Travel: { icon: Plane, color: "cyan" },
  Shopping: { icon: ShoppingBag, color: "violet" },
  Bills: { icon: CreditCard, color: "amber" },
  Other: { icon: MoreHorizontal, color: "blue" }
};

export const navItems = [
  { label: "Chat Agent", icon: Bot, target: "chat" },
  { label: "Dashboard", icon: LayoutDashboard, target: "dashboard" },
  { label: "Expenses", icon: ReceiptText, target: "expenses" },
  { label: "Categories", icon: Wallet, target: "categories" },
  { label: "Analytics", icon: Activity, target: "categories" },
  { label: "Settings", icon: Settings, target: "settings" }
];
