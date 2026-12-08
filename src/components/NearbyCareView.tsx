import { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Bookmark,
  Coffee,
  ExternalLink,
  LocateFixed,
  MapPin,
  Search,
  ShoppingBag,
  Stethoscope,
  Trash2,
  Trees,
  Video,
} from 'lucide-react';
import type { NavSection, PetProfile, PlaceCategory, SavedPlace } from '../types';

interface NearbyCareViewProps {
  pet: PetProfile;
  savedPlaces: SavedPlace[];
  onSavePlace: (place: {
    placeId: string;
    label: string;
    category: PlaceCategory;
    notes?: string;
  }) => Promise<void>;
  onDeleteSavedPlace: (id: string) => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

interface PlaceCardItem {
  id: string;
  displayName: string;
  formattedAddress: string;
  location: { lat: number; lng: number };
  rating?: number;
  userRatingCount?: number;
  businessStatus?: string;
  googleMapsURI?: string;
  isOpenNow?: boolean;
}

const DEFAULT_CENTER = { lat: 37.7749, lng: -122.4194 };

const CATEGORY_CONFIG: Array<{
  id: PlaceCategory;
  label: string;
  pinColor: string;
}> = [
  { id: 'vet', label: 'Vet Doctors', pinColor: '#2D6A4F' },
  { id: 'zone', label: 'Pet-Friendly Zones', pinColor: '#15803D' },
  { id: 'cafe', label: 'Pet-Friendly Cafes', pinColor: '#B45309' },
  { id: 'shop', label: 'Pet Shops', pinColor: '#1D4ED8' },
];

function checkAndSignalQuota(err: unknown): boolean {
  const text = err instanceof Error ? err.message : String(err);
  if (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('Quota') ||
    text.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    return true;
  }
  return false;
}

function PlaceMarker({
  place,
  color,
  isSelected,
  onSelect,
}: {
  place: PlaceCardItem;
  color: string;
  isSelected: boolean;
  onSelect: (place: PlaceCardItem, marker: google.maps.marker.AdvancedMarkerElement | null) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <AdvancedMarker
      ref={markerRef}
      position={place.location}
      title={place.displayName}
      zIndex={isSelected ? 1000 : 10}
      onClick={() => onSelect(place, marker)}
    >
      <Pin
        background={isSelected ? '#1C2420' : color}
        borderColor="#FFFFFF"
        glyphColor="#FFFFFF"
        scale={isSelected ? 1.15 : 0.95}
      />
    </AdvancedMarker>
  );
}

function NearbyExplorerInner({
  pet,
  savedPlaces,
  onSavePlace,
  onDeleteSavedPlace,
  onNavigate,
}: NearbyCareViewProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const geoLib = useMapsLibrary('geometry');
  const coreLib = useMapsLibrary('core');

  const [category, setCategory] = useState<PlaceCategory>('vet');
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [center, setCenter] = useState<{ lat: number; lng: number }>(DEFAULT_CENTER);
  const [areaQuery, setAreaQuery] = useState('');
  const [suggestions, setSuggestions] = useState<
    Array<{ label: string; prediction: google.maps.places.PlacePrediction }>
  >([]);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(
    null
  );

  const [results, setResults] = useState<PlaceCardItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const [selectedPlace, setSelectedPlace] = useState<PlaceCardItem | null>(null);
  const [selectedMarker, setSelectedMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);

  const runSearch = useCallback(
    async (
      targetCenter: { lat: number; lng: number },
      targetCat: PlaceCategory,
      onlyOpen: boolean
    ) => {
      if (!placesLib || !coreLib) return;
      setLoading(true);
      setSearchError(null);
      setSelectedPlace(null);

      try {
        let radius = 4500;
        const bounds = map?.getBounds();
        if (bounds && geoLib) {
          const diameter = geoLib.spherical.computeDistanceBetween(
            bounds.getNorthEast(),
            bounds.getSouthWest()
          );
          radius = Math.min(Math.max(diameter / 2, 1500), 50000);
        }

        const fields = [
          'id',
          'displayName',
          'location',
          'formattedAddress',
          'rating',
          'userRatingCount',
          'businessStatus',
          'googleMapsURI',
        ];

        let foundPlaces: google.maps.places.Place[] = [];

        if (targetCat === 'cafe') {
          const response = await placesLib.Place.searchByText({
            textQuery: 'dog friendly cafe',
            fields,
            locationBias: { center: targetCenter, radius },
            isOpenNow: onlyOpen ? true : undefined,
            maxResultCount: 12,
            language: 'en-US',
            region: 'us',
          });
          foundPlaces = response.places ?? [];
        } else if (targetCat === 'zone') {
          const response = await placesLib.Place.searchNearby({
            fields,
            locationRestriction: { center: targetCenter, radius },
            includedPrimaryTypes: ['dog_park', 'park'],
            maxResultCount: 12,
            rankPreference: placesLib.SearchNearbyRankPreference.POPULARITY,
            language: 'en-US',
            region: 'us',
          });
          foundPlaces = response.places ?? [];
        } else if (targetCat === 'shop') {
          const response = await placesLib.Place.searchNearby({
            fields,
            locationRestriction: { center: targetCenter, radius },
            includedPrimaryTypes: ['pet_store'],
            maxResultCount: 12,
            rankPreference: placesLib.SearchNearbyRankPreference.POPULARITY,
            language: 'en-US',
            region: 'us',
          });
          foundPlaces = response.places ?? [];
        } else {
          const response = await placesLib.Place.searchNearby({
            fields,
            locationRestriction: { center: targetCenter, radius },
            includedPrimaryTypes: ['veterinary_care'],
            maxResultCount: 12,
            rankPreference: placesLib.SearchNearbyRankPreference.POPULARITY,
            language: 'en-US',
            region: 'us',
          });
          foundPlaces = response.places ?? [];
        }

        const mapped: PlaceCardItem[] = foundPlaces
          .filter((p) => p.location)
          .map((p) => ({
            id: p.id,
            displayName: p.displayName || 'Unnamed location',
            formattedAddress: p.formattedAddress || 'Address unavailable',
            location: {
              lat: p.location!.lat(),
              lng: p.location!.lng(),
            },
            rating: p.rating ?? undefined,
            userRatingCount: p.userRatingCount ?? undefined,
            businessStatus: p.businessStatus ?? undefined,
            googleMapsURI: p.googleMapsURI ?? undefined,
          }));

        setResults(mapped);

        if (mapped.length > 0 && map) {
          const fitBounds = new coreLib.LatLngBounds();
          mapped.forEach((item) => fitBounds.extend(item.location));
          map.fitBounds(fitBounds, 64);
        }
      } catch (err) {
        checkAndSignalQuota(err);
        setSearchError(
          err instanceof Error
            ? err.message
            : 'Unable to load nearby places. Check your network or API quota.'
        );
      } finally {
        setLoading(false);
      }
    },
    [placesLib, coreLib, geoLib, map]
  );

  // Trigger initial search once map and placesLib are ready
  useEffect(() => {
    if (!placesLib || !coreLib || !map) return;
    const listener = coreLib.event.addListenerOnce(map, 'idle', () => {
      void runSearch(center, category, openNowOnly);
    });
    return () => {
      coreLib.event.removeListener(listener);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesLib, coreLib, map]);

  // Autocomplete suggestions for city/neighborhood input
  useEffect(() => {
    if (!placesLib || areaQuery.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const { suggestions: raw } =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: areaQuery.trim(),
            sessionToken: sessionTokenRef.current,
          });
        const items = raw
          .filter((s) => s.placePrediction)
          .slice(0, 5)
          .map((s) => ({
            label: s.placePrediction!.text.text,
            prediction: s.placePrediction!,
          }));
        setSuggestions(items);
      } catch (err) {
        checkAndSignalQuota(err);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [areaQuery, placesLib]);

  const handleSelectAreaSuggestion = async (item: {
    label: string;
    prediction: google.maps.places.PlacePrediction;
  }) => {
    try {
      const place = item.prediction.toPlace();
      await place.fetchFields({ fields: ['location', 'viewport'] });
      sessionTokenRef.current = null;
      setSuggestions([]);
      setAreaQuery(item.label);

      if (place.location) {
        const nextCenter = {
          lat: place.location.lat(),
          lng: place.location.lng(),
        };
        setCenter(nextCenter);
        map?.panTo(nextCenter);
        if (place.viewport) {
          map?.fitBounds(place.viewport);
        }
        await runSearch(nextCenter, category, openNowOnly);
      }
    } catch (err) {
      checkAndSignalQuota(err);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setSearchError('Geolocation is not supported in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCenter = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setCenter(nextCenter);
        map?.panTo(nextCenter);
        map?.setZoom(14);
        setLocating(false);
        void runSearch(nextCenter, category, openNowOnly);
      },
      () => {
        setLocating(false);
        setSearchError(
          'Location permission was declined. Enter a neighborhood or city above instead.'
        );
      }
    );
  };

  const activeCategoryMeta =
    CATEGORY_CONFIG.find((c) => c.id === category) ?? CATEGORY_CONFIG[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C2420]">
            Nearby Care & Pet-Friendly Zones
          </h1>
          <p className="text-sm text-[#5C6660] mt-1">
            Locate nearby veterinary clinics, dog-friendly cafes, parks, and pet supply stores for {pet.name}, or request online vet consulting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locating}
            className="px-3.5 py-2.5 rounded-xl border border-[#E4E6E0] bg-white hover:bg-[#F1F2EE] text-xs font-medium text-[#1C2420] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LocateFixed className="w-4 h-4 text-[#2D6A4F]" />
            <span>{locating ? 'Locating...' : 'Use My Location'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('copilot')}
            className="px-4 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Video className="w-4 h-4" />
            <span>Online Vet Consulting</span>
          </button>
        </div>
      </div>

      {/* Category Switcher + Area Autocomplete Bar */}
      <div className="bg-white border border-[#E4E6E0] rounded-2xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F1F2EE] rounded-xl">
            {CATEGORY_CONFIG.map((cat) => {
              const Icon =
                cat.id === 'vet'
                  ? Stethoscope
                  : cat.id === 'zone'
                  ? Trees
                  : cat.id === 'cafe'
                  ? Coffee
                  : ShoppingBag;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    void runSearch(center, cat.id, openNowOnly);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#1C2420] shadow-xs'
                      : 'text-[#5C6660] hover:text-[#1C2420]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {category === 'cafe' && (
              <label className="flex items-center gap-2 text-xs font-medium text-[#5C6660] cursor-pointer">
                <input
                  type="checkbox"
                  checked={openNowOnly}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setOpenNowOnly(next);
                    void runSearch(center, category, next);
                  }}
                  className="accent-[#2D6A4F]"
                />
                <span>Open now</span>
              </label>
            )}

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#78827C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={areaQuery}
                onChange={(e) => setAreaQuery(e.target.value)}
                placeholder="Search city or neighborhood..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E4E6E0] bg-[#F8F8F6] text-xs text-[#1C2420] focus:bg-white focus:outline-none focus:border-[#2D6A4F]"
              />
              {suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#E4E6E0] rounded-xl shadow-lg z-30 divide-y divide-[#E4E6E0]">
                  {suggestions.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void handleSelectAreaSuggestion(item)}
                      className="w-full text-left px-3 py-2.5 text-xs text-[#1C2420] hover:bg-[#F8F8F6] cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const c = map?.getCenter();
                const searchCenter = c ? { lat: c.lat(), lng: c.lng() } : center;
                setCenter(searchCenter);
                void runSearch(searchCenter, category, openNowOnly);
              }}
              className="px-3.5 py-2 rounded-xl border border-[#E4E6E0] hover:bg-[#F1F2EE] text-xs font-medium text-[#1C2420] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search This Area
            </button>
          </div>
        </div>
      </div>

      {searchError && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-xl px-4 py-3 text-xs">
          {searchError}
        </div>
      )}

      {/* Map + Results Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Map */}
        <div className="lg:col-span-7 w-full h-[520px] rounded-2xl overflow-hidden border border-[#E4E6E0] bg-[#F1F2EE]">
          <GoogleMap
            defaultCenter={DEFAULT_CENTER}
            defaultZoom={13}
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            gestureHandling="greedy"
            disableDefaultUI={false}
            style={{ width: '100%', height: '100%' }}
            onClick={() => setSelectedPlace(null)}
          >
            {results.map((place) => (
              <PlaceMarker
                key={place.id}
                place={place}
                color={activeCategoryMeta.pinColor}
                isSelected={selectedPlace?.id === place.id}
                onSelect={(p, marker) => {
                  setSelectedPlace(p);
                  setSelectedMarker(marker);
                }}
              />
            ))}

            {selectedPlace && selectedMarker && (
              <InfoWindow
                anchor={selectedMarker}
                onCloseClick={() => setSelectedPlace(null)}
              >
                <div className="p-1 max-w-[240px] space-y-1.5">
                  <p className="font-semibold text-sm text-[#1C2420]">
                    {selectedPlace.displayName}
                  </p>
                  <p className="text-xs text-[#5C6660]">
                    {selectedPlace.formattedAddress}
                  </p>
                  {selectedPlace.rating !== undefined && (
                    <p className="text-xs font-mono text-[#2D6A4F]">
                      Rating: {selectedPlace.rating.toFixed(1)} (
                      {selectedPlace.userRatingCount ?? 0} reviews)
                    </p>
                  )}
                  {selectedPlace.googleMapsURI && (
                    <a
                      href={selectedPlace.googleMapsURI}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#2D6A4F] underline"
                    >
                      <span>Open in Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </div>

        {/* Results & Saved Care Team Places */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-[#E4E6E0] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E6E0] flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#1C2420]">
                {activeCategoryMeta.label} Nearby
              </h2>
              <span className="text-xs text-[#5C6660] font-mono tabular-nums">
                {loading ? 'Searching...' : `${results.length} found`}
              </span>
            </div>

            <div className="divide-y divide-[#E4E6E0] max-h-[380px] overflow-y-auto">
              {loading ? (
                <div className="p-6 text-sm text-[#5C6660]">
                  Searching nearby {activeCategoryMeta.label.toLowerCase()}...
                </div>
              ) : results.length === 0 ? (
                <div className="p-6 text-sm text-[#5C6660]">
                  No places found in this view. Try zooming out or searching another neighborhood.
                </div>
              ) : (
                results.map((place) => {
                  const isSaved = savedPlaces.some((s) => s.placeId === place.id);
                  const isActive = selectedPlace?.id === place.id;
                  return (
                    <div
                      key={place.id}
                      className={`p-4 space-y-2 transition-colors ${
                        isActive ? 'bg-[#EAF2EE]/60' : 'hover:bg-[#F8F8F6]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPlace(place);
                            map?.panTo(place.location);
                            map?.setZoom(15);
                          }}
                          className="text-left min-w-0 cursor-pointer"
                        >
                          <p className="text-sm font-semibold text-[#1C2420]">
                            {place.displayName}
                          </p>
                          <p className="text-xs text-[#5C6660] mt-0.5">
                            {place.formattedAddress}
                          </p>
                        </button>
                        {place.rating !== undefined && (
                          <span className="text-xs font-mono tabular-nums text-[#2D6A4F] font-medium shrink-0">
                            {place.rating.toFixed(1)} ★
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {place.googleMapsURI && (
                          <a
                            href={place.googleMapsURI}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium text-[#2D6A4F] hover:underline flex items-center gap-1"
                          >
                            <span>Directions & Hours</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={isSaved}
                          onClick={() =>
                            void onSavePlace({
                              placeId: place.id,
                              label: place.displayName,
                              category,
                            })
                          }
                          className="text-xs font-medium text-[#1C2420] hover:text-[#2D6A4F] flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                        >
                          <Bookmark className="w-3 h-3" />
                          <span>{isSaved ? 'Saved to Care Team' : 'Save Place'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Saved Care Bookmarks */}
          <section className="bg-white border border-[#E4E6E0] rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 border-b border-[#E4E6E0] pb-3">
              <MapPin className="w-4 h-4 text-[#2D6A4F]" />
              <h3 className="font-display text-base font-semibold text-[#1C2420]">
                Saved Care Team Places
              </h3>
            </div>
            {savedPlaces.length === 0 ? (
              <p className="text-xs text-[#5C6660]">
                Bookmark preferred clinics, parks, pet-friendly cafes, or supply shops from the list above.
              </p>
            ) : (
              <ul className="divide-y divide-[#E4E6E0]">
                {savedPlaces.map((sp) => (
                  <li
                    key={sp.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#1C2420]">{sp.label}</p>
                      <p className="text-xs text-[#5C6660] capitalize">
                        {sp.category} · Saved {sp.addedAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteSavedPlace(sp.id)}
                      aria-label={`Remove ${sp.label}`}
                      className="p-1.5 text-[#78827C] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export function NearbyCareView(props: NearbyCareViewProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (!apiKey) {
    return (
      <div className="bg-white border border-[#E4E6E0] rounded-2xl p-8 space-y-3 max-w-2xl">
        <h2 className="font-display text-xl font-semibold text-[#1C2420]">
          Google Maps API key unavailable
        </h2>
        <p className="text-sm text-[#5C6660]">
          Configure <code className="font-mono text-xs">VITE_GOOGLE_MAPS_API_KEY</code> in your environment secrets to search nearby vet clinics, pet-friendly cafes, zones, and pet shops.
        </p>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={['places', 'marker', 'geometry', 'core']}
      language="en"
      region="US"
    >
      <NearbyExplorerInner {...props} />
    </APIProvider>
  );
}
