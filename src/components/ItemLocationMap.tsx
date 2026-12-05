import React, { useState, useEffect, useCallback } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow, useMap } from '@vis.gl/react-google-maps';
import { MapPin, Navigation, Search, ExternalLink, Compass, AlertCircle, CheckCircle2 } from 'lucide-react';

interface ItemLocationMapProps {
  latitude?: number;
  longitude?: number;
  locationName?: string;
  readonly?: boolean;
  onChange?: (lat: number, lng: number, name: string) => void;
  listingTitle?: string;
}

// Preset landmarks in Nepal
const NEPAL_LANDMARKS = [
  { name: 'Patan Durbar Square, Lalitpur', lat: 27.6744, lng: 85.3249 },
  { name: 'Kathmandu Durbar Square / New Road', lat: 27.7033, lng: 85.3117 },
  { name: 'Thamel Tourist Hub, Kathmandu', lat: 27.7154, lng: 85.3123 },
  { name: 'Bhaktapur Durbar Square', lat: 27.6710, lng: 85.4298 },
  { name: 'Lakeside, Pokhara', lat: 28.2096, lng: 83.9856 },
  { name: 'Jhamsikhel, Lalitpur', lat: 27.6785, lng: 85.3082 },
  { name: 'Pulchowk, Lalitpur', lat: 27.6782, lng: 85.3168 },
];

function MapClickHandler({ onClick }: { onClick: (e: any) => void }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const listener = map.addListener('click', (e: any) => {
      if (e.latLng) {
        onClick({ lat: e.latLng.lat(), lng: e.latLng.lng() });
      }
    });
    return () => {
      google.maps.event.removeListener(listener);
    };
  }, [map, onClick]);
  return null;
}

export default function ItemLocationMap({
  latitude = 27.700769,
  longitude = 85.316853,
  locationName = 'Kathmandu Valley, Nepal',
  readonly = false,
  onChange,
  listingTitle = 'Auction Item Location'
}: ItemLocationMapProps) {
  const apiKey = process.env.GOOGLE_MAPS_PLATFORM_KEY || '';
  const [currentLat, setCurrentLat] = useState<number>(latitude || 27.700769);
  const [currentLng, setCurrentLng] = useState<number>(longitude || 85.316853);
  const [currentName, setCurrentName] = useState<string>(locationName || 'Kathmandu, Nepal');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [infoWindowOpen, setInfoWindowOpen] = useState<boolean>(true);

  // Keep state updated if props change
  useEffect(() => {
    if (latitude && longitude) {
      setCurrentLat(latitude);
      setCurrentLng(longitude);
    }
    if (locationName) {
      setCurrentName(locationName);
    }
  }, [latitude, longitude, locationName]);

  const handleLocationUpdate = useCallback((lat: number, lng: number, name?: string) => {
    setCurrentLat(lat);
    setCurrentLng(lng);
    const resolvedName = name || `Site (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    setCurrentName(resolvedName);
    if (onChange) {
      onChange(lat, lng, resolvedName);
    }
  }, [onChange]);

  const handleMapClick = useCallback((coords: { lat: number; lng: number }) => {
    if (readonly) return;
    // Guess landmark or generate string
    const nearest = NEPAL_LANDMARKS.find(
      (m) => Math.hypot(m.lat - coords.lat, m.lng - coords.lng) < 0.015
    );
    const name = nearest ? nearest.name : `Exact Location (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`;
    handleLocationUpdate(coords.lat, coords.lng, name);
  }, [readonly, handleLocationUpdate]);

  const handleSearchLocation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    // Use geocoding or fallback search
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery + ', Nepal')}&limit=1`);
      const data = await res.json();
      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        handleLocationUpdate(lat, lng, data[0].display_name.split(',')[0] + ', Nepal');
      } else {
        // Find match in landmarks
        const match = NEPAL_LANDMARKS.find(l => l.name.toLowerCase().includes(searchQuery.toLowerCase()));
        if (match) {
          handleLocationUpdate(match.lat, match.lng, match.name);
        }
      }
    } catch (err) {
      console.error('Search error:', err);
    }
  };

  const googleMapsDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${currentLat},${currentLng}`;

  // If no Google Maps API key is configured in process.env.GOOGLE_MAPS_PLATFORM_KEY,
  // render the elegant constitution-compliant splash setup guide + map preview fallback
  if (!apiKey) {
    return (
      <div className="space-y-4 rounded-2xl border border-amber-200/80 bg-linear-to-br from-amber-50/90 via-white to-amber-50/50 p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-amber-500/10 rounded-xl text-amber-700 shrink-0">
            <Compass className="w-5 h-5 animate-spin-slow" />
          </div>
          <div className="space-y-1 leading-snug">
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-amber-900">Google Maps Platform Key Required</h4>
              <span className="bg-amber-200/60 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded-full">Setup Guide</span>
            </div>
            <p className="text-xs text-amber-800/90 leading-relaxed font-medium">
              To display fully interactive Google Maps with exact satellite imagery and place autocomplete, configure your <code className="bg-amber-100 text-amber-900 px-1 py-0.5 rounded font-mono text-[11px]">GOOGLE_MAPS_PLATFORM_KEY</code> in platform settings.
            </p>
          </div>
        </div>

        {/* Static Map Fallback Display */}
        <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 h-56 flex flex-col justify-between p-4 text-white">
          <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px]"></div>
          
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700">
              <MapPin className="w-4 h-4 text-red-500 animate-pulse" />
              <span className="text-xs font-bold text-slate-100">{currentName}</span>
            </div>
            <span className="text-[10px] font-mono bg-red-950/80 text-red-300 px-2 py-1 rounded border border-red-800/50">
              {currentLat.toFixed(4)}°N, {currentLng.toFixed(4)}°E
            </span>
          </div>

          <div className="relative z-10 flex items-end justify-between">
            <div>
              <p className="text-[11px] text-slate-400 font-medium">Item Collection Location</p>
              <p className="text-xs font-black text-slate-200">{listingTitle}</p>
            </div>
            <a
              href={googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors shadow-md"
            >
              Open in Google Maps <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Quick Location Preset Selector in fallback mode */}
        {!readonly && (
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Select Location Landmark:</span>
            <div className="flex flex-wrap gap-1.5">
              {NEPAL_LANDMARKS.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => handleLocationUpdate(item.lat, item.lng, item.name)}
                  className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                    currentName.includes(item.name.split(',')[0])
                      ? 'bg-red-600 text-white border-red-600 font-bold shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-red-400'
                  }`}
                >
                  {item.name.split(',')[0]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Search Header for interactive seller map positioning */}
      {!readonly && (
        <div className="space-y-2">
          <form onSubmit={handleSearchLocation} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search location in Nepal (e.g. Patan Durbar Square, Lakeside Pokhara...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              Search Pin
            </button>
          </form>

          {/* Preset Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider shrink-0">Nepalese Presets:</span>
            {NEPAL_LANDMARKS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => handleLocationUpdate(p.lat, p.lng, p.name)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                  currentName.includes(p.name.split(',')[0])
                    ? 'bg-red-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200/80'
                }`}
              >
                {p.name.split(',')[0]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Interactive Google Map */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-md">
        <APIProvider apiKey={apiKey}>
          <div className="w-full h-64 md:h-72 lg:h-80">
            <Map
              defaultCenter={{ lat: currentLat, lng: currentLng }}
              center={{ lat: currentLat, lng: currentLng }}
              defaultZoom={15}
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              gestureHandling={readonly ? 'cooperative' : 'greedy'}
              className="w-full h-full"
            >
              {!readonly && <MapClickHandler onClick={handleMapClick} />}

              <AdvancedMarker
                position={{ lat: currentLat, lng: currentLng }}
                onClick={() => setInfoWindowOpen(!infoWindowOpen)}
              >
                <Pin
                  background="#dc2626"
                  borderColor="#7f1d1d"
                  glyphColor="#ffffff"
                  scale={1.2}
                />
              </AdvancedMarker>

              {infoWindowOpen && (
                <InfoWindow
                  position={{ lat: currentLat, lng: currentLng }}
                  onCloseClick={() => setInfoWindowOpen(false)}
                >
                  <div className="p-1 max-w-xs text-slate-900 leading-tight">
                    <p className="text-[10px] font-black uppercase tracking-wider text-red-600 mb-0.5">Exact Physical Pickup</p>
                    <p className="text-xs font-bold text-slate-900 mb-1">{currentName}</p>
                    <p className="text-[10px] font-mono text-slate-500 mb-2">{currentLat.toFixed(5)}° N, {currentLng.toFixed(5)}° E</p>
                    <a
                      href={googleMapsDirectionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:underline"
                    >
                      Get Directions <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </InfoWindow>
              )}
            </Map>
          </div>
        </APIProvider>

        {/* Floating Footer info bar on top of map */}
        <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-md p-2.5 rounded-xl border border-slate-200/90 shadow-lg flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 bg-red-100 text-red-600 rounded-lg shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0 leading-tight">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Verified Pickup Location</span>
              <span className="block text-xs font-extrabold text-slate-800 truncate">{currentName}</span>
            </div>
          </div>
          <a
            href={googleMapsDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-all shadow-xs"
          >
            Directions <ExternalLink className="w-3 h-3 text-red-400" />
          </a>
        </div>
      </div>

      {!readonly && (
        <p className="text-[10px] text-slate-500 font-medium flex items-center gap-1 px-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          Click anywhere on the Google Map or select a landmark above to place the precise pickup pin for winning bidders.
        </p>
      )}
    </div>
  );
}
