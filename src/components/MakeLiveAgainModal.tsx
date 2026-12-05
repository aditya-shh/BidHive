import React, { useState, useMemo } from 'react';
import { Listing } from '../types';
import { RefreshCw, X, Calendar, ShieldCheck, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

interface MakeLiveAgainModalProps {
  listing: Listing;
  isOwner: boolean;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    startingPrice: number;
    reservePrice?: number | null;
    buyNowPrice?: number | null;
    durationDays: number;
    notes?: string;
  }) => Promise<void>;
}

const formatNPR = (val: number) => `Rs. ${(val || 0).toLocaleString('en-IN')}`;

export default function MakeLiveAgainModal({
  listing,
  isOwner,
  isOpen,
  onClose,
  onConfirm,
}: MakeLiveAgainModalProps) {
  const [startingPrice, setStartingPrice] = useState(String(listing.startingPrice || listing.currentPrice || 100));
  const [reservePrice, setReservePrice] = useState(listing.reservePrice ? String(listing.reservePrice) : '');
  const [buyNowPrice, setBuyNowPrice] = useState(listing.buyNowPrice ? String(listing.buyNowPrice) : '');
  const [durationDays, setDurationDays] = useState('3');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewEndDate = useMemo(() => {
    const days = Math.max(1, parseInt(durationDays) || 3);
    const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    return d.toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }, [durationDays]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const startP = Number(startingPrice);
    if (isNaN(startP) || startP <= 0) {
      setError('New starting price must be a positive NPR amount.');
      return;
    }

    const resP = reservePrice.trim() ? Number(reservePrice) : null;
    if (resP !== null && (isNaN(resP) || resP < startP)) {
      setError('Reserve price must be greater than or equal to the new starting price.');
      return;
    }

    const bnP = buyNowPrice.trim() ? Number(buyNowPrice) : null;
    if (bnP !== null && (isNaN(bnP) || bnP <= startP)) {
      setError('Buy Now price must be strictly greater than the new starting price.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm({
        startingPrice: startP,
        reservePrice: resP,
        buyNowPrice: bnP,
        durationDays: Number(durationDays) || 3,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to relist product.');
    } finally {
      setSubmitting(false);
    }
  };

  const currentCycle = listing.auctionCycle || 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl overflow-hidden my-8">
        <div className="bg-[#18181B] px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#D99000]/20 border border-[#D99000]/40 flex items-center justify-center">
              <RefreshCw className="w-4 h-4 text-[#D99000]" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold">Make Product Live Again</h2>
              <p className="text-[11px] text-slate-400">
                Start Auction Cycle #{currentCycle + 1} while preserving Cycle #{currentCycle} history
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs">
          {/* Product Summary */}
          <div className="flex items-center gap-3 p-3.5 bg-[#F7F7F5] border border-[#E5E7EB] rounded-xl">
            <img
              src={listing.images?.[0] || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=400'}
              alt={listing.title}
              className="w-16 h-16 rounded-lg object-cover border border-[#E5E7EB] shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-sm text-[#18181B] truncate">{listing.title}</h3>
                <span className="px-2 py-0.5 bg-slate-200 text-[#18181B] rounded text-[10px] font-bold">
                  Cycle #{currentCycle} → #{currentCycle + 1}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-[#6B7280]">
                <div>
                  Previous Price: <strong className="text-[#18181B]">{formatNPR(listing.currentPrice)}</strong>
                </div>
                <div>
                  Previous End: <strong className="text-[#18181B]">{new Date(listing.endTime).toLocaleDateString()}</strong>
                </div>
                <div>
                  Seller: <strong className="text-[#18181B]">{listing.sellerName}</strong>
                </div>
                <div>
                  Prior Status: <strong className="text-amber-700">{listing.status}</strong>
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* New Cycle Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block font-semibold text-[#18181B]">New Starting Price (Rs) *</label>
              <input
                type="number"
                required
                min="10"
                value={startingPrice}
                onChange={(e) => setStartingPrice(e.target.value)}
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg font-bold text-[#18181B] focus:outline-none focus:border-[#D99000]"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[#18181B]">Reserve Price (Opt)</label>
              <input
                type="number"
                min="0"
                placeholder="No reserve"
                value={reservePrice}
                onChange={(e) => setReservePrice(e.target.value)}
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg font-bold text-[#18181B] focus:outline-none focus:border-[#D99000]"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[#18181B]">Buy Now Price (Opt)</label>
              <input
                type="number"
                min="0"
                placeholder="Disabled"
                value={buyNowPrice}
                onChange={(e) => setBuyNowPrice(e.target.value)}
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg font-bold text-[#18181B] focus:outline-none focus:border-[#D99000]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
            <div className="space-y-1">
              <label className="block font-semibold text-[#18181B]">New Auction Duration *</label>
              <select
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg bg-white text-[#18181B] font-semibold focus:outline-none focus:border-[#D99000]"
              >
                <option value="1">1 Day</option>
                <option value="3">3 Days</option>
                <option value="5">5 Days</option>
                <option value="7">7 Days</option>
                <option value="14">14 Days</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[#18181B]">New Auction End Date</label>
              <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-[#18181B] font-bold flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-[#D99000]" />
                <span>{previewEndDate}</span>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block font-semibold text-[#18181B]">Relist Reason / Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Price adjusted after unsold previous cycle"
              className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-[#18181B] focus:outline-none focus:border-[#D99000]"
            />
          </div>

          {/* Safety & Moderation Rules Box */}
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1.5 text-[11px] text-emerald-900">
            <div className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>Cycle Safety & Moderation Guarantee</span>
            </div>
            <ul className="space-y-1 pl-5 list-disc text-emerald-800">
              <li>Previous cycle bids and transaction records are archived intact and will never carry into Cycle #{currentCycle + 1}.</li>
              <li>Original product ownership and user wallet balances remain completely untouched.</li>
              <li>
                {isOwner
                  ? 'Owner authorization: product becomes LIVE immediately upon confirmation.'
                  : 'Seller moderation rule: relisted cycle enters Pending Approval until verified live by Owner.'}
              </li>
            </ul>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E5E7EB]">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 border border-[#E5E7EB] rounded-lg font-semibold text-[#18181B] hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#D99000] hover:bg-[#B87500] text-white font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{submitting ? 'Relisting...' : isOwner ? 'Confirm & Make Live Again' : 'Confirm & Submit Relist'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
