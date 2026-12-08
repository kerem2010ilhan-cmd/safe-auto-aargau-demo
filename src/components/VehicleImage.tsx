import type { Vehicle } from '../data/vehicles'
import { VehicleArt } from './VehicleArt'

/** Real photo if the listing has one, otherwise the neutral body-type illustration. */
export function VehicleImage({ v, className = '', eager = false }: { v: Vehicle; className?: string; eager?: boolean }) {
  if (v.images?.length) {
    return (
      <img
        src={v.images[0]}
        alt={v.name}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className={`object-cover ${className}`}
      />
    )
  }
  return <VehicleArt bodyType={v.bodyType} paint={v.paint} className={className} label={`Illustration ${v.bodyType}, ${v.colorName} (kein Foto)`} />
}
