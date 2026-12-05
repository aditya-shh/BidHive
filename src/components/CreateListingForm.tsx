import React, { useState, useEffect } from 'react';
import { Category, Condition, Listing } from '../types';
import { Upload, X, Save, Send, Loader2 } from 'lucide-react';
import ItemLocationMap from './ItemLocationMap';

export interface CreateListingSubmission extends Partial<Listing> {
  durationDays?: number;
  saveAsDraft?: boolean;
  publishImmediately?: boolean;
}

interface CreateListingFormProps {
  categories: Category[];
  onSubmit: (listingData: CreateListingSubmission) => void | Promise<void>;
  onCancel: () => void;
  initialListing?: Listing | null;
  mode?: 'create' | 'edit';
  canPublishDirectly?: boolean;
  allowDraft?: boolean;
  isSubmitting?: boolean;
}

const STOCK_NEPAL_PRESETS = [
  { name: 'Royal Enfield Bike', url: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=800' },
  { name: 'Singing Bowl', url: 'https://images.unsplash.com/photo-1603006905393-21a48c9bf727?w=800' },
  { name: 'Trekking Pack', url: 'https://images.unsplash.com/photo-1501555088652-021faa106b9b?w=800' },
  { name: 'Traditional Dhaka', url: 'https://images.unsplash.com/photo-1621847468516-1ee7d0786b28?w=800' },
  { name: 'Fuji Camera', url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800' },
  { name: 'MacBook Pro', url: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800' }
];

function inferDurationDays(listing?: Listing | null): string {
  if (!listing?.startTime || !listing?.endTime) return '3';
  const diffDays = Math.round((new Date(listing.endTime).getTime() - new Date(listing.startTime).getTime()) / (24 * 60 * 60 * 1000));
  if ([1, 3, 5, 7, 14].includes(diffDays)) return String(diffDays);
  if (diffDays > 0 && diffDays <= 30) return String(diffDays);
  return '3';
}

export default function CreateListingForm({
  categories,
  onSubmit,
  onCancel,
  initialListing = null,
  mode = 'create',
  canPublishDirectly = false,
  allowDraft = true,
  isSubmitting = false,
}: CreateListingFormProps) {
  const [formData, setFormData] = useState({
    title: initialListing?.title || '',
    categoryId: initialListing?.categoryId || categories[0]?.id || '',
    condition: (initialListing?.condition || 'GOOD') as Condition,
    startingPrice: initialListing?.startingPrice ? String(initialListing.startingPrice) : '',
    reservePrice: initialListing?.reservePrice ? String(initialListing.reservePrice) : '',
    buyNowPrice: initialListing?.buyNowPrice ? String(initialListing.buyNowPrice) : '',
    durationDays: inferDurationDays(initialListing),
    description: initialListing?.description || '',
    imageUrls: initialListing?.images ? [...initialListing.images] : ([] as string[]),
    locationName: initialListing?.locationName || 'Kathmandu, Nepal',
    latitude: initialListing?.latitude ?? 27.700769,
    longitude: initialListing?.longitude ?? 85.316853,
  });

  useEffect(() => {
    if (initialListing) {
      setFormData({
        title: initialListing.title || '',
        categoryId: initialListing.categoryId || categories[0]?.id || '',
        condition: (initialListing.condition || 'GOOD') as Condition,
        startingPrice: initialListing.startingPrice ? String(initialListing.startingPrice) : '',
        reservePrice: initialListing.reservePrice ? String(initialListing.reservePrice) : '',
        buyNowPrice: initialListing.buyNowPrice ? String(initialListing.buyNowPrice) : '',
        durationDays: inferDurationDays(initialListing),
        description: initialListing.description || '',
        imageUrls: initialListing.images ? [...initialListing.images] : [],
        locationName: initialListing.locationName || 'Kathmandu, Nepal',
        latitude: initialListing.latitude ?? 27.700769,
        longitude: initialListing.longitude ?? 85.316853,
      });
    }
  }, [initialListing, categories]);

  const [errorMsg, setErrorMsg] = useState('');

  const buildPayloadAndSubmit = (saveAsDraft: boolean) => {
    setErrorMsg('');

    if (!formData.title.trim()) {
      setErrorMsg('Please enter a descriptive title.');
      return;
    }
    if (!formData.description.trim()) {
      setErrorMsg('Please write a clear description of the item state.');
      return;
    }

    const startP = parseFloat(formData.startingPrice);
    if (isNaN(startP) || startP <= 0) {
      setErrorMsg('Starting price must be a valid positive amount in NPR.');
      return;
    }

    let reserveP: number | undefined = undefined;
    if (formData.reservePrice) {
      reserveP = parseFloat(formData.reservePrice);
      if (isNaN(reserveP) || reserveP < startP) {
        setErrorMsg('Reserve price must be greater than or equal to starting price.');
        return;
      }
    }

    let buyNowP: number | undefined = undefined;
    if (formData.buyNowPrice) {
      buyNowP = parseFloat(formData.buyNowPrice);
      if (isNaN(buyNowP) || buyNowP <= startP) {
        setErrorMsg('Buy Now price must be strictly greater than starting price.');
        return;
      }
    }

    const finalImages = formData.imageUrls.length > 0
      ? formData.imageUrls
      : ['https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=800'];

    const durationDaysNum = parseInt(formData.durationDays) || 3;
    const durationMs = durationDaysNum * 24 * 60 * 60 * 1000;
    const endTime = new Date(Date.now() + durationMs).toISOString();

    const targetStatus = saveAsDraft
      ? 'DRAFT'
      : mode === 'edit'
        ? initialListing?.status || (canPublishDirectly ? 'ACTIVE' : 'PENDING')
        : canPublishDirectly
          ? 'ACTIVE'
          : 'PENDING';

    onSubmit({
      title: formData.title.trim(),
      categoryId: formData.categoryId,
      condition: formData.condition,
      startingPrice: startP,
      reservePrice: reserveP,
      buyNowPrice: buyNowP,
      currentPrice: initialListing && mode === 'edit' ? initialListing.currentPrice : startP,
      startTime: new Date().toISOString(),
      endTime,
      durationDays: durationDaysNum,
      description: formData.description.trim(),
      images: finalImages,
      locationName: formData.locationName,
      latitude: formData.latitude,
      longitude: formData.longitude,
      status: targetStatus,
      saveAsDraft,
      publishImmediately: !saveAsDraft && canPublishDirectly,
    });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    buildPayloadAndSubmit(false);
  };

  const addPresetImage = (url: string) => {
    if (formData.imageUrls.length >= 5) {
      setErrorMsg('You can add up to 5 images maximum.');
      return;
    }
    if (!formData.imageUrls.includes(url)) {
      setFormData({
        ...formData,
        imageUrls: [...formData.imageUrls, url]
      });
    }
  };

  const removeImage = (index: number) => {
    setFormData({
      ...formData,
      imageUrls: formData.imageUrls.filter((_, idx) => idx !== index)
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (formData.imageUrls.length + files.length > 5) {
      setErrorMsg('You can attach up to 5 images maximum.');
      return;
    }

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setFormData((prev) => ({
            ...prev,
            imageUrls: [...prev.imageUrls, reader.result as string]
          }));
        }
      };
      reader.readAsDataURL(file as any);
    });
  };

  const primaryLabel = mode === 'edit'
    ? 'Save Listing Changes'
    : canPublishDirectly
      ? 'Publish Auction Live'
      : 'Submit for Approval';

  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-xs p-6 max-w-3xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex justify-between items-center border-b border-[#E5E7EB] pb-4">
        <div>
          <h2 className="text-lg font-bold text-[#18181B]">
            {mode === 'edit' ? `Edit Product: ${initialListing?.title}` : 'List an Item for Auction'}
          </h2>
          <p className="text-xs text-[#6B7280]">
            {mode === 'edit'
              ? 'Update product specifications, photos, pickup pin, or eligible auction settings.'
              : 'Provide clear details and photos for Nepali bidders, or save as a draft first.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="p-1 text-[#6B7280] hover:text-[#18181B] rounded transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg font-medium">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="space-y-6 text-xs">
        
        {/* Section 1: Product Information */}
        <div className="space-y-4">
          <h3 className="font-bold text-sm text-[#18181B] border-b border-[#E5E7EB] pb-1">
            1. Product Information
          </h3>

          <div className="space-y-1">
            <label className="block font-semibold text-[#18181B]">Listing Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Royal Enfield Himalayan Lot 92 Pa with metal panniers"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-xs text-[#18181B] focus:outline-none focus:border-[#D99000]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block font-semibold text-[#18181B]">Category *</label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-xs text-[#18181B] bg-white focus:outline-none focus:border-[#D99000]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[#18181B]">Item Condition *</label>
              <select
                value={formData.condition}
                onChange={(e) => setFormData({ ...formData, condition: e.target.value as Condition })}
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-xs text-[#18181B] bg-white focus:outline-none focus:border-[#D99000]"
              >
                <option value="NEW">New (Seal Packed)</option>
                <option value="LIKE_NEW">Like New</option>
                <option value="GOOD">Good Condition</option>
                <option value="FAIR">Fair / Used</option>
                <option value="POOR">Poor / Salvage</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block font-semibold text-[#18181B]">Detailed Description *</label>
            <textarea
              required
              rows={4}
              placeholder="Describe the condition, usage history, defects, included accessories..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-3 border border-[#E5E7EB] rounded-lg text-xs text-[#18181B] focus:outline-none focus:border-[#D99000]"
            />
          </div>
        </div>

        {/* Section 2: Images */}
        <div className="space-y-4">
          <h3 className="font-bold text-sm text-[#18181B] border-b border-[#E5E7EB] pb-1">
            2. Product Images
          </h3>

          <div className="space-y-2">
            <div className="relative border border-dashed border-[#E5E7EB] rounded-lg p-4 text-center hover:bg-gray-50 transition-colors">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Upload className="w-5 h-5 text-[#6B7280] mx-auto mb-1" />
              <span className="font-semibold text-[#18181B]">Upload Photos</span>
              <span className="block text-[11px] text-[#6B7280]">PNG, JPG up to 5MB (Max 5 photos)</span>
            </div>

            {/* Presets fallback */}
            <div className="space-y-1">
              <span className="text-[11px] text-[#6B7280]">Or select a preset photo:</span>
              <div className="flex flex-wrap gap-1.5">
                {STOCK_NEPAL_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => addPresetImage(preset.url)}
                    className="px-2 py-1 bg-[#F7F7F5] border border-[#E5E7EB] rounded hover:border-[#D99000] text-[#18181B] font-medium cursor-pointer"
                  >
                    + {preset.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Images List */}
            {formData.imageUrls.length > 0 && (
              <div className="grid grid-cols-5 gap-2 pt-2">
                {formData.imageUrls.map((url, idx) => (
                  <div key={idx} className="relative aspect-square border border-[#E5E7EB] rounded overflow-hidden">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-1 right-1 p-0.5 bg-black/70 text-white rounded-full hover:bg-red-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Section 3: Pricing & Duration */}
        <div className="space-y-4">
          <h3 className="font-bold text-sm text-[#18181B] border-b border-[#E5E7EB] pb-1">
            3. Pricing & Duration (NPR)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="block font-semibold text-[#18181B]">Starting Price (Rs) *</label>
              <input
                type="number"
                required
                min="10"
                placeholder="e.g. 1000"
                value={formData.startingPrice}
                onChange={(e) => setFormData({ ...formData, startingPrice: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-xs font-bold text-[#18181B] focus:outline-none focus:border-[#D99000]"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[#18181B]">Reserve Price (Optional)</label>
              <input
                type="number"
                placeholder="e.g. 1500"
                value={formData.reservePrice}
                onChange={(e) => setFormData({ ...formData, reservePrice: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-xs font-bold text-[#18181B] focus:outline-none focus:border-[#D99000]"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[#18181B]">Buy Now Price (Optional)</label>
              <input
                type="number"
                placeholder="e.g. 3000"
                value={formData.buyNowPrice}
                onChange={(e) => setFormData({ ...formData, buyNowPrice: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-xs font-bold text-[#18181B] focus:outline-none focus:border-[#D99000]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block font-semibold text-[#18181B]">Auction Duration *</label>
            <select
              value={formData.durationDays}
              onChange={(e) => setFormData({ ...formData, durationDays: e.target.value })}
              className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-xs text-[#18181B] bg-white focus:outline-none focus:border-[#D99000]"
            >
              <option value="1">1 Day</option>
              <option value="3">3 Days</option>
              <option value="5">5 Days</option>
              <option value="7">7 Days</option>
              <option value="14">14 Days</option>
            </select>
          </div>
        </div>

        {/* Section 4: Location */}
        <div className="space-y-4">
          <h3 className="font-bold text-sm text-[#18181B] border-b border-[#E5E7EB] pb-1 flex items-center justify-between">
            <span>4. Exact Location & Physical Pickup Point</span>
            <span className="text-[10px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-200">
              Pin on Google Maps
            </span>
          </h3>

          <div className="space-y-1">
            <label className="block font-semibold text-[#18181B]">Pickup Location Name</label>
            <input
              type="text"
              value={formData.locationName}
              onChange={(e) => setFormData({ ...formData, locationName: e.target.value })}
              placeholder="e.g. Patan Durbar Square, Lalitpur, Nepal"
              className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-xs text-[#18181B] focus:outline-none focus:border-[#D99000]"
            />
          </div>

          <ItemLocationMap
            latitude={formData.latitude}
            longitude={formData.longitude}
            locationName={formData.locationName}
            readonly={false}
            onChange={(lat, lng, name) => {
              setFormData((prev) => ({
                ...prev,
                latitude: lat,
                longitude: lng,
                locationName: name,
              }));
            }}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#E5E7EB]">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="px-4 py-2 border border-[#E5E7EB] rounded-lg text-xs font-semibold text-[#18181B] hover:bg-gray-50 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>

          {allowDraft && mode === 'create' && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => buildPayloadAndSubmit(true)}
              className="px-4 py-2 border border-[#18181B] bg-white hover:bg-slate-50 text-[#18181B] font-bold text-xs rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save as Draft</span>
            </button>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2 bg-[#D99000] hover:bg-[#B87500] text-white font-bold text-xs rounded-lg transition-colors cursor-pointer shadow-2xs flex items-center gap-1.5 disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>{isSubmitting ? 'Saving...' : primaryLabel}</span>
          </button>
        </div>

      </form>
    </div>
  );
}
