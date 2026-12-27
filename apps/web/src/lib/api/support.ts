import type { StockStatus, StoreSettings, Branch } from "./types";

export type FaqEntry = { id: string; question: string; answer: string };

export type AssistantOffer = { name: string; price: string; stockStatus: StockStatus };

export type AssistantProduct = {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  price: string;
  stockStatus: StockStatus;
  variants: AssistantOffer[];
};

export type AssistantAnswer = {
  topic: "FAQ" | "PRODUCTS" | "BRANCHES" | "CONTACTS" | "UNKNOWN";
  faq: FaqEntry | null;
  products: AssistantProduct[];
  branches: Branch[];
  contacts: StoreSettings | null;
  handover: boolean;
};

export type Conversation = {
  id: string;
  status: "OPEN" | "WAITING" | "CLOSED";
  lastMessage: string;
  lastMessageAuthor: "CUSTOMER" | "STAFF";
  lastMessageAt: string;
  unreadCount: number;
  createdAt: string;
};

export type ChatMessage = { id: string; author: "CUSTOMER" | "STAFF"; text: string; createdAt: string };

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "PREPARING"
  | "SHIPPED"
  | "READY"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED"
  | "REFUNDED";

export type StoreNotification = {
  id: string;
  kind: "BACK_IN_STOCK" | "REQUEST_FULFILLED" | "NEWS" | "NEW_PRODUCT" | "ORDER_STATUS";
  product: { id: string; slug: string; name: string; imageUrl: string | null; active: boolean } | null;
  title: string;
  text: string;
  order: { id: string; number: number; status: OrderStatus } | null;
  read: boolean;
  createdAt: string;
};

export type NotificationPreferences = { sms: boolean; inApp: boolean; newProducts: boolean };
