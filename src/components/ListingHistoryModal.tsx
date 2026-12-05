import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Listing } from '../types';
import { X, History, UserCheck, Shield, Gavel, CreditCard, FileText, Loader2, AlertCircle } from 'lucide-react';

interface ListingHistoryModalProps {
  listing: Listing;
  isOpen: boolean;
  onClose: () => void;
}

const formatNPR = (v: number) => `Rs. ${(v || 0).toLocaleString('en-IN')}`;

export default function ListingHistoryModal({ listing, isOpen, onClose }: ListingHistoryModalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [historyData, setHistoryData] = useState<any>(null);

  useEffect(() => {
    if (!isOpen || !listing?.id) return;
    setLoading(true);
    setError(null);
    api.getPortalListingHistory(listing.id)
      .then((res) => setHistoryData(res))
      .catch((err: any) => setError(err.message || 'Failed to load product history'))
      .finally(() => setLoading(false));
  }, [isOpen, listing?.id]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl overflow-hidden my-8">
        <div className="bg-[#18181B] px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <History className="w-5 h-5 text-[#D99000] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold truncate">Product Ownership & Cycle History</h2>
              <p className="text-[11px] text-slate-400 truncate">{listing.title} ({listing.id})</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6 text-xs">
          {loading ? (
            <div className="py-12 text-center space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#D99000] mx-auto" />
              <p className="text-[#6B7280] font-medium">Loading ownership, cycle history, and audit trail...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : historyData ? (
            <>
              {/* Ownership & Moderation Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-[#F7F7F5] border border-[#E5E7EB] rounded-xl space-y-2">
                  <div className="font-bold text-[#18181B] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                    <UserCheck className="w-3.5 h-3.5 text-[#D99000]" /> Ownership Details
                  </div>
                  <div className="space-y-1 text-[#6B7280]">
                    <div>Owner / Seller: <strong className="text-[#18181B]">{historyData.seller?.name || listing.sellerName}</strong></div>
                    <div>Email: <strong className="text-[#18181B]">{historyData.seller?.email || 'N/A'}</strong></div>
                    <div>Account Role: <strong className="text-[#18181B]">{historyData.seller?.role || 'SELLER'}</strong></div>
                    <div>Category: <strong className="text-[#18181B]">{historyData.category?.name || listing.categoryId}</strong></div>
                    <div>Location: <strong className="text-[#18181B]">{historyData.listing?.locationName || listing.locationName}</strong></div>
                  </div>
                </div>

                <div className="p-4 bg-[#F7F7F5] border border-[#E5E7EB] rounded-xl space-y-2">
                  <div className="font-bold text-[#18181B] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                    <Shield className="w-3.5 h-3.5 text-[#D99000]" /> Moderation & Cycle State
                  </div>
                  <div className="space-y-1 text-[#6B7280]">
                    <div>Current Status: <strong className="text-[#18181B]">{historyData.listing?.status}</strong></div>
                    <div>Active Cycle: <strong className="text-[#18181B]">Cycle #{historyData.listing?.auctionCycle || 1}</strong> (Relisted {historyData.listing?.relistCount || 0}x)</div>
                    <div>Moderated By: <strong className="text-[#18181B]">{historyData.listing?.moderatedBy || 'Pending / Auto'}</strong></div>
                    <div>Notes: <strong className="text-[#18181B]">{historyData.listing?.moderationNotes || 'None'}</strong></div>
                    <div>Last Updated: <strong className="text-[#18181B]">{historyData.listing?.updatedAt ? new Date(historyData.listing.updatedAt).toLocaleString() : 'N/A'}</strong></div>
                  </div>
                </div>
              </div>

              {/* Relist / Previous Cycles */}
              <div className="space-y-2">
                <h3 className="font-bold text-[#18181B] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                  <History className="w-3.5 h-3.5 text-[#D99000]" /> Previous Auction Cycles ({historyData.cycles?.length || 0})
                </h3>
                {(!historyData.cycles || historyData.cycles.length === 0) ? (
                  <p className="p-3 bg-slate-50 border border-[#E5E7EB] rounded-lg text-[#6B7280]">
                    No archived previous cycles yet (currently on original Cycle #1).
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-[#E5E7EB] rounded-xl">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-[#F7F7F5] text-[10px] uppercase text-[#6B7280]">
                        <tr>
                          <th className="p-2.5">Cycle</th>
                          <th className="p-2.5">Starting Price</th>
                          <th className="p-2.5">Final Price</th>
                          <th className="p-2.5">Bids</th>
                          <th className="p-2.5">Outcome</th>
                          <th className="p-2.5">Ended At</th>
                          <th className="p-2.5">Relisted By</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {historyData.cycles.map((c: any) => (
                          <tr key={c.id}>
                            <td className="p-2.5 font-bold">Cycle #{c.cycleNumber}</td>
                            <td className="p-2.5">{formatNPR(c.startingPrice)}</td>
                            <td className="p-2.5 font-semibold">{formatNPR(c.finalPrice)}</td>
                            <td className="p-2.5">{c.bidCount}</td>
                            <td className="p-2.5 font-semibold">{c.outcome}</td>
                            <td className="p-2.5 text-[#6B7280]">{new Date(c.endTime).toLocaleDateString()}</td>
                            <td className="p-2.5 text-[#6B7280]">{c.relistedByRole || 'N/A'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Historical Bids */}
              <div className="space-y-2">
                <h3 className="font-bold text-[#18181B] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                  <Gavel className="w-3.5 h-3.5 text-[#D99000]" /> Historical Bid Ledger ({historyData.bids?.length || 0})
                </h3>
                {(!historyData.bids || historyData.bids.length === 0) ? (
                  <p className="p-3 bg-slate-50 border border-[#E5E7EB] rounded-lg text-[#6B7280]">No bids placed on this product yet.</p>
                ) : (
                  <div className="overflow-x-auto border border-[#E5E7EB] rounded-xl max-h-48">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-[#F7F7F5] text-[10px] uppercase text-[#6B7280] sticky top-0">
                        <tr>
                          <th className="p-2.5">Cycle</th>
                          <th className="p-2.5">Bidder</th>
                          <th className="p-2.5">Amount</th>
                          <th className="p-2.5">Status</th>
                          <th className="p-2.5">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {historyData.bids.map((b: any) => (
                          <tr key={b.id}>
                            <td className="p-2.5 font-bold">#{b.auctionCycle || 1}</td>
                            <td className="p-2.5">{b.bidderName}</td>
                            <td className="p-2.5 font-bold text-[#18181B]">{formatNPR(b.amount)}</td>
                            <td className="p-2.5">{b.status}</td>
                            <td className="p-2.5 text-[#6B7280]">{new Date(b.placedAt).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Transactions */}
              {historyData.transactions?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-bold text-[#18181B] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                    <CreditCard className="w-3.5 h-3.5 text-[#D99000]" /> Sale Transactions
                  </h3>
                  <div className="space-y-1.5">
                    {historyData.transactions.map((t: any) => (
                      <div key={t.id} className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex flex-wrap justify-between gap-2">
                        <div>
                          <span className="font-bold text-emerald-950">{t.buyerName}</span> • Cycle #{t.auctionCycle || 1} • {formatNPR(t.finalAmount)}
                        </div>
                        <div className="font-bold text-emerald-800">{t.paymentStatus} / {t.orderStatus}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Audit Logs */}
              <div className="space-y-2">
                <h3 className="font-bold text-[#18181B] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                  <FileText className="w-3.5 h-3.5 text-[#D99000]" /> Audit Trail ({historyData.auditLogs?.length || 0})
                </h3>
                {(!historyData.auditLogs || historyData.auditLogs.length === 0) ? (
                  <p className="p-3 bg-slate-50 border border-[#E5E7EB] rounded-lg text-[#6B7280]">No audit entries recorded yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {historyData.auditLogs.map((log: any) => (
                      <div key={log.id} className="p-2.5 bg-[#F7F7F5] border border-[#E5E7EB] rounded-lg flex flex-wrap justify-between gap-2">
                        <div>
                          <span className="font-bold text-[#18181B] mr-2">[{log.action}]</span>
                          <span className="text-[#4B5563]">{log.details}</span>
                        </div>
                        <span className="text-[10px] text-[#6B7280] shrink-0">
                          {log.userName} • {new Date(log.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
