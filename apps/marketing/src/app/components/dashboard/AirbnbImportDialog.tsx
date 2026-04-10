"use client";

import { useState } from "react";
import Image from "next/image";

interface AirbnbImportDialogProps {
  open: boolean;
  onClose: () => void;
  onPropertyCreated: (property: { id: string; name: string }) => void;
}

interface ScrapedProperty {
  name: string;
  propertyType?: string;
  location?: string;
  bedrooms?: number;
  bathrooms?: number;
  maxGuests?: number;
  photoUrl?: string;
  photos?: string[];
  amenities?: string[];
  description?: string;
  checkInTime?: string;
  checkOutTime?: string;
}

export default function AirbnbImportDialog({ open, onClose, onPropertyCreated }: AirbnbImportDialogProps) {
  const [airbnbUrl, setAirbnbUrl] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [scraped, setScraped] = useState<ScrapedProperty | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const reset = () => {
    setAirbnbUrl("");
    setIsImporting(false);
    setImportError("");
    setScraped(null);
    setIsCreating(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleImport = async () => {
    if (!airbnbUrl.trim()) {
      setImportError("Please paste your Airbnb listing URL");
      return;
    }

    const match = airbnbUrl.match(/(?:airbnb\.[a-z.]+\/rooms\/|\/rooms\/)(\d+)/);
    if (!match) {
      setImportError("Invalid URL. Please paste a link like airbnb.com/rooms/12345");
      return;
    }

    setImportError("");
    setIsImporting(true);

    try {
      const res = await fetch("/api/airbnb/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: airbnbUrl }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setImportError(data.error || "Failed to import listing. Please try again.");
        setIsImporting(false);
        return;
      }

      setScraped(data.property);
    } catch (err) {
      console.error("Airbnb import failed:", err);
      setImportError("Network error. Please try again.");
    } finally {
      setIsImporting(false);
    }
  };

  const handleAddProperty = async () => {
    if (!scraped) return;

    setIsCreating(true);
    try {
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: scraped.name || "Imported Property",
          description: scraped.description,
          propertyType: scraped.propertyType,
          location: scraped.location,
          bedrooms: scraped.bedrooms,
          bathrooms: scraped.bathrooms,
          maxGuests: scraped.maxGuests,
          amenities: scraped.amenities || [],
          checkInTime: scraped.checkInTime,
          checkOutTime: scraped.checkOutTime,
          coverImage: scraped.photoUrl,
          airbnbUrl: airbnbUrl,
        }),
      });

      if (res.ok) {
        const property = await res.json();
        onPropertyCreated(property);
        handleClose();
      } else {
        const error = await res.json();
        setImportError(error.error || "Failed to create property");
      }
    } catch (err) {
      console.error("Failed to create property:", err);
      setImportError("Failed to create property. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  if (!open) return null;

  return (
    <div className="airbnb-dialog-overlay" onClick={handleClose}>
      <div className="airbnb-dialog" onClick={(e) => e.stopPropagation()}>
        {!scraped ? (
          <>
            <div className="airbnb-dialog-header">
              <h2>Import from Airbnb</h2>
              <button onClick={handleClose} className="airbnb-dialog-close">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="airbnb-dialog-content">
              <div className="airbnb-import-box">
                <div className="airbnb-import-icon">
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="#FF5A5F">
                    <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.6 0 12 0zm5.7 17.3c-.6 1.2-1.9 2-3.2 2-.8 0-1.5-.2-2.2-.7-.8-.5-1.5-1.3-2.3-2.5-.8 1-1.5 1.7-2.2 2.1-.5.3-1.1.5-1.8.5-1 0-1.9-.5-2.5-1.4-.5-.8-.7-1.7-.7-2.8 0-1.5.5-3.1 1.5-4.8 1.1-1.9 2.5-3.4 4-4.3.3-.2.7-.3 1-.3.4 0 .7.1 1 .4.2.2.4.5.4.9 0 .3-.1.6-.2.9l-2 4.3c-.3.7-.5 1.3-.5 1.8 0 .4.1.7.3.9.2.2.4.3.7.3.5 0 1-.3 1.6-1 .6-.7 1.1-1.5 1.5-2.5.4-1 .6-1.9.6-2.6 0-.7-.2-1.2-.5-1.6-.4-.4-.9-.6-1.7-.6-1.2 0-2.4.5-3.5 1.4-1.1 1-1.9 2.2-2.4 3.7-.5 1.3-.7 2.5-.7 3.6 0 1 .2 1.8.7 2.3.4.5 1 .8 1.7.8.6 0 1.2-.2 1.8-.6.6-.4 1.3-1.2 2.2-2.4l.3.2c-1 1.5-1.8 2.5-2.6 3.1z"/>
                  </svg>
                </div>
                <div className="airbnb-import-text">
                  <p className="airbnb-import-title">Paste your Airbnb listing URL</p>
                  <p className="airbnb-import-subtitle">We'll auto-extract all your property details</p>
                </div>
              </div>

              <input
                type="url"
                value={airbnbUrl}
                onChange={(e) => {
                  setAirbnbUrl(e.target.value);
                  setImportError("");
                }}
                placeholder="https://www.airbnb.com/rooms/12345678"
                className="airbnb-url-input"
                disabled={isImporting}
                autoFocus
              />

              {importError && (
                <p className="airbnb-error">{importError}</p>
              )}
            </div>

            <div className="airbnb-dialog-footer">
              <button onClick={handleClose} className="btn-secondary" disabled={isImporting}>
                Cancel
              </button>
              <button
                onClick={handleImport}
                disabled={isImporting || !airbnbUrl.trim()}
                className="airbnb-import-btn"
              >
                {isImporting ? (
                  <span className="airbnb-loading">
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Importing...
                  </span>
                ) : (
                  "Import"
                )}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="airbnb-dialog-header">
              <h2>Property Found!</h2>
              <button onClick={handleClose} className="airbnb-dialog-close">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="airbnb-dialog-content">
              <div className="airbnb-preview-card">
                {scraped.photoUrl && (
                  <div className="airbnb-preview-image">
                    <Image src={scraped.photoUrl} alt={scraped.name || ""} fill className="object-cover" />
                  </div>
                )}
                <div className="airbnb-preview-info">
                  <h3>{scraped.name}</h3>
                  {scraped.location && <p className="airbnb-preview-location">{scraped.location}</p>}
                  <div className="airbnb-preview-details">
                    {scraped.bedrooms !== undefined && (
                      <span>{scraped.bedrooms} bed{scraped.bedrooms !== 1 ? "s" : ""}</span>
                    )}
                    {scraped.bathrooms !== undefined && (
                      <span>{scraped.bathrooms} bath{scraped.bathrooms !== 1 ? "s" : ""}</span>
                    )}
                    {scraped.maxGuests !== undefined && (
                      <span>{scraped.maxGuests} guest{scraped.maxGuests !== 1 ? "s" : ""}</span>
                    )}
                  </div>
                  {scraped.amenities && scraped.amenities.length > 0 && (
                    <p className="airbnb-preview-amenities">{scraped.amenities.length} amenities imported</p>
                  )}
                </div>
              </div>
            </div>

            <div className="airbnb-dialog-footer">
              <button onClick={() => setScraped(null)} className="btn-secondary">
                Back
              </button>
              <button onClick={handleAddProperty} disabled={isCreating} className="btn-primary">
                {isCreating ? "Adding..." : "Add Property"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
