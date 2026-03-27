import { useState, useEffect, useRef } from 'react'
import type { OnboardingState } from '../types'
import { importFromAirbnb } from '@/api/properties'
import { realAuthService } from '@/api/auth'

interface HospitableProperty {
  id: string
  name: string
  address: string
  bedrooms: number
  bathrooms: number
  maxGuests: number
  photoUrl?: string
  amenities?: string[]
}


interface AddPropertyStepProps {
  state: OnboardingState
  onChange: (updates: Partial<OnboardingState['property']>) => void
}

export function AddPropertyStep({ state, onChange }: AddPropertyStepProps) {
  const [showManualForm, setShowManualForm] = useState(state.property.source === 'manual')
  const [isImporting, setIsImporting] = useState(false)
  const [airbnbUrl, setAirbnbUrl] = useState(state.property.airbnbListingUrl || '')
  const [importError, setImportError] = useState('')
  const [importedPhotos, setImportedPhotos] = useState<string[]>([])

  // Hospitable integration
  const [isConnectingHospitable, setIsConnectingHospitable] = useState(false)
  const [hospitableError, setHospitableError] = useState('')
  const [hospitableProperties, setHospitableProperties] = useState<HospitableProperty[]>([])
  const [selectedHospitablePropertyId, setSelectedHospitablePropertyId] = useState<string>('')

  const property = state.property
  const [newPhotoUrl, setNewPhotoUrl] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Pick up Hospitable properties from sessionStorage after OAuth redirect
  useEffect(() => {
    const stored = sessionStorage.getItem('hospitable_properties')
    if (stored) {
      sessionStorage.removeItem('hospitable_properties')
      try {
        const properties = JSON.parse(stored)
        if (Array.isArray(properties) && properties.length > 0) {
          setHospitableProperties(properties.map((p: Record<string, unknown>) => ({
            id: String(p.id || p.hospitable_property_id || ''),
            name: String(p.name || ''),
            address: [p.address_city, p.address_country].filter(Boolean).join(', ') || String(p.address_street || ''),
            bedrooms: Number(p.bedrooms) || 0,
            bathrooms: Number(p.bathrooms) || 0,
            maxGuests: Number(p.max_guests) || 2,
            photoUrl: String(p.photo_url || ''),
            amenities: Array.isArray(p.amenities) ? p.amenities as string[] : [],
          })))
        }
      } catch {
        // Ignore parse errors
      }
    }
  }, [])




  const handleHospitableConnect = async () => {
    setHospitableError('')
    setIsConnectingHospitable(true)

    try {
      // Get the Hospitable Connect OAuth URL from backend
      const url = await realAuthService.getOAuthUrl()

      // Mark this as a property import flow so OAuthCallbackPage knows
      // to call /v1/properties/connect-hospitable instead of /v1/auth/callback
      sessionStorage.setItem('hospitable_flow', 'property-import')

      // Redirect to Hospitable Connect flow
      window.location.href = url
    } catch (err) {
      setHospitableError(
        err instanceof Error
          ? `Connection failed: ${err.message}`
          : 'Could not connect to Airbnb. Make sure the API server is running.'
      )
      setIsConnectingHospitable(false)
    }
  }

  const handleSelectHospitableProperty = (propertyId: string) => {
    setSelectedHospitablePropertyId(propertyId)
    const selected = hospitableProperties.find((p) => p.id === propertyId)
    if (!selected) return

    // Populate form with selected property
    onChange({
      name: selected.name,
      displayName: '',
      propertyType: 'apartment', // Could be inferred from property details
      addressCity: selected.address.split(',')[0]?.trim() || '',
      addressCountry: selected.address.split(',')[1]?.trim() || '',
      bedrooms: selected.bedrooms,
      bathrooms: selected.bathrooms,
      maxGuests: selected.maxGuests,
      photoUrl: selected.photoUrl || '',
      amenities: selected.amenities || [],
      source: 'hospitable',
    })

    setShowManualForm(false)
  }

  const handleAirbnbImport = async () => {
    if (!airbnbUrl.trim()) {
      setImportError('Please paste your Airbnb listing URL')
      return
    }

    const match = airbnbUrl.match(/(?:airbnb\.[a-z.]+\/rooms\/|\/rooms\/)(\d+)/)
    if (!match) {
      setImportError('Invalid URL. Please paste a link like airbnb.com/rooms/12345')
      return
    }

    setImportError('')
    setIsImporting(true)

    try {
      const data = await importFromAirbnb(airbnbUrl)

      if (!data.success) {
        setImportError('Failed to import listing. Please try again.')
        setIsImporting(false)
        return
      }

      const p = data.property

      // Store photos locally for the gallery
      const photos: string[] = p.photos || []
      if (photos.length === 0 && p.photoUrl) {
        photos.push(p.photoUrl)
      }
      setImportedPhotos(photos)

      onChange({
        name: p.name || '',
        displayName: '',
        propertyType: mapPropertyType(p.propertyType),
        addressStreet: p.addressStreet || '',
        addressCity: p.addressCity || '',
        addressPostalCode: p.addressPostalCode || '',
        addressCountry: p.addressCountry || '',
        bedrooms: p.bedrooms || 1,
        bathrooms: p.bathrooms || 1,
        maxGuests: p.maxGuests || 2,
        photoUrl: p.photoUrl || '',
        photos,
        airbnbListingUrl: airbnbUrl,
        source: 'airbnb',
        latitude: p.latitude || undefined,
        longitude: p.longitude || undefined,
        amenities: p.amenities || undefined,
        description: p.description || undefined,
      })

      setShowManualForm(false)
    } catch (err) {
      console.error('Airbnb import failed:', err)
      setImportError('Network error. Make sure the API server is running on localhost:8000.')
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="space-y-6">
        {/* Airbnb import confirmation */}
        {property.source === 'airbnb' && !showManualForm && property.name && (
          <div className="p-4 rounded-2xl bg-[#f8f9fb] border border-[#e5e7eb] animate-in">
            <div className="flex items-center gap-3">
              {(importedPhotos.length > 0 || property.photoUrl) ? (
                <div className="h-11 w-11 rounded-xl overflow-hidden shrink-0">
                  <img
                    src={importedPhotos[0] || property.photoUrl}
                    alt={property.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-11 w-11 rounded-xl bg-success/10 flex items-center justify-center shrink-0">
                  <svg className="h-5 w-5 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#1a1a2e] truncate">{property.displayName || property.name}</p>
                <p className="text-sm text-[#667085]">
                  Imported from Airbnb &middot; {property.propertyType} in {property.addressCity}, {property.addressCountry} &middot; {property.bedrooms}bd / {property.bathrooms}ba / {property.maxGuests} guests
                </p>
              </div>
              <button
                onClick={() => {
                  onChange({ name: '', source: undefined, airbnbListingUrl: '' })
                  setAirbnbUrl('')
                  setImportedPhotos([])
                }}
                className="text-[13px] text-[#667085] hover:text-[#1a1a2e] transition-colors shrink-0"
              >
                Change
              </button>
            </div>
          </div>
        )}

        {/* Hospitable connect confirmation */}
        {property.source === 'hospitable' && !showManualForm && property.name && (
          <div className="p-4 rounded-2xl bg-[#f8f9fb] border border-[#e5e7eb] animate-in">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-success/10 flex items-center justify-center shrink-0">
                <svg className="h-5 w-5 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#1a1a2e] truncate">{property.displayName || property.name}</p>
                <p className="text-sm text-[#667085]">
                  Imported from Airbnb &middot; {property.propertyType} in {property.addressCity}, {property.addressCountry} &middot; {property.bedrooms}bd / {property.bathrooms}ba / {property.maxGuests} guests
                </p>
              </div>
              <button
                onClick={() => {
                  onChange({ name: '', source: undefined })
                  setHospitableProperties([])
                  setSelectedHospitablePropertyId('')
                }}
                className="text-[13px] text-[#667085] hover:text-[#1a1a2e] transition-colors shrink-0"
              >
                Change
              </button>
            </div>
          </div>
        )}

        {/* Property photos — visible when property is imported */}
        {property.name && (property.source === 'airbnb' || property.source === 'hospitable') && !showManualForm && (
          <div className="space-y-3 animate-in">
            <p className="text-[14px] font-semibold text-[#1a1a2e]">Property photos</p>
            <div className="relative group/scroll">
              <div className="flex gap-3 overflow-x-auto pb-2">
                {/* Imported / added photos */}
                {(importedPhotos.length > 0 ? importedPhotos : property.photos?.length ? property.photos : property.photoUrl ? [property.photoUrl] : []).map((url, i) => (
                  <div key={i} className="relative group/photo h-32 w-32 shrink-0 rounded-xl overflow-hidden border border-[#e5e7eb]">
                    <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                    <button
                      onClick={() => {
                        const currentPhotos = importedPhotos.length > 0 ? importedPhotos : property.photos || []
                        const updated = currentPhotos.filter((_, idx) => idx !== i)
                        setImportedPhotos(updated)
                        onChange({ photos: updated, photoUrl: updated[0] || '' })
                      }}
                      className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover/photo:opacity-100 transition-opacity"
                    >
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                    {i === 0 && (
                      <span className="absolute bottom-1.5 left-1.5 text-[10px] font-medium bg-black/50 text-white px-1.5 py-0.5 rounded">Cover</span>
                    )}
                  </div>
                ))}

                {/* Add photo via URL */}
                {newPhotoUrl !== null && (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="h-32 w-32 shrink-0 rounded-xl border-2 border-dashed border-[#d0d5dd] hover:border-[#455CFF] hover:bg-[#f8f9ff] flex flex-col items-center justify-center gap-1.5 transition-colors"
                  >
                    <svg className="h-6 w-6 text-[#98a2b3]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    <span className="text-[11px] text-[#98a2b3] font-medium">Add photo</span>
                  </button>
                )}
              </div>
              {/* Right scroll hint */}
              <div className="pointer-events-none absolute right-0 top-0 bottom-2 w-16 bg-gradient-to-l from-white to-transparent flex items-center justify-end pr-1">
                <svg className="h-5 w-5 text-[#98a2b3] animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = e.target.files
                if (!files) return
                Array.from(files).forEach((file) => {
                  const reader = new FileReader()
                  reader.onload = () => {
                    const dataUrl = reader.result as string
                    setImportedPhotos((prev) => {
                      const updated = [...prev, dataUrl]
                      onChange({ photos: updated, photoUrl: updated[0] })
                      return updated
                    })
                  }
                  reader.readAsDataURL(file)
                })
                e.target.value = ''
              }}
            />

            {/* Add via URL */}
            <div className="flex gap-2">
              <input
                type="url"
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                placeholder="Or paste a photo URL..."
                className="flex-1 px-3 py-2 rounded-xl border border-[#e5e7eb] bg-[#f9fafb] text-sm focus:outline-none focus:ring-2 focus:ring-[#455CFF]/30 focus:border-[#455CFF] transition placeholder:text-[#98a2b3]"
              />
              <button
                onClick={() => {
                  if (!newPhotoUrl.trim()) return
                  const updated = [...importedPhotos, newPhotoUrl.trim()]
                  setImportedPhotos(updated)
                  onChange({ photos: updated, photoUrl: updated[0] })
                  setNewPhotoUrl('')
                }}
                disabled={!newPhotoUrl.trim()}
                className="px-4 py-2 rounded-xl bg-[#455CFF] hover:bg-[#3A4FE0] text-white text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
              >
                Add
              </button>
            </div>
          </div>
        )}

        {/* Go back button — visible when property is imported */}
        {property.name && (property.source === 'airbnb' || property.source === 'hospitable') && !showManualForm && (
          <button
            onClick={() => {
              onChange({ name: '', source: undefined, airbnbListingUrl: '' })
              setAirbnbUrl('')
              setImportedPhotos([])
              setHospitableProperties([])
              setSelectedHospitablePropertyId('')
            }}
            className="flex items-center gap-2 text-[14px] text-[#667085] hover:text-[#1a1a2e] transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
            Go back
          </button>
        )}

        {/* Import options — hidden when property is already imported */}
        {!(property.name && (property.source === 'airbnb' || property.source === 'hospitable') && !showManualForm) && (<>
        {/* Import from Airbnb — white card with shadow */}
        <div className="p-6 rounded-2xl bg-white shadow-[0_2px_16px_rgba(0,0,0,0.08)] space-y-4">
          <div className="flex items-center gap-3">
            <svg className="h-8 w-8 shrink-0" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
              <path fillRule="evenodd" clipRule="evenodd" d="M16 1c2.008 0 3.463.963 4.751 3.269l.533 1.025c1.954 3.83 6.114 12.54 7.1 14.836l.145.353c.667 1.591.91 2.472.96 3.396l.01.415c0 2.971-2.37 5.37-5.293 5.37-1.868 0-3.578-.956-4.996-2.748l-.38-.49-.233-.316a15.31 15.31 0 01-.597-.926 15.31 15.31 0 01-.597.926l-.233.316-.38.49c-1.418 1.792-3.128 2.748-4.996 2.748-2.923 0-5.294-2.399-5.294-5.37 0-.924.243-1.805.91-3.396l.145-.353c.987-2.296 5.146-11.005 7.1-14.836l.534-1.025C12.537 1.963 13.992 1 16 1zm0 2.634c-1.104 0-2.132.702-3.266 2.906l-.534 1.028c-1.873 3.675-5.85 11.97-6.812 14.21l-.143.34c-.529 1.263-.724 1.961-.724 2.588 0 1.858 1.496 3.37 3.294 3.37 1.262 0 2.498-.663 3.686-2.163l.37-.48.223-.303c.233-.324.46-.664.688-1.034l.602-1.015.588 1.015c.228.37.455.71.689 1.034l.222.303.37.48c1.189 1.5 2.425 2.163 3.687 2.163 1.798 0 3.294-1.512 3.294-3.37 0-.627-.195-1.325-.724-2.588l-.143-.34c-.963-2.24-4.94-10.535-6.812-14.21l-.535-1.028C18.132 4.336 17.104 3.634 16 3.634z" fill="#FF385C"/>
            </svg>
            <div>
              <p className="font-semibold text-[#1a1a2e] text-[15px]">Import from Airbnb</p>
              <p className="text-[13px] text-[#667085]">We'll auto-extract your property name, photos, amenities, and more</p>
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="url"
              value={airbnbUrl}
              onChange={(e) => {
                setAirbnbUrl(e.target.value)
                setImportError('')
              }}
              placeholder="https://www.airbnb.com/rooms/12345678"
              className="flex-1 px-4 py-3 rounded-xl border border-[#e5e7eb] bg-[#f9fafb] text-sm focus:outline-none focus:ring-2 focus:ring-[#455CFF]/30 focus:border-[#455CFF] transition placeholder:text-[#98a2b3]"
              disabled={isImporting}
            />
            <button
              onClick={handleAirbnbImport}
              disabled={isImporting || !airbnbUrl.trim()}
              className="px-6 py-3 rounded-xl bg-[#455CFF] hover:bg-[#3A4FE0] text-white font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0 flex items-center gap-2"
            >
              {isImporting ? (
                <>
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Importing...
                </>
              ) : (
                'Import'
              )}
            </button>
          </div>

          {importError && (
            <p className="text-xs text-destructive">{importError}</p>
          )}

        </div>

        {/* OR divider */}
        <div className="flex items-center gap-4">
          <div className="flex-1 h-px bg-[#e5e7eb]" />
          <span className="text-[13px] text-[#98a2b3]">or</span>
          <div className="flex-1 h-px bg-[#e5e7eb]" />
        </div>

        {/* Connect your Airbnb — white card with grey border */}
        <div className="p-6 rounded-2xl border border-[#e5e7eb] bg-white space-y-4">
          <div className="flex items-center gap-3">
            <svg className="h-8 w-8 shrink-0" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
              <path fillRule="evenodd" clipRule="evenodd" d="M16 1c2.008 0 3.463.963 4.751 3.269l.533 1.025c1.954 3.83 6.114 12.54 7.1 14.836l.145.353c.667 1.591.91 2.472.96 3.396l.01.415c0 2.971-2.37 5.37-5.293 5.37-1.868 0-3.578-.956-4.996-2.748l-.38-.49-.233-.316a15.31 15.31 0 01-.597-.926 15.31 15.31 0 01-.597.926l-.233.316-.38.49c-1.418 1.792-3.128 2.748-4.996 2.748-2.923 0-5.294-2.399-5.294-5.37 0-.924.243-1.805.91-3.396l.145-.353c.987-2.296 5.146-11.005 7.1-14.836l.534-1.025C12.537 1.963 13.992 1 16 1zm0 2.634c-1.104 0-2.132.702-3.266 2.906l-.534 1.028c-1.873 3.675-5.85 11.97-6.812 14.21l-.143.34c-.529 1.263-.724 1.961-.724 2.588 0 1.858 1.496 3.37 3.294 3.37 1.262 0 2.498-.663 3.686-2.163l.37-.48.223-.303c.233-.324.46-.664.688-1.034l.602-1.015.588 1.015c.228.37.455.71.689 1.034l.222.303.37.48c1.189 1.5 2.425 2.163 3.687 2.163 1.798 0 3.294-1.512 3.294-3.37 0-.627-.195-1.325-.724-2.588l-.143-.34c-.963-2.24-4.94-10.535-6.812-14.21l-.535-1.028C18.132 4.336 17.104 3.634 16 3.634z" fill="#FF385C"/>
            </svg>
            <div>
              <p className="font-semibold text-[#1a1a2e] text-[15px]">Connect your Airbnb</p>
              <p className="text-[13px] text-[#667085]">Link your Airbnb account for automatic property sync, reservations &amp; guest data</p>
            </div>
          </div>

          {hospitableProperties.length === 0 ? (
            <button
              onClick={handleHospitableConnect}
              disabled={isConnectingHospitable}
              className="w-full px-5 py-2.5 rounded-xl bg-[#455CFF] hover:bg-[#3A4FE0] text-white font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isConnectingHospitable ? (
                <>
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Connecting...
                </>
              ) : (
                'Connect with Airbnb'
              )}
            </button>
          ) : (
            <div className="space-y-3">
              <label className="text-sm font-medium text-[#1a1a2e] block">
                Select a property ({hospitableProperties.length} found)
              </label>
              <select
                value={selectedHospitablePropertyId}
                onChange={(e) => handleSelectHospitableProperty(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[#e5e7eb] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]/30 focus:border-[#FF5A5F] transition"
              >
                <option value="">Choose a property...</option>
                {hospitableProperties.map((prop) => (
                  <option key={prop.id} value={prop.id}>
                    {prop.name} — {prop.address}
                  </option>
                ))}
              </select>
            </div>
          )}

          {hospitableError && (
            <p className="text-xs text-destructive">{hospitableError}</p>
          )}

          <p className="text-[11px] text-[#98a2b3]">
            Powered by Hospitable Connect. No Hospitable account needed.
          </p>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-4">
          <div className="flex-1 h-px bg-border" />
          <span className="text-sm text-muted-foreground">or enter manually</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        {/* Manual Form Toggle */}
        <div className="p-6 rounded-2xl border border-[#e5e7eb] bg-white space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-xl flex items-center justify-center shrink-0">
              <svg className="h-6 w-6 text-[#667085]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
              </svg>
            </div>
            <div>
              <p className="font-semibold text-[#1a1a2e] text-[15px]">Add manually</p>
              <p className="text-[13px] text-[#667085]">Enter your property details by hand</p>
            </div>
          </div>

          <button
            onClick={() => {
              setShowManualForm(!showManualForm)
              if (!showManualForm) onChange({ source: 'manual' })
            }}
            className="w-full px-5 py-2.5 rounded-xl bg-[#455CFF] hover:bg-[#3A4FE0] text-white font-medium text-sm transition-all flex items-center justify-center gap-2"
          >
            Add manually
          </button>
        </div>
        </>)}

        {/* Manual Form */}
        {showManualForm && (
          <div className="space-y-4 animate-in">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Property Name *</label>
                <input
                  type="text"
                  value={property.name}
                  onChange={(e) => onChange({ name: e.target.value })}
                  placeholder="e.g. Cozy Parisian Studio"
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                />
              </div>
              <div className="col-span-2">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Display Name</label>
                <input
                  type="text"
                  value={property.displayName}
                  onChange={(e) => onChange({ displayName: e.target.value })}
                  placeholder="e.g. Le Petit Nid"
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Type</label>
                <select
                  value={property.propertyType}
                  onChange={(e) => onChange({ propertyType: e.target.value as 'apartment' | 'house' | 'villa' })}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                >
                  <option value="apartment">Apartment</option>
                  <option value="house">House</option>
                  <option value="villa">Villa</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Street Address *</label>
                <input
                  type="text"
                  value={property.addressStreet}
                  onChange={(e) => onChange({ addressStreet: e.target.value })}
                  placeholder="e.g. 42 Rue des Francs-Bourgeois"
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">City *</label>
                <input
                  type="text"
                  value={property.addressCity}
                  onChange={(e) => onChange({ addressCity: e.target.value })}
                  placeholder="e.g. Paris"
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Postal Code</label>
                <input
                  type="text"
                  value={property.addressPostalCode}
                  onChange={(e) => onChange({ addressPostalCode: e.target.value })}
                  placeholder="e.g. 75004"
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Country</label>
                <input
                  type="text"
                  value={property.addressCountry}
                  onChange={(e) => onChange({ addressCountry: e.target.value })}
                  placeholder="e.g. France"
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Max Guests</label>
                <input
                  type="number"
                  min={1}
                  value={property.maxGuests}
                  onChange={(e) => onChange({ maxGuests: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Bedrooms</label>
                <input
                  type="number"
                  min={0}
                  value={property.bedrooms}
                  onChange={(e) => onChange({ bedrooms: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Bathrooms</label>
                <input
                  type="number"
                  min={0}
                  value={property.bathrooms}
                  onChange={(e) => onChange({ bathrooms: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                />
              </div>
              <div className="col-span-2">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Photo URL</label>
                <input
                  type="text"
                  value={property.photoUrl}
                  onChange={(e) => onChange({ photoUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function mapPropertyType(type: string | undefined): 'apartment' | 'house' | 'villa' {
  if (!type) return 'apartment'
  const t = type.toLowerCase()
  if (t === 'house' || t === 'villa') return t as 'house' | 'villa'
  return 'apartment'
}
