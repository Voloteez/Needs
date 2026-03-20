import { useEffect, useState, useCallback } from 'react'
import { cn } from '@/lib/utils'

interface PropertySlideshowProps {
  photos: string[]
  alt: string
}

export function PropertySlideshow({ photos, alt }: PropertySlideshowProps) {
  const [current, setCurrent] = useState(0)
  const [isLoaded, setIsLoaded] = useState<boolean[]>(() => photos.map(() => false))

  const advance = useCallback(() => {
    setCurrent((prev) => (prev + 1) % photos.length)
  }, [photos.length])

  useEffect(() => {
    if (photos.length <= 1) return
    const interval = setInterval(advance, 3500)
    return () => clearInterval(interval)
  }, [photos.length, advance])

  return (
    <div className="relative h-full w-full">
      {photos.map((src, i) => (
        <img
          key={src}
          src={src}
          alt={`${alt} - ${i + 1}`}
          onLoad={() =>
            setIsLoaded((prev) => {
              const next = [...prev]
              next[i] = true
              return next
            })
          }
          className={cn(
            'absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-in-out',
            i === current && isLoaded[i] ? 'opacity-100' : 'opacity-0',
          )}
        />
      ))}
      {photos.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-10">
          {photos.map((_, i) => (
            <span
              key={i}
              className={cn(
                'h-1 rounded-full transition-all duration-300',
                i === current ? 'bg-white w-3' : 'bg-white/40 w-1',
              )}
            />
          ))}
        </div>
      )}
    </div>
  )
}
