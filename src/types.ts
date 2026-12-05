export type Role = 'BIDDER' | 'SELLER' | 'ADMIN';

export type Condition = 'NEW' | 'LIKE_NEW' | 'GOOD' | 'FAIR' | 'POOR';

export type ListingStatus = 'DRAFT' | 'SCHEDULED' | 'PENDING' | 'ACTIVE' | 'DEACTIVATED' | 'ENDED' | 'SOLD' | 'CANCELLED' | 'DELETED' | 'NO_SALE';

export type PaymentMethod = 'ESEWA' | 'KHALTI' | 'QR_CODE';

export type PaymentStatus = 'NOT_REQUIRED' | 'PENDING' | 'PENDING_VERIFICATION' | 'PAID' | 'FAILED' | 'EXPIRED' | 'REFUNDED';

export type OrderStatus = 'AWAITING_PAYMENT' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'COMPLETED' | 'CANCELLED' | 'REFUND_PENDING' | 'REFUNDED';

export type BidStatus = 'ACTIVE' | 'WITHDRAWN' | 'REJECTED';

export type ReportStatus = 'PENDING' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  sellerRating: number;
  sellerRatingCount: number;
  buyerReliabilityScore: number;
  isBanned: boolean;
  avatar: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
}

export interface ListingCycle {
  id: string;
  listingId: string;
  cycleNumber: number;
  sellerId: string;
  startingPrice: number;
  reservePrice?: number | null;
  buyNowPrice?: number | null;
  finalPrice: number;
  bidCount: number;
  highestBidderId?: string | null;
  highestBidderName?: string | null;
  outcome: string;
  startTime: string;
  endTime: string;
  relistedAt?: string | null;
  relistedBy?: string | null;
  relistedByRole?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface Listing {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerEmail?: string;
  sellerRole?: Role;
  title: string;
  description: string;
  categoryId: string;
  categoryName?: string;
  condition: Condition;
  startingPrice: number;
  reservePrice?: number;
  buyNowPrice?: number;
  currentPrice: number;
  startTime: string;
  endTime: string;
  status: ListingStatus;
  viewCount: number;
  images: string[];
  locationName?: string;
  latitude?: number;
  longitude?: number;
  auctionCycle?: number;
  relistCount?: number;
  lastRelistedAt?: string | null;
  deactivatedAt?: string | null;
  deactivatedBy?: string | null;
  moderatedBy?: string | null;
  moderatedAt?: string | null;
  moderationNotes?: string | null;
  updatedAt?: string;
  createdAt: string;
  activeBidCount?: number;
  totalHistoricalBids?: number;
  relistHistory?: ListingCycle[];
}

export interface Bid {
  id: string;
  listingId: string;
  auctionCycle?: number;
  bidderId: string;
  bidderName: string;
  amount: number;
  status: BidStatus;
  withdrawnAt?: string | null;
  withdrawalReason?: string | null;
  isAutoBid: boolean;
  placedAt: string;
}

export interface AutoBidConfig {
  id: string;
  listingId: string;
  auctionCycle?: number;
  bidderId: string;
  maxAmount: number;
  isActive: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  listingId: string;
  auctionCycle?: number;
  listingTitle: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  finalAmount: number;
  paymentMethod?: PaymentMethod | string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  paymentDeadline: string;
  paymentScreenshot?: string | null;
  completedAt?: string;
}

export interface Review {
  id: string;
  transactionId: string;
  reviewerId: string;
  reviewerName: string;
  revieweeId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ListingFollow {
  id: string;
  userId: string;
  listingId: string;
  targetPriceThreshold?: number | null;
  notifyOnOutbid: boolean;
  notifyOnPriceThreshold: boolean;
  notifyInApp: boolean;
  notifyEmail: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NotificationType =
  | 'OUTBID'
  | 'AUCTION_WON'
  | 'AUCTION_LOST'
  | 'LISTING_SOLD'
  | 'RESERVE_NOT_MET'
  | 'WALLET_HOLD_RELEASED'
  | 'AUCTION_ENDED'
  | 'PAYMENT_RECEIVED'
  | 'PAYMENT_DEADLINE'
  | 'LISTING_APPROVED'
  | 'LISTING_REJECTED'
  | 'NEW_REVIEW';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title?: string | null;
  message: string;
  listingId?: string | null;
  transactionId?: string | null;
  isRead: boolean;
  link?: string | null;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterName: string;
  listingId: string;
  listingTitle: string;
  reason: string;
  status: ReportStatus;
  adminNotes?: string;
  createdAt: string;
}

export interface PaymentScreenshot {
  id: string;
  transactionId: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  amount: number;
  screenshotUrl: string;
  paymentMethod: string;
  status: 'PENDING_REVIEW' | 'DONE' | 'REJECTED';
  createdAt: string;
}

export interface Wallet {
  id: string;
  userId: string;
  availableBalance: number;
  heldBalance: number;
  createdAt: string;
  updatedAt: string;
}

export interface WalletTopup {
  id: string;
  userId: string;
  amount: number;
  paymentMethod: string;
  transactionId?: string;
  screenshotUrl?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote?: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: 'TOPUP' | 'BID_LOCK' | 'BID_RELEASE' | 'AUCTION_PAYMENT' | 'REFUND' | 'ADMIN_ADJUSTMENT';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  referenceType?: string;
  referenceId?: string;
  description: string;
  createdAt: string;
}