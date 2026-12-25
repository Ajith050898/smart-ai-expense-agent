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

export const API_URL = "http://localhost:5000/api";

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
