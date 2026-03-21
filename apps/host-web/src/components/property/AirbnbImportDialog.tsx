import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useCreateProperty } from '@/hooks/useProperties'
import { importFromAirbnb } from '@/api/properties'
import type { Property } from '@/types'

interface AirbnbImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface ScrapedProperty {
  name: string
  propertyType?: string
  addressCity?: string
  addressCountry?: string
  bedrooms?: number
  bathrooms?: number
  maxGuests?: number
  photoUrl?: string
  photos?: string[]
  amenities?: string[]
  description?: string
  houseRules?: string
  checkInTime?: string
  checkOutTime?: string
}

export function AirbnbImportDialog({ open, onOpenChange }: AirbnbImportDialogProps) {
  const [airbnbUrl, setAirbnbUrl] = useState('')
  const [isImporting, setIsImporting] = useState(false)
  const [importError, setImportError] = useState('')
  const [scraped, setScraped] = useState<ScrapedProperty | null>(null)

  const createProperty = useCreateProperty()

  const reset = () => {
    setAirbnbUrl('')
    setIsImporting(false)
    setImportError('')
    setScraped(null)
  }

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) reset()
    onOpenChange(nextOpen)
  }

  const handleImport = async () => {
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

      setScraped(data.property)
    } catch (err) {
      console.error('Airbnb import failed:', err)
      setImportError('Network error. Make sure the API server is running on localhost:8000.')
    } finally {
      setIsImporting(false)
    }
  }

  const handleAddProperty = () => {
    if (!scraped) return

    const propertyData: Partial<Property> = {
      name: scraped.name || 'Imported Property',
      propertyType: mapPropertyType(scraped.propertyType),
      addressCity: scraped.addressCity,
      addressCountry: scraped.addressCountry || 'Unknown',
      bedrooms: scraped.bedrooms,
      bathrooms: scraped.bathrooms,
      maxGuests: scraped.maxGuests,
      photoUrl: scraped.photoUrl,
      photos: scraped.photos || [],
      amenities: scraped.amenities || [],
      description: scraped.description,
      houseRules: scraped.houseRules,
      checkInTime: scraped.checkInTime,
      checkOutTime: scraped.checkOutTime,
      airbnbListingId: airbnbUrl,
    }

    createProperty.mutate(propertyData, {
      onSuccess: () => {
        handleClose(false)
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[520px]">
        {!scraped ? (
          <>
            <DialogHeader>
              <DialogTitle>Import from Airbnb</DialogTitle>
            </DialogHeader>

            <div className="py-4 space-y-4">
              <div className="w-full p-4 rounded-2xl border-2 border-dashed border-[#455CFF]/30 bg-[#455CFF]/5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-[#455CFF]/10 flex items-center justify-center shrink-0">
                    <svg className="h-5 w-5 text-[#455CFF]" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.6 0 12 0zm5.7 17.3c-.6 1.2-1.9 2-3.2 2-.8 0-1.5-.2-2.2-.7-.8-.5-1.5-1.3-2.3-2.5-.8 1-1.5 1.7-2.2 2.1-.5.3-1.1.5-1.8.5-1 0-1.9-.5-2.5-1.4-.5-.8-.7-1.7-.7-2.8 0-1.5.5-3.1 1.5-4.8 1.1-1.9 2.5-3.4 4-4.3.3-.2.7-.3 1-.3.4 0 .7.1 1 .4.2.2.4.5.4.9 0 .3-.1.6-.2.9l-2 4.3c-.3.7-.5 1.3-.5 1.8 0 .4.1.7.3.9.2.2.4.3.7.3.5 0 1-.3 1.6-1 .6-.7 1.1-1.5 1.5-2.5.4-1 .6-1.9.6-2.6 0-.7-.2-1.2-.5-1.6-.4-.4-.9-.6-1.7-.6-1.2 0-2.4.5-3.5 1.4-1.1 1-1.9 2.2-2.4 3.7-.5 1.3-.7 2.5-.7 3.6 0 1 .2 1.8.7 2.3.4.5 1 .8 1.7.8.6 0 1.2-.2 1.8-.6.6-.4 1.3-1.2 2.2-2.4l.3.2c-1 1.5-1.8 2.5-2.6 3.1z"/>
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">Paste your Airbnb listing URL</p>
                    <p className="text-xs text-muted-foreground">We'll auto-extract all your property details</p>
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="url"
                    value={airbnbUrl}
                    onChange={(e) => {
                      setAirbnbUrl(e.target.value)
                      setImportError('')
                    }}
                    placeholder="https://www.airbnb.com/rooms/12345678"
                    className="w-full px-3 py-2.5 pr-20 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-[#455CFF]/30 focus:border-[#455CFF] transition placeholder:text-muted-foreground/50"
                    disabled={isImporting}
                    autoFocus
                  />
                  <button
                    type="button"
                    disabled={isImporting}
                    onClick={async () => {
                      try {
                        const text = await navigator.clipboard.readText()
                        if (text) {
                          setAirbnbUrl(text.trim())
                          setImportError('')
                        }
                      } catch {
                        // Clipboard access denied — ignore
                      }
                    }}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-xs font-medium text-[#455CFF] hover:bg-[#455CFF]/10 transition disabled:opacity-50"
                  >
                    Paste
                  </button>
                </div>

                {importError && (
                  <p className="text-xs text-destructive">{importError}</p>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleClose(false)}
                disabled={isImporting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleImport}
                disabled={isImporting || !airbnbUrl.trim()}
                className="bg-[#455CFF] hover:bg-[#3A4FE0] text-white"
              >
                {isImporting ? (
                  <span className="flex items-center gap-2">
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Importing...
                  </span>
                ) : (
                  'Import'
                )}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Property Imported</DialogTitle>
            </DialogHeader>

            <div className="py-4 space-y-4">
              <div className="p-4 rounded-2xl bg-success/5 border border-success/20">
                <div className="flex gap-4">
                  {scraped.photoUrl && (
                    <img
                      src={scraped.photoUrl}
                      alt={scraped.name}
                      className="h-20 w-28 rounded-lg object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground truncate">{scraped.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {[scraped.addressCity, scraped.addressCountry].filter(Boolean).join(', ')}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground mt-2">
                      {scraped.bedrooms !== undefined && (
                        <span>{scraped.bedrooms} bed{scraped.bedrooms !== 1 ? 's' : ''}</span>
                      )}
                      {scraped.bathrooms !== undefined && (
                        <span>{scraped.bathrooms} bath{scraped.bathrooms !== 1 ? 's' : ''}</span>
                      )}
                      {scraped.maxGuests !== undefined && (
                        <span>{scraped.maxGuests} guest{scraped.maxGuests !== 1 ? 's' : ''}</span>
                      )}
                      {scraped.amenities && scraped.amenities.length > 0 && (
                        <span>{scraped.amenities.length} amenities</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setScraped(null)
                  setAirbnbUrl('')
                }}
              >
                Back
              </Button>
              <Button
                onClick={handleAddProperty}
                disabled={createProperty.isPending}
              >
                {createProperty.isPending ? 'Adding...' : 'Add Property'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function mapPropertyType(type: string | undefined): string {
  if (!type) return 'apartment'
  const t = type.toLowerCase()
  if (t === 'house' || t === 'villa') return t
  return 'apartment'
}
