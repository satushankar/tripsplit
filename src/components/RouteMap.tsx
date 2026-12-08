import 'leaflet/dist/leaflet.css'
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip } from 'react-leaflet'
import type { Stop } from '../lib/types'

export default function RouteMap({ stops }: { stops: Stop[] }) {
  const pts = stops.filter(s => s.lat != null && s.lng != null).map(s => ({ s, p: [s.lat!, s.lng!] as [number, number] }))
  if (!pts.length) return null
  return <div className="h-56 rounded-[var(--radius-card)] overflow-hidden border border-line isolate">
    <MapContainer bounds={pts.length > 1 ? pts.map(x => x.p) : undefined} center={pts.length === 1 ? pts[0].p : undefined} zoom={8}
      boundsOptions={{ padding: [24, 24] }} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Polyline positions={pts.map(x => x.p)} pathOptions={{ color: '#16181d', weight: 3, dashArray: '6 8' }} />
      {pts.map(({ s, p }, i) => <CircleMarker key={s.id} center={p} radius={7}
        pathOptions={{ color: '#fff', weight: 2, fillColor: i === 0 || i === pts.length - 1 ? '#ff6b35' : '#16181d', fillOpacity: 1 }}>
        <Tooltip>{i + 1}. {s.name}</Tooltip></CircleMarker>)}
    </MapContainer>
  </div>
}
