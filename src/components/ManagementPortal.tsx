import React, { useState, useEffect, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  Listing,
  User,
  Category,
  Report,
  Transaction,
} from '../types';
import { api } from '../lib/api';
import CreateListingForm, { CreateListingSubmission } from './CreateListingForm';
import MakeLiveAgainModal from './MakeLiveAgainModal';
import ListingHistoryModal from './ListingHistoryModal';
import AdminPanel from './AdminPanel';
import {
  LayoutDashboard,
  PlusCircle,
  Package,
  Radio,
  FileEdit,
  Clock,
  TimerOff,
  CheckCircle2,
  Shield,
  Store,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Edit3,
  History,
  ExternalLink,
  Trash2,
  Search,
  Filter,
  XCircle,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  SlidersHorizontal,
  Database,
  Menu,
  X,
} from 'lucide-react';

interface ManagementPortalProps {
  currentUser: User;
  categories: Category[];
  usersList: User[];
  reportsList: Report[];
  transactions: Transaction[];
  commissionRate: number;
  onSetCommissionRate: (rate: number) => void;
  onApproveListing: (listingId: string) => void;
  onRejectListing: (listingId: string) => void;
  onResolveReport: (reportId: string, action: 'RESOLVE' | 'DISMISS') => void;
  onToggleUserBan: (userId: string) => void;
  onDeleteListing: (listingId: string) => void;
  onDeleteUser: (userId: string) => void;
  onViewListing: (listingId: string) => void;
  onBackToMarketplace: () => void;
  onRefreshMarketplace: () => Promise<void> | void;
}

type SellerSection =
  | 'SELLER_OVERVIEW'
  | 'SELLER_ADD'
  | 'SELLER_ALL'
  | 'SELLER_LIVE'
  | 'SELLER_DRAFTS'
  | 'SELLER_PENDING'
  | 'SELLER_EXPIRED'
  | 'SELLER_SOLD';

type OwnerSection =
  | 'OWNER_ALL'
  | 'OWNER_LIVE'
  | 'OWNER_PENDING'
  | 'OWNER_EXPIRED'
  | 'OWNER_UNSOLD'
  | 'OWNER_SOLD'
  | 'OWNER_DEACTIVATED'
  | 'OWNER_CONSOLE';

type PortalSection = SellerSection | OwnerSection;

const formatNPR = (amount: number) => `Rs. ${(amount || 0).toLocaleString('en-IN')}`;

const STATUS_BADGES: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-300',
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  ENDED: 'bg-orange-50 text-orange-700 border-orange-200',
  NO_SALE: 'bg-orange-50 text-orange-800 border-orange-200',
  SOLD: 'bg-blue-50 text-blue-700 border-blue-200',
  DEACTIVATED: 'bg-zinc-100 text-zinc-700 border-zinc-300',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
};

function getAuctionStateLabel(l: Listing): { label: string; style: string } {
  if (l.status === 'SOLD') return { label: 'Sold', style: 'text-blue-700 font-bold' };
  if (l.status === 'DRAFT') return { label: 'Not Started (Draft)', style: 'text-slate-500 font-semibold' };
  if (l.status === 'PENDING') return { label: 'Awaiting Approval', style: 'text-amber-700 font-semibold' };
  if (l.status === 'DEACTIVATED') return { label: 'Paused / Deactivated', style: 'text-zinc-600 font-semibold' };
  if (l.status === 'CANCELLED') return { label: 'Cancelled / Rejected', style: 'text-red-700 font-semibold' };
  if (l.status === 'ENDED' || l.status === 'NO_SALE') return { label: 'Expired (Unsold)', style: 'text-orange-700 font-bold' };
  if (l.status === 'ACTIVE') {
    const isPast = new Date(l.endTime).getTime() <= Date.now();
    return isPast
      ? { label: 'Closing / Settling', style: 'text-orange-600 font-bold' }
      : { label: 'Live Bidding', style: 'text-emerald-700 font-bold' };
  }
  return { label: l.status, style: 'text-slate-600' };
}

export default function ManagementPortal({
  currentUser,
  categories,
  usersList,
  reportsList,
  transactions,
  commissionRate,
  onSetCommissionRate,
  onApproveListing,
  onRejectListing,
  onResolveReport,
  onToggleUserBan,
  onDeleteListing,
  onDeleteUser,
  onViewListing,
  onBackToMarketplace,
  onRefreshMarketplace,
}: ManagementPortalProps) {
  const isOwner = currentUser.role === 'ADMIN';
  const [activeSection, setActiveSection] = useState<PortalSection>(isOwner ? 'OWNER_ALL' : 'SELLER_OVERVIEW');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Seller data
  const [sellerListings, setSellerListings] = useState<Listing[]>([]);
  const [sellerStats, setSellerStats] = useState({
    total: 0,
    live: 0,
    draft: 0,
    pending: 0,
    expired: 0,
    sold: 0,
    deactivated: 0,
  });

  // Owner data
  const [ownerListings, setOwnerListings] = useState<Listing[]>([]);
  const [ownerStats, setOwnerStats] = useState({
    all: 0,
    live: 0,
    pending: 0,
    draft: 0,
    expired: 0,
    unsold: 0,
    sold: 0,
    deactivated: 0,
  });
  const [ownerSellers, setOwnerSellers] = useState<{ id: string; name: string; email: string }[]>([]);

  // Owner multi-filters
  const [ownerFilters, setOwnerFilters] = useState({
    sellerId: 'ALL',
    categoryId: 'ALL',
    status: 'ALL',
    auctionState: 'ALL',
    dateFrom: '',
    dateTo: '',
    search: '',
  });
  const [sellerSearch, setSellerSearch] = useState('');

  // Loading & Mutation state
  const [loadingData, setLoadingData] = useState(true);
  const [submittingForm, setSubmittingForm] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Sub-modals & editing
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [relistingTarget, setRelistingTarget] = useState<Listing | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Listing | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'DEACTIVATE' | 'REJECT';
    listing: Listing;
    reason: string;
  } | null>(null);

  const loadPortalData = useCallback(async () => {
    setLoadingData(true);
    try {
      const sellerRes = await api.getSellerPortalListings();
      setSellerListings(sellerRes?.listings || []);
      if (sellerRes?.stats) setSellerStats(sellerRes.stats);

      if (isOwner) {
        const ownerRes = await api.getOwnerPortalListings({
          sellerId: ownerFilters.sellerId,
          categoryId: ownerFilters.categoryId,
          status: ownerFilters.status,
          auctionState: ownerFilters.auctionState,
          dateFrom: ownerFilters.dateFrom,
          dateTo: ownerFilters.dateTo,
          search: ownerFilters.search,
        });
        setOwnerListings(ownerRes?.listings || []);
        if (ownerRes?.stats) setOwnerStats(ownerRes.stats);
        if (ownerRes?.sellers) setOwnerSellers(ownerRes.sellers);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to load portal products.');
    } finally {
      setLoadingData(false);
    }
  }, [isOwner, ownerFilters]);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  const handleRefreshAll = async () => {
    await Promise.all([loadPortalData(), Promise.resolve(onRefreshMarketplace())]);
  };

  // Create or Edit Product Handler
  const handleFormSubmit = async (payload: CreateListingSubmission) => {
    setSubmittingForm(true);
    try {
      if (editingListing) {
        await api.updatePortalListing(editingListing.id, payload);
        toast.success(`Updated "${payload.title}" successfully.`);
        setEditingListing(null);
        setActiveSection(isOwner ? 'OWNER_ALL' : 'SELLER_ALL');
      } else {
        const created = await api.createPortalListing(payload);
        if (created?.status === 'DRAFT') {
          toast.success('Product saved as Draft.');
          setActiveSection('SELLER_DRAFTS');
        } else if (created?.status === 'ACTIVE') {
          toast.success('Product published live to the marketplace!');
          setActiveSection(isOwner ? 'OWNER_LIVE' : 'SELLER_LIVE');
        } else {
          toast.success('Product submitted for Owner approval.');
          setActiveSection('SELLER_PENDING');
        }
      }
      await handleRefreshAll();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save product.');
    } finally {
      setSubmittingForm(false);
    }
  };

  const handlePublishListing = async (listing: Listing) => {
    setActionBusyId(listing.id);
    try {
      const updated = await api.publishPortalListing(listing.id);
      if (updated?.status === 'ACTIVE') {
        toast.success(`"${listing.title}" is now LIVE!`);
      } else {
        toast.success(`"${listing.title}" submitted for Owner approval.`);
      }
      await handleRefreshAll();
    } catch (err: any) {
      toast.error(err.message || 'Failed to publish listing.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleConfirmDeactivateOrReject = async () => {
    if (!confirmAction) return;
    const { type, listing, reason } = confirmAction;
    setActionBusyId(listing.id);
    try {
      if (type === 'DEACTIVATE') {
        await api.deactivatePortalListing(listing.id, reason.trim() || undefined);
        toast.success(`"${listing.title}" paused/deactivated. Active bid holds were safely released.`);
      } else {
        await api.moderateOwnerListing(listing.id, {
          action: 'REJECT',
          notes: reason.trim() || 'Rejected by Marketplace Owner',
        });
        toast.success(`"${listing.title}" rejected.`);
      }
      setConfirmAction(null);
      await handleRefreshAll();
    } catch (err: any) {
      toast.error(err.message || 'Action failed.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleOwnerApprove = async (listing: Listing) => {
    setActionBusyId(listing.id);
    try {
      await api.moderateOwnerListing(listing.id, {
        action: 'APPROVE_PUBLISH',
        notes: 'Approved via Owner Dashboard',
      });
      toast.success(`"${listing.title}" approved and live!`);
      await handleRefreshAll();
    } catch (err: any) {
      toast.error(err.message || 'Approval failed.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRelistConfirm = async (data: {
    startingPrice: number;
    reservePrice?: number | null;
    buyNowPrice?: number | null;
    durationDays: number;
    notes?: string;
  }) => {
    if (!relistingTarget) return;
    const res = await api.relistPortalListing(relistingTarget.id, data);
    const updated = res?.listing;
    if (updated?.status === 'ACTIVE') {
      toast.success(`"${relistingTarget.title}" is live again (Cycle #${updated.auctionCycle})!`);
    } else {
      toast.success(`Relist request for "${relistingTarget.title}" (Cycle #${updated?.auctionCycle}) submitted for approval.`);
    }
    setRelistingTarget(null);
    await handleRefreshAll();
  };

  // Filter rows per active section
  const visibleListings = useMemo(() => {
    const isOwnerView = activeSection.startsWith('OWNER_');
    const source = isOwnerView ? ownerListings : sellerListings;

    let sectionFiltered = source;
    switch (activeSection) {
      case 'SELLER_LIVE':
      case 'OWNER_LIVE':
        sectionFiltered = source.filter((l) => l.status === 'ACTIVE');
        break;
      case 'SELLER_DRAFTS':
        sectionFiltered = source.filter((l) => l.status === 'DRAFT');
        break;
      case 'SELLER_PENDING':
      case 'OWNER_PENDING':
        sectionFiltered = source.filter((l) => l.status === 'PENDING');
        break;
      case 'SELLER_EXPIRED':
      case 'OWNER_EXPIRED':
        sectionFiltered = source.filter((l) => l.status === 'ENDED' || l.status === 'NO_SALE');
        break;
      case 'OWNER_UNSOLD':
        sectionFiltered = source.filter((l) => ['ENDED', 'NO_SALE', 'DEACTIVATED', 'CANCELLED'].includes(l.status));
        break;
      case 'SELLER_SOLD':
      case 'OWNER_SOLD':
        sectionFiltered = source.filter((l) => l.status === 'SOLD');
        break;
      case 'OWNER_DEACTIVATED':
        sectionFiltered = source.filter((l) => l.status === 'DEACTIVATED' || l.status === 'CANCELLED');
        break;
      default:
        sectionFiltered = source;
    }

    if (!isOwnerView && sellerSearch.trim()) {
      const q = sellerSearch.toLowerCase().trim();
      sectionFiltered = sectionFiltered.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          (l.locationName || '').toLowerCase().includes(q) ||
          (l.categoryName || '').toLowerCase().includes(q)
      );
    }

    return sectionFiltered;
  }, [activeSection, ownerListings, sellerListings, sellerSearch]);

  const sellerNavItems: { id: SellerSection; label: string; count?: number; icon: React.ReactNode }[] = [
    { id: 'SELLER_OVERVIEW', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'SELLER_ADD', label: editingListing ? 'Edit Product' : 'Add New Product', icon: <PlusCircle className="w-4 h-4" /> },
    { id: 'SELLER_ALL', label: 'My Products', count: sellerStats.total, icon: <Package className="w-4 h-4" /> },
    { id: 'SELLER_LIVE', label: 'Live Auctions', count: sellerStats.live, icon: <Radio className="w-4 h-4" /> },
    { id: 'SELLER_DRAFTS', label: 'Draft Products', count: sellerStats.draft, icon: <FileEdit className="w-4 h-4" /> },
    { id: 'SELLER_PENDING', label: 'Pending Approval', count: sellerStats.pending, icon: <Clock className="w-4 h-4" /> },
    { id: 'SELLER_EXPIRED', label: 'Expired Listings', count: sellerStats.expired, icon: <TimerOff className="w-4 h-4" /> },
    { id: 'SELLER_SOLD', label: 'Sold Products', count: sellerStats.sold, icon: <CheckCircle2 className="w-4 h-4" /> },
  ];

  const ownerNavItems: { id: OwnerSection; label: string; count?: number; icon: React.ReactNode }[] = [
    { id: 'OWNER_ALL', label: 'All Products', count: ownerStats.all, icon: <Store className="w-4 h-4" /> },
    { id: 'OWNER_LIVE', label: 'Live Auctions', count: ownerStats.live, icon: <Radio className="w-4 h-4" /> },
    { id: 'OWNER_PENDING', label: 'Pending Approval', count: ownerStats.pending, icon: <Clock className="w-4 h-4" /> },
    { id: 'OWNER_EXPIRED', label: 'Expired Auctions', count: ownerStats.expired, icon: <TimerOff className="w-4 h-4" /> },
    { id: 'OWNER_UNSOLD', label: 'Unsold Products', count: ownerStats.unsold, icon: <AlertTriangle className="w-4 h-4" /> },
    { id: 'OWNER_SOLD', label: 'Sold Products', count: ownerStats.sold, icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'OWNER_DEACTIVATED', label: 'Deactivated Products', count: ownerStats.deactivated, icon: <PauseCircle className="w-4 h-4" /> },
    { id: 'OWNER_CONSOLE', label: 'Wallets & Platform Admin', icon: <Database className="w-4 h-4" /> },
  ];

  const startCreateProduct = () => {
    setEditingListing(null);
    setActiveSection('SELLER_ADD');
    setMobileNavOpen(false);
  };

  const startEditProduct = (item: Listing) => {
    setEditingListing(item);
    setActiveSection('SELLER_ADD');
    setMobileNavOpen(false);
  };

  const isOwnerModeView = activeSection.startsWith('OWNER_');

  const renderProductTable = (rows: Listing[], showSellerColumn: boolean) => {
    if (loadingData) {
      return (
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-12 text-center space-y-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#D99000] mx-auto" />
          <p className="text-xs text-[#6B7280] font-medium">Loading inventory records...</p>
        </div>
      );
    }

    if (rows.length === 0) {
      return (
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-12 text-center space-y-3">
          <Package className="w-9 h-9 text-slate-300 mx-auto" />
          <div>
            <h4 className="text-sm font-bold text-[#18181B]">No products in this view</h4>
            <p className="text-xs text-[#6B7280] mt-1">
              {activeSection === 'SELLER_DRAFTS'
                ? 'Save a new listing as a draft to prepare it before submitting.'
                : activeSection === 'SELLER_EXPIRED' || activeSection === 'OWNER_EXPIRED' || activeSection === 'OWNER_UNSOLD'
                  ? 'No expired or unsold auctions match your filters right now.'
                  : 'Create a listing or adjust your search/status filters.'}
            </p>
          </div>
          <button
            type="button"
            onClick={startCreateProduct}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#D99000] hover:bg-[#B87500] text-white font-bold text-xs rounded-lg cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>
      );
    }

    return (
      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F7F7F5] border-b border-[#E5E7EB] text-[10px] uppercase tracking-wider text-[#6B7280] font-bold">
                <th className="p-3.5">Product</th>
                {showSellerColumn && <th className="p-3.5">Seller</th>}
                <th className="p-3.5 text-right">Starting Price</th>
                <th className="p-3.5 text-right">Current Bid</th>
                <th className="p-3.5">Auction Status</th>
                <th className="p-3.5">End Date</th>
                <th className="p-3.5 text-center">Listing Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {rows.map((item) => {
                const auctionState = getAuctionStateLabel(item);
                const canRelist =
                  item.status !== 'SOLD' &&
                  ['ENDED', 'NO_SALE', 'DEACTIVATED', 'CANCELLED'].includes(item.status);
                const canEdit = item.status !== 'SOLD' && (isOwner || item.sellerId === currentUser.id);
                const canPublish =
                  item.status === 'DRAFT' ||
                  (isOwner && item.status === 'PENDING');
                const canDeactivate =
                  (item.status === 'ACTIVE' || item.status === 'PENDING') &&
                  (isOwner || item.sellerId === currentUser.id);
                const canModeratePending = isOwner && item.status === 'PENDING';
                const busy = actionBusyId === item.id;

                return (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Product cell */}
                    <td className="p-3.5">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <img
                          src={item.images?.[0] || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=400'}
                          alt={item.title}
                          className="w-12 h-12 rounded-lg object-cover border border-[#E5E7EB] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[#18181B] truncate max-w-[220px]">{item.title}</div>
                          <div className="text-[11px] text-[#6B7280] flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span>{item.categoryName || item.categoryId}</span>
                            <span>•</span>
                            <span className="font-semibold text-[#18181B]">Cycle #{item.auctionCycle || 1}</span>
                            {Number(item.relistCount) > 0 && (
                              <span className="text-[10px] text-amber-700 font-semibold">({item.relistCount}x relisted)</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Seller column (Owner view) */}
                    {showSellerColumn && (
                      <td className="p-3.5">
                        <div className="font-semibold text-[#18181B]">{item.sellerName}</div>
                        <div className="text-[10px] text-[#6B7280]">{item.sellerEmail || item.sellerId}</div>
                      </td>
                    )}

                    {/* Starting price */}
                    <td className="p-3.5 text-right font-semibold text-[#6B7280] whitespace-nowrap">
                      {formatNPR(item.startingPrice)}
                    </td>

                    {/* Current bid */}
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <div className="font-bold text-[#18181B]">{formatNPR(item.currentPrice)}</div>
                      <div className="text-[10px] text-[#6B7280]">
                        {item.activeBidCount ?? 0} cycle bids
                      </div>
                    </td>

                    {/* Auction status */}
                    <td className="p-3.5 whitespace-nowrap">
                      <span className={`text-[11px] ${auctionState.style}`}>{auctionState.label}</span>
                    </td>

                    {/* End date */}
                    <td className="p-3.5 whitespace-nowrap text-[#6B7280]">
                      <div>{new Date(item.endTime).toLocaleDateString()}</div>
                      <div className="text-[10px]">
                        {new Date(item.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>

                    {/* Listing status */}
                    <td className="p-3.5 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wider ${
                          STATUS_BADGES[item.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="p-3.5 text-right">
                      <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-[220px]">
                        {canRelist && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setRelistingTarget(item)}
                            className="px-2.5 py-1.5 bg-[#D99000] hover:bg-[#B87500] text-white font-bold text-[11px] rounded-lg flex items-center gap-1 cursor-pointer shadow-2xs"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Make Live Again</span>
                          </button>
                        )}

                        {canModeratePending && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleOwnerApprove(item)}
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Approve Live</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmAction({ type: 'REJECT', listing: item, reason: '' })}
                              className="px-2 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold text-[11px] rounded-lg flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}

                        {!canModeratePending && canPublish && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handlePublishListing(item)}
                            className="px-2.5 py-1.5 bg-[#18181B] hover:bg-black text-white font-bold text-[11px] rounded-lg flex items-center gap-1 cursor-pointer"
                          >
                            <PlayCircle className="w-3 h-3 text-[#D99000]" />
                            <span>{isOwner ? 'Publish Live' : 'Submit for Approval'}</span>
                          </button>
                        )}

                        {canDeactivate && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmAction({ type: 'DEACTIVATE', listing: item, reason: '' })}
                            className="px-2 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border border-zinc-300 font-semibold text-[11px] rounded-lg flex items-center gap-1 cursor-pointer"
                            title="Pause / Deactivate Listing"
                          >
                            <PauseCircle className="w-3 h-3" />
                            <span>Pause</span>
                          </button>
                        )}

                        {canEdit && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => startEditProduct(item)}
                            className="p-1.5 border border-[#E5E7EB] hover:border-[#D99000] text-[#18181B] rounded-lg cursor-pointer"
                            title="Edit Product"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setHistoryTarget(item)}
                          className="p-1.5 border border-[#E5E7EB] hover:border-[#18181B] text-[#18181B] rounded-lg cursor-pointer"
                          title="Inspect Ownership & Cycle History"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onViewListing(item.id)}
                          className="p-1.5 border border-[#E5E7EB] hover:border-[#18181B] text-[#6B7280] hover:text-[#18181B] rounded-lg cursor-pointer"
                          title="View Marketplace Page"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>

                        {item.status !== 'SOLD' && (
                          <button
                            type="button"
                            onClick={() => onDeleteListing(item.id)}
                            className="p-1.5 border border-red-200 hover:bg-red-50 text-red-600 rounded-lg cursor-pointer"
                            title="Delete Listing"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Portal Top Header */}
      <div className="bg-[#18181B] text-white rounded-2xl p-5 border border-slate-800 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="lg:hidden p-2 bg-slate-800 rounded-lg text-slate-200 cursor-pointer"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <div className="w-10 h-10 rounded-xl bg-[#D99000]/20 border border-[#D99000]/40 flex items-center justify-center shrink-0">
            {isOwner ? <Shield className="w-5 h-5 text-[#D99000]" /> : <Store className="w-5 h-5 text-[#D99000]" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight">
                {isOwner ? 'BidHive Owner & Seller Management Portal' : 'BidHive Seller Product Portal'}
              </h1>
              <span className="px-2 py-0.5 rounded bg-[#D99000] text-white text-[10px] font-bold uppercase tracking-wider">
                {isOwner ? 'OWNER / ADMIN' : 'SELLER'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Signed in as <strong className="text-slate-200">{currentUser.name}</strong> ({currentUser.email})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={startCreateProduct}
            className="px-4 py-2 bg-[#D99000] hover:bg-[#B87500] text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
          <button
            type="button"
            onClick={handleRefreshAll}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer border border-slate-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={onBackToMarketplace}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer border border-slate-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Marketplace</span>
          </button>
        </div>
      </div>

      {/* Main Portal Body: Sidebar + Content */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar */}
        <aside
          className={`w-full lg:w-64 shrink-0 bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-5 shadow-2xs ${
            mobileNavOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          {isOwner && (
            <div className="space-y-1.5">
              <div className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-[#D99000] flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                <span>Owner Control</span>
              </div>
              <nav className="space-y-1">
                {ownerNavItems.map((item) => {
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setEditingListing(null);
                        setActiveSection(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#18181B] text-white'
                          : 'text-[#4B5563] hover:bg-[#F7F7F5] hover:text-[#18181B]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {item.icon}
                        <span>{item.label}</span>
                      </span>
                      {typeof item.count === 'number' && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            active ? 'bg-[#D99000] text-white' : 'bg-[#F7F7F5] text-[#18181B]'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-[#6B7280] flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5" />
              <span>{isOwner ? 'My Seller Inventory' : 'Seller Dashboard'}</span>
            </div>
            <nav className="space-y-1">
              {sellerNavItems.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id !== 'SELLER_ADD') setEditingListing(null);
                      setActiveSection(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#D99000] text-white font-bold'
                        : 'text-[#4B5563] hover:bg-[#F7F7F5] hover:text-[#18181B]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          active ? 'bg-black/20 text-white' : 'bg-[#F7F7F5] text-[#18181B]'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content Workspace */}
        <section className="flex-1 min-w-0 w-full space-y-5">
          {/* SELLER OVERVIEW */}
          {activeSection === 'SELLER_OVERVIEW' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  { label: 'Total Products', value: sellerStats.total, accent: 'border-slate-200', target: 'SELLER_ALL' as PortalSection },
                  { label: 'Live Products', value: sellerStats.live, accent: 'border-emerald-300 bg-emerald-50/40', target: 'SELLER_LIVE' as PortalSection },
                  { label: 'Pending Products', value: sellerStats.pending, accent: 'border-amber-300 bg-amber-50/40', target: 'SELLER_PENDING' as PortalSection },
                  { label: 'Expired Products', value: sellerStats.expired, accent: 'border-orange-300 bg-orange-50/40', target: 'SELLER_EXPIRED' as PortalSection },
                  { label: 'Sold Products', value: sellerStats.sold, accent: 'border-blue-300 bg-blue-50/40', target: 'SELLER_SOLD' as PortalSection },
                ].map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={() => setActiveSection(stat.target)}
                    className={`bg-white border ${stat.accent} rounded-xl p-4 text-left hover:shadow-xs transition-all cursor-pointer`}
                  >
                    <div className="text-[11px] font-semibold text-[#6B7280]">{stat.label}</div>
                    <div className="text-2xl font-extrabold text-[#18181B] mt-1">{stat.value}</div>
                  </button>
                ))}
              </div>

              <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-[#18181B]">Manage & Relist Your Second-Hand Inventory</h2>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Create draft products, submit items for marketplace approval, or make unsold expired auctions live again.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startCreateProduct}
                  className="px-4 py-2.5 bg-[#D99000] hover:bg-[#B87500] text-white font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Add New Product</span>
                </button>
              </div>

              {renderProductTable(sellerListings, false)}
            </div>
          )}

          {/* ADD / EDIT PRODUCT */}
          {activeSection === 'SELLER_ADD' && (
            <CreateListingForm
              categories={categories}
              initialListing={editingListing}
              mode={editingListing ? 'edit' : 'create'}
              canPublishDirectly={isOwner}
              allowDraft={!editingListing}
              isSubmitting={submittingForm}
              onSubmit={handleFormSubmit}
              onCancel={() => {
                setEditingListing(null);
                setActiveSection(isOwner ? 'OWNER_ALL' : 'SELLER_ALL');
              }}
            />
          )}

          {/* OWNER PLATFORM / WALLET CONSOLE */}
          {activeSection === 'OWNER_CONSOLE' && isOwner && (
            <AdminPanel
              listings={ownerListings.length > 0 ? ownerListings : sellerListings}
              users={usersList}
              reports={reportsList}
              transactions={transactions}
              commissionRate={commissionRate}
              onSetCommissionRate={onSetCommissionRate}
              onApproveListing={onApproveListing}
              onRejectListing={onRejectListing}
              onResolveReport={onResolveReport}
              onToggleUserBan={onToggleUserBan}
              onDeleteListing={onDeleteListing}
              onDeleteUser={onDeleteUser}
              onRefreshAllData={handleRefreshAll}
            />
          )}

          {/* SELLER LISTING SECTIONS */}
          {['SELLER_ALL', 'SELLER_LIVE', 'SELLER_DRAFTS', 'SELLER_PENDING', 'SELLER_EXPIRED', 'SELLER_SOLD'].includes(
            activeSection
          ) && (
            <div className="space-y-4">
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[#18181B]">
                    {sellerNavItems.find((i) => i.id === activeSection)?.label || 'My Products'}
                  </h2>
                  <p className="text-[11px] text-[#6B7280]">
                    {activeSection === 'SELLER_EXPIRED'
                      ? 'Expired or unsold products eligible to be made live again on a fresh auction cycle.'
                      : 'Only products owned by your account are displayed and editable here.'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={sellerSearch}
                      onChange={(e) => setSellerSearch(e.target.value)}
                      placeholder="Search your products..."
                      className="pl-8 pr-3 py-1.5 bg-[#F7F7F5] border border-[#E5E7EB] rounded-lg text-xs focus:outline-none focus:border-[#D99000]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={startCreateProduct}
                    className="px-3 py-1.5 bg-[#D99000] hover:bg-[#B87500] text-white font-bold text-xs rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Add New Product</span>
                  </button>
                </div>
              </div>

              {renderProductTable(visibleListings, false)}
            </div>
          )}

          {/* OWNER PRODUCT SECTIONS */}
          {isOwner &&
            isOwnerModeView &&
            activeSection !== 'OWNER_CONSOLE' && (
              <div className="space-y-4">
                {/* Owner Stats Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                  {[
                    { label: 'All', val: ownerStats.all, target: 'OWNER_ALL' as OwnerSection },
                    { label: 'Live', val: ownerStats.live, target: 'OWNER_LIVE' as OwnerSection },
                    { label: 'Pending', val: ownerStats.pending, target: 'OWNER_PENDING' as OwnerSection },
                    { label: 'Expired', val: ownerStats.expired, target: 'OWNER_EXPIRED' as OwnerSection },
                    { label: 'Unsold', val: ownerStats.unsold, target: 'OWNER_UNSOLD' as OwnerSection },
                    { label: 'Sold', val: ownerStats.sold, target: 'OWNER_SOLD' as OwnerSection },
                    { label: 'Deactivated', val: ownerStats.deactivated, target: 'OWNER_DEACTIVATED' as OwnerSection },
                  ].map((card) => (
                    <button
                      key={card.label}
                      type="button"
                      onClick={() => setActiveSection(card.target)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        activeSection === card.target
                          ? 'bg-[#18181B] text-white border-[#18181B]'
                          : 'bg-white text-[#18181B] border-[#E5E7EB] hover:border-[#D99000]'
                      }`}
                    >
                      <div className={`text-[10px] font-semibold ${activeSection === card.target ? 'text-slate-300' : 'text-[#6B7280]'}`}>
                        {card.label}
                      </div>
                      <div className="text-lg font-extrabold mt-0.5">{card.val}</div>
                    </button>
                  ))}
                </div>

                {/* Multi-Filter Bar */}
                <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#18181B]">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#D99000]" />
                      <span>Owner Inventory Filters</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setOwnerFilters({
                          sellerId: 'ALL',
                          categoryId: 'ALL',
                          status: 'ALL',
                          auctionState: 'ALL',
                          dateFrom: '',
                          dateTo: '',
                          search: '',
                        })
                      }
                      className="text-[11px] font-semibold text-[#D99000] hover:underline cursor-pointer"
                    >
                      Reset All Filters
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
                    <div className="relative lg:col-span-2">
                      <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search title, seller, ID or location..."
                        value={ownerFilters.search}
                        onChange={(e) => setOwnerFilters((prev) => ({ ...prev, search: e.target.value }))}
                        className="w-full pl-8 pr-3 py-2 bg-[#F7F7F5] border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#D99000]"
                      />
                    </div>

                    <select
                      value={ownerFilters.sellerId}
                      onChange={(e) => setOwnerFilters((prev) => ({ ...prev, sellerId: e.target.value }))}
                      className="px-2.5 py-2 bg-[#F7F7F5] border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#D99000]"
                    >
                      <option value="ALL">All Sellers</option>
                      {ownerSellers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={ownerFilters.categoryId}
                      onChange={(e) => setOwnerFilters((prev) => ({ ...prev, categoryId: e.target.value }))}
                      className="px-2.5 py-2 bg-[#F7F7F5] border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#D99000]"
                    >
                      <option value="ALL">All Categories</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={ownerFilters.status}
                      onChange={(e) => setOwnerFilters((prev) => ({ ...prev, status: e.target.value }))}
                      className="px-2.5 py-2 bg-[#F7F7F5] border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#D99000]"
                    >
                      <option value="ALL">All Listing Statuses</option>
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="PENDING">PENDING</option>
                      <option value="DRAFT">DRAFT</option>
                      <option value="EXPIRED_UNSOLD">EXPIRED / UNSOLD</option>
                      <option value="SOLD">SOLD</option>
                      <option value="DEACTIVATED">DEACTIVATED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>

                    <select
                      value={ownerFilters.auctionState}
                      onChange={(e) => setOwnerFilters((prev) => ({ ...prev, auctionState: e.target.value }))}
                      className="px-2.5 py-2 bg-[#F7F7F5] border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#D99000]"
                    >
                      <option value="ALL">All Auction States</option>
                      <option value="LIVE">Live Bidding</option>
                      <option value="ENDED">Ended</option>
                      <option value="UNSOLD">Unsold Only</option>
                      <option value="NOT_STARTED">Draft / Pending / Paused</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
                    <div className="flex items-center gap-1.5">
                      <Filter className="w-3.5 h-3.5 text-[#6B7280]" />
                      <span className="text-[#6B7280] font-semibold">Created From:</span>
                      <input
                        type="date"
                        value={ownerFilters.dateFrom}
                        onChange={(e) => setOwnerFilters((prev) => ({ ...prev, dateFrom: e.target.value }))}
                        className="px-2.5 py-1 bg-[#F7F7F5] border border-[#E5E7EB] rounded-lg"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#6B7280] font-semibold">To:</span>
                      <input
                        type="date"
                        value={ownerFilters.dateTo}
                        onChange={(e) => setOwnerFilters((prev) => ({ ...prev, dateTo: e.target.value }))}
                        className="px-2.5 py-1 bg-[#F7F7F5] border border-[#E5E7EB] rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {renderProductTable(visibleListings, true)}
              </div>
            )}
        </section>
      </div>

      {/* Confirmation Dialog for Pause/Deactivate or Reject */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl overflow-hidden p-6 space-y-4 text-xs">
            <div className="flex items-center gap-2.5 text-[#18181B]">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <h3 className="text-sm font-extrabold">
                {confirmAction.type === 'DEACTIVATE'
                  ? `Pause / Deactivate "${confirmAction.listing.title}"?`
                  : `Reject Listing "${confirmAction.listing.title}"?`}
              </h3>
            </div>
            <p className="text-[#6B7280] leading-relaxed">
              {confirmAction.type === 'DEACTIVATE'
                ? 'This product will be removed from active bidding and any active cycle wallet holds will be safely released back to bidders. Historical records remain intact.'
                : 'This pending product will be marked CANCELLED and the seller will be notified with your note.'}
            </p>
            <div className="space-y-1">
              <label className="block font-semibold text-[#18181B]">Reason / Note (Optional)</label>
              <input
                type="text"
                value={confirmAction.reason}
                onChange={(e) => setConfirmAction({ ...confirmAction, reason: e.target.value })}
                placeholder="Enter reason or moderation note..."
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#D99000]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 border border-[#E5E7EB] rounded-lg font-semibold text-[#18181B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusyId === confirmAction.listing.id}
                onClick={handleConfirmDeactivateOrReject}
                className="px-4 py-2 bg-[#18181B] hover:bg-black text-white font-bold rounded-lg cursor-pointer"
              >
                {actionBusyId === confirmAction.listing.id ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Make Live Again Modal */}
      {relistingTarget && (
        <MakeLiveAgainModal
          listing={relistingTarget}
          isOwner={isOwner}
          isOpen={true}
          onClose={() => setRelistingTarget(null)}
          onConfirm={handleRelistConfirm}
        />
      )}

      {/* Listing Ownership & History Modal */}
      {historyTarget && (
        <ListingHistoryModal
          listing={historyTarget}
          isOpen={true}
          onClose={() => setHistoryTarget(null)}
        />
      )}
    </div>
  );
}
