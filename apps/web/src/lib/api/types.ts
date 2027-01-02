export type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export type Page<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type Accent = "cobalt" | "sakura" | "sun" | "mint";

export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export type Category = {
  id: string;
  parentId: string | null;
  slug: string;
  name: string;
  imageUrl: string | null;
  accent: Accent;
  productCount: number;
  sortOrder: number;
};

export type Franchise = {
  id: string;
  slug: string;
  name: string;
  accent: Accent;
  productCount: number;
};

export type NamedRef = { id: string; slug: string; name: string };

export type ProductSummary = {
  id: string;
  slug: string;
  name: string;
  category: NamedRef;
  franchise: NamedRef | null;
  imageUrl: string | null;
  price: string;
  compareAtPrice: string | null;
  defaultVariantId: string;
  stockStatus: StockStatus;
  isNew: boolean;
  rating: number;
  ratingCount: number;
};

export type ProductVariant = {
  id: string;
  sku: string;
  name: string;
  price: string;
  compareAtPrice: string | null;
  stock: number;
  stockStatus: StockStatus;
};

export type ProductDetail = ProductSummary & {
  description: string;
  images: string[];
  attributes: { name: string; value: string }[];
  variants: ProductVariant[];
};

export type SearchSuggestions = {
  products: ProductSummary[];
  categories: NamedRef[];
  franchises: NamedRef[];
};

export type ProductSort = "newest" | "popular" | "price_asc" | "price_desc";

export type Branch = {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  phone: string;
  openingHours: string;
};

export type StoreSettings = {
  phone: string;
  email: string;
  address: string;
  instagramUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
  telegramUrl: string;
  whatsappUrl: string;
};

export type CartItemInput = { variantId: string; quantity: number };

export type CartLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  variantName: string;
  imageUrl: string | null;
  unitPrice: string;
  quantity: number;
  lineTotal: string;
  discount: string;
  campaign: string | null;
  availableQuantity: number;
  stockStatus: StockStatus;
};

export type OfferProblem =
  | "UNKNOWN"
  | "NOT_STARTED"
  | "EXPIRED"
  | "USED_UP"
  | "ALREADY_USED"
  | "BELOW_MINIMUM"
  | "NOTHING_TO_DISCOUNT"
  | "EMPTY";

export type QuotePromo = { code: string; discount: string; problem: OfferProblem | null };

export type QuoteBonuses = { balance: string; available: string; used: string };

export type QuoteCertificate = {
  ending: string | null;
  balance: string;
  used: string;
  problem: OfferProblem | null;
};

export type CartQuote = {
  lines: CartLine[];
  subtotal: string;
  campaignDiscount: string;
  promo: QuotePromo | null;
  bonuses: QuoteBonuses | null;
  certificate: QuoteCertificate | null;
  total: string;
  earns: string;
  currency: "AZN";
};

export type Role = "CUSTOMER" | "SELLER" | "STAFF" | "ADMIN";

export type Permission =
  | "CATALOG"
  | "MYSTERY_BOXES"
  | "WISHLIST"
  | "REVIEWS"
  | "ACTIVITY"
  | "SUPPORT"
  | "BROADCASTS"
  | "BRANCHES"
  | "LOYALTY"
  | "CUSTOMERS"
  | "ORDERS"
  | "ANALYTICS";

export type Rank = "KOHAI" | "SENPAI" | "SENSEI" | "SHOGUN";

export type BonusStanding = {
  active: boolean;
  balance: string;
  spentTotal: string;
  rank: Rank;
  earnPercent: string;
  nextRank: Rank | null;
  toNextRank: string | null;
};

export type RankStep = { rank: Rank; threshold: string | null; extraPercent: string };

export type LoyaltyProgramme = {
  active: boolean;
  earnPercent: string;
  maxSpendPercent: string;
  minSpendTotal: string;
  referrerBonus: string;
  refereeBonus: string;
  ranks: RankStep[];
};

export type BonusKind =
  | "PURCHASE"
  | "PURCHASE_REFUND"
  | "SPEND"
  | "SPEND_RETURN"
  | "REFERRAL"
  | "REFERRAL_RETURN"
  | "QUEST"
  | "QUEST_RETURN"
  | "ADJUSTMENT";

export type BonusEntry = {
  id: string;
  kind: BonusKind;
  amount: string;
  balanceAfter: string;
  reference: string | null;
  createdAt: string;
};

export type DiscountType = "PERCENT" | "AMOUNT";

export type PersonalOffer = {
  code: string;
  discountType: DiscountType;
  discountValue: string;
  maxDiscount: string | null;
  minTotal: string;
  withCampaigns: boolean;
  endsAt: string | null;
};

export type ReferralStatus = {
  code: string;
  invited: number;
  rewarded: number;
  invitedBySomeone: boolean;
  referrerBonus: string;
  refereeBonus: string;
};

export type User = {
  id: string;
  phone: string | null;
  email: string | null;
  name: string | null;
  role: Role;
  locale: string;
  permissions: Permission[];
};

export type AddressInput = {
  label: string | null;
  recipientName: string;
  phone: string;
  city: string;
  line: string;
  note: string | null;
  isDefault: boolean;
};

export type Address = AddressInput & { id: string };

export type AccountSession = {
  id: string;
  userAgent: string | null;
  ip: string | null;
  current: boolean;
  createdAt: string;
  lastUsedAt: string;
};

export type CodeRequest = { resendAfterSeconds: number };

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
};

export type ProductRef = { id: string; slug: string; name: string; imageUrl: string | null; active: boolean };

export type ProductRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "FULFILLED";

export type ProductRequest = {
  id: string;
  name: string;
  link: string | null;
  status: ProductRequestStatus;
  voteCount: number;
  voted: boolean;
  product: ProductRef | null;
  createdAt: string;
};

export type ProductRequestSort = "votes_desc" | "created_desc";

export type Vote = { voted: boolean; voteCount: number };

export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

export type ReviewReply = { text: string; createdAt: string };

export type ReviewPhoto = { id: string; url: string };

export type Review = {
  id: string;
  authorName: string | null;
  rating: number;
  text: string;
  photos: string[];
  verifiedPurchase: boolean;
  reply: ReviewReply | null;
  createdAt: string;
};

export type OwnReview = {
  id: string;
  product: ProductRef | null;
  rating: number;
  text: string;
  photos: ReviewPhoto[];
  verifiedPurchase: boolean;
  status: ReviewStatus;
  reply: ReviewReply | null;
  createdAt: string;
};

export type MysteryBox = {
  id: string;
  slug: string;
  name: string;
  theme: NamedRef | null;
  accent: Accent;
  imageUrl: string | null;
  price: string;
  approximateValue: string;
  itemCount: number;
  seriesLimit: number | null;
  remaining: number | null;
  available: boolean;
};

export type PossibleItem = { productId: string; slug: string; name: string; imageUrl: string | null };

export type MysteryBoxDetail = { box: MysteryBox; description: string; possibleItems: PossibleItem[] };

export type RevealedItem = { productId: string; name: string; variantName: string; imageUrl: string | null };

export type OwnMysteryBox = {
  id: string;
  box: Pick<MysteryBox, "id" | "slug" | "name" | "accent" | "imageUrl">;
  price: string;
  status: "SOLD" | "DELIVERED";
  items: RevealedItem[] | null;
  createdAt: string;
};

export type EventKind = "MEETUP" | "FESTIVAL" | "SCREENING";

export type RegistrationState = "OPEN" | "FULL" | "CLOSED" | "CANCELLED";

export type ActivityEvent = {
  id: string;
  slug: string;
  kind: EventKind;
  title: string;
  summary: string;
  place: string;
  accent: Accent;
  imageUrl: string | null;
  startsAt: string;
  endsAt: string;
  registrationClosesAt: string;
  capacity: number | null;
  remaining: number | null;
  registration: RegistrationState;
};

export type ActivityEventDetail = { event: ActivityEvent; description: string };

export type RegistrationStatus = { registered: boolean };

export type OwnRegistration = { id: string; event: ActivityEvent; createdAt: string };

export type GiveawayKind = "GIVEAWAY" | "CONTEST";

export type GiveawayPhase = "UPCOMING" | "OPEN" | "CLOSED" | "DRAWN";

export type Giveaway = {
  id: string;
  slug: string;
  kind: GiveawayKind;
  title: string;
  prize: string;
  accent: Accent;
  imageUrl: string | null;
  opensAt: string;
  closesAt: string;
  drawnAt: string | null;
  winnerCount: number;
  entryCount: number;
  phase: GiveawayPhase;
};

export type GiveawayDetail = { giveaway: Giveaway; rules: string };

export type EntryResult = "PENDING" | "WON" | "LOST";

export type EntryStatus = { entered: boolean; answer: string | null; result: EntryResult | null };

export type OwnEntry = { id: string; giveaway: Giveaway; answer: string; result: EntryResult; createdAt: string };

export type QuestPhase = "UPCOMING" | "OPEN" | "FULL" | "CLOSED";

export type Quest = {
  id: string;
  slug: string;
  title: string;
  reward: string;
  accent: Accent;
  imageUrl: string | null;
  opensAt: string;
  closesAt: string;
  maxWinners: number | null;
  remaining: number | null;
  phase: QuestPhase;
};

export type QuestDetail = { quest: Quest; description: string };

export type SubmissionStatus = "PENDING" | "APPROVED" | "REJECTED";

export type QuestSubmission = {
  status: SubmissionStatus | null;
  answer: string | null;
  reward: string | null;
  reason: string | null;
  submittedAt: string | null;
};

export type OwnSubmission = { id: string; quest: Quest; available: boolean; submission: QuestSubmission };

export type NewsPost = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  accent: Accent;
  imageUrl: string | null;
  publishedAt: string;
};

export type NewsDetail = { post: NewsPost; body: string };

export type Fulfilment = "PICKUP" | "DELIVERY";

export type DeliveryZone = { id: string; name: string; fee: string; freeFrom: string | null };

export type OrderPreview = { quote: CartQuote; deliveryFee: string; total: string };

export type OrderRow = {
  id: string;
  number: number;
  status: OrderStatus;
  fulfilment: Fulfilment;
  total: string;
  itemCount: number;
  images: string[];
  createdAt: string;
};

export type OrderItem = {
  id: string;
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  variantName: string;
  imageUrl: string | null;
  unitPrice: string;
  quantity: number;
  lineTotal: string;
  discount: string;
};

export type Order = {
  id: string;
  number: number;
  status: OrderStatus;
  fulfilment: Fulfilment;
  contactName: string;
  contactPhone: string;
  branch: { id: string; name: string; address: string } | null;
  delivery: { zone: string; city: string; line: string; note: string | null } | null;
  items: OrderItem[];
  subtotal: string;
  campaignDiscount: string;
  promoCode: string | null;
  promoDiscount: string;
  bonusesUsed: string;
  certificateUsed: string;
  deliveryFee: string;
  total: string;
  currency: string;
  reservedUntil: string | null;
  paidAt: string | null;
  createdAt: string;
  history: { status: OrderStatus; at: string }[];
};

export type CertificateOffer = { amounts: string[]; validMonths: number; expiresAt: string };

export type CertificatePurchaseStatus = "PENDING_PAYMENT" | "PAID" | "REFUNDING" | "REFUNDED";

export type OwnCertificate = {
  id: string;
  status: CertificatePurchaseStatus;
  amount: string;
  validMonths: number;
  balance: string;
  ending: string | null;
  expiresAt: string | null;
  active: boolean;
  createdAt: string;
  paidAt: string | null;
};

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
