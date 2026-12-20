import { brunoImg } from '../lib/bruno'

/** Bruno's round face (decorative). */
export function BrunoFace({ size = 56, className = '' }: { size?: number; className?: string }) {
  return <img className={`bruno-face ${className}`} src={brunoImg('face')} alt="" width={size} height={size} loading="lazy" decoding="async" />
}
