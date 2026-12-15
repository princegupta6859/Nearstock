
'use client'

import * as React from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Circle,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { RADIUS_OPTIONS } from '@/lib/utils'
import { Crosshair, MapPin, Search } from 'lucide-react'

const markerIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})

interface LocationPickerProps {
  latitude: number | null
  longitude: number | null
  radiusKm: number
  locationText: string
  onChange: (value: {
    latitude: number | null
    longitude: number | null
    locationText?: string
  }) => void
  onRadiusChange: (radius: number) => void
}

const DEFAULT_CENTER: [number, number] = [28.4744, 77.504]

function MapUpdater({
  latitude,
  longitude,
}: {
  latitude: number | null
  longitude: number | null
}) {
  const map = useMap()

  React.useEffect(() => {
    if (latitude != null && longitude != null) {
      map.flyTo([latitude, longitude], 14, { duration: 1.2 })
    }
  }, [latitude, longitude, map])

  return null
}

function ClickHandler({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void
}) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng)
    },
  })

  return null
}
// Places the draggable radius handle on the eastern edge of the circle.
function getRadiusHandlePosition(
  latitude: number,
  longitude: number,
  radiusKm: number
): [number, number] {
  const earthRadius = 6371000
  const distance = radiusKm * 1000
  const bearing = Math.PI / 2

  const lat1 = (latitude * Math.PI) / 180
  const lon1 = (longitude * Math.PI) / 180
  const angularDistance = distance / earthRadius

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angularDistance) +
    Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearing)
  )

  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat1),
      Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2)
    )

  return [
    (lat2 * 180) / Math.PI,
    (lon2 * 180) / Math.PI,
  ]
}

function DraggableRadiusHandle({
  latitude,
  longitude,
  radiusKm,
  onRadiusChange,
}: {
  latitude: number
  longitude: number
  radiusKm: number
  onRadiusChange: (radius: number) => void
}) {
  const handlePosition = getRadiusHandlePosition(
    latitude,
    longitude,
    radiusKm
  )

  const handleIcon = React.useMemo(
    () =>
      L.divIcon({
        className: '',
        html: `
          <div style="
            width: 22px;
            height: 22px;
            background: #C96B45;
            border: 3px solid white;
            border-radius: 50%;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            cursor: grab;
          "></div>
        `,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      }),
    []
  )

  return (
    <Marker
      position={handlePosition}
      icon={handleIcon}
      draggable
      eventHandlers={{
        dragend: (event) => {
          const newPosition = event.target.getLatLng()
          const center = L.latLng(latitude, longitude)
          const distanceKm = center.distanceTo(newPosition) / 1000

          const newRadius = Math.max(
            0.5,
            Math.round(distanceKm * 10) / 10
          )

          onRadiusChange(newRadius)
        },
      }}
    />
  )
}

export function LocationPicker({
  latitude,
  longitude,
  radiusKm,
  locationText,
  onChange,
  onRadiusChange,
}: LocationPickerProps) {
  const [geoLoading, setGeoLoading] = React.useState(false)
  const [searchLoading, setSearchLoading] = React.useState(false)
  const [geoError, setGeoError] = React.useState('')
  const [searchError, setSearchError] = React.useState('')

  const handleSearch = async () => {
    const query = locationText.trim()

    if (!query) {
      setSearchError('Please enter an area, landmark or pincode.')
      return
    }

    setSearchLoading(true)
    setSearchError('')

    try {
      const params = new URLSearchParams({
        q: query,
        format: 'jsonv2',
        limit: '1',
        countrycodes: 'in',
      })

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`
      )

      if (!response.ok) {
        throw new Error('Location search is temporarily unavailable.')
      }

      const results = await response.json()

      if (!results.length) {
        setSearchError('Location not found. Try a nearby landmark or sector.')
        return
      }

      const result = results[0]
      const lat = Number(result.lat)
      const lng = Number(result.lon)

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        throw new Error('Could not identify the coordinates for this location.')
      }

      onChange({
        latitude: lat,
        longitude: lng,
        locationText: query,
      })
    } catch (error) {
      setSearchError(
        error instanceof Error
          ? error.message
          : 'Could not search for this location. Please try again.'
      )
    } finally {
      setSearchLoading(false)
    }
  }

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      setGeoError('Your browser does not support location detection.')
      return
    }

    setGeoLoading(true)
    setGeoError('')

    navigator.geolocation.getCurrentPosition(
      (position) => {
  setGeoLoading(false)

  onChange({
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    locationText: 'Current location',
  })
},
      () => {
        setGeoLoading(false)
        setGeoError(
          'Could not detect your location. Please allow location permission or search for a landmark.'
        )
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      }
    )
  }

  const handleMapPick = (lat: number, lng: number) => {
    onChange({
      latitude: lat,
      longitude: lng,
    })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Input
          label="Search your area or landmark"
          value={locationText}
          onChange={(e) => {
            onChange({
              latitude,
              longitude,
              locationText: e.target.value,
            })
            setSearchError('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleSearch()
            }
          }}
          placeholder="e.g. Pari Chowk, Greater Noida"
          hint="Enter a landmark, sector, area or pincode."
        />

        <Button
          type="button"
          onClick={handleSearch}
          isLoading={searchLoading}
          leftIcon={<Search className="h-4 w-4" />}
        >
          Find on Map
        </Button>

        {searchError && (
          <p className="text-sm text-error" role="alert">
            {searchError}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleGeolocate}
          isLoading={geoLoading}
          leftIcon={<Crosshair className="h-4 w-4" />}
        >
          Use My Current Location
        </Button>

        <span className="text-xs text-text-muted">
          Your browser will ask for location permission.
        </span>
      </div>

      {geoError && (
        <p className="text-sm text-warning" role="alert">
          {geoError}
        </p>
      )}

      <div>
        <p className="label mb-2">
          Your search area
          <span className="font-normal text-text-muted">
            {' '}(you can adjust the pin)
          </span>
        </p>

        <div className="overflow-hidden rounded-card border border-border">
          <MapContainer
            center={
              latitude != null && longitude != null
                ? [latitude, longitude]
                : DEFAULT_CENTER
            }
            zoom={12}
            style={{ height: 340, width: '100%' }}
            scrollWheelZoom
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <MapUpdater
              latitude={latitude}
              longitude={longitude}
            />

            <ClickHandler onPick={handleMapPick} />

            {latitude != null && longitude != null && (
              <>
                <Circle
  center={[latitude, longitude]}
  radius={radiusKm * 1000}
  pathOptions={{
    color: '#C96B45',
    fillColor: '#C96B45',
    fillOpacity: 0.15,
    weight: 2,
  }}
/>

<DraggableRadiusHandle
  latitude={latitude}
  longitude={longitude}
  radiusKm={radiusKm}
  onRadiusChange={onRadiusChange}
/>

<Marker
  position={[latitude, longitude]}
  icon={markerIcon}
  draggable={true}
  eventHandlers={{
    drag: (event) => {
      const position = event.target.getLatLng()

      onChange({
        latitude: position.lat,
        longitude: position.lng,
      })
    },
  }}
/>
          
              </>
            )}
          </MapContainer>
        </div>

        {latitude == null || longitude == null ? (
          <p className="caption mt-2">
            Search for a landmark or use your current location to place the map marker.
          </p>
        ) : (
          <p className="caption mt-2 flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            Location selected: {latitude.toFixed(5)}, {longitude.toFixed(5)}
          </p>
        )}
      </div>

      <div>
        <p className="label mb-2">Search radius</p>

        <div
          className="flex flex-wrap gap-2"
          role="radiogroup"
          aria-label="Search radius"
        >
          {RADIUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={radiusKm === option.value}
              onClick={() => onRadiusChange(option.value)}
              className={
                radiusKm === option.value
                  ? 'rounded-full border border-brand-primary bg-brand-primary px-4 py-1.5 text-sm font-medium text-white'
                  : 'rounded-full border border-border bg-card px-4 py-1.5 text-sm text-text-secondary hover:border-brand-primary/50'
              }
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
