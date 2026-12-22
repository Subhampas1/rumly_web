import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

interface LeafletMapProps {
  lat: number;
  lng: number;
  interactive?: boolean;
  onChange?: (lat: number, lng: number) => void;
  heightClass?: string;
  markerTitle?: string;
}

const pinSvg = encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 34 42">
  <path d="M17 0C7.6 0 0 7.6 0 17c0 12.1 17 25 17 25s17-12.9 17-25C34 7.6 26.4 0 17 0z" fill="#5558F5"/>
  <circle cx="17" cy="17" r="7" fill="#FFFFFF"/>
</svg>
`);

const customIcon = L.icon({
  iconUrl: `data:image/svg+xml,${pinSvg}`,
  iconSize: [34, 42],
  iconAnchor: [17, 42],
});

export const LeafletMap: React.FC<LeafletMapProps> = ({
  lat,
  lng,
  interactive = false,
  onChange,
  heightClass = 'h-48',
  markerTitle,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const safeLat = lat && Number.isFinite(lat) ? lat : 23.9924;
  const safeLng = lng && Number.isFinite(lng) ? lng : 85.3637;

  useEffect(() => {
    if (!containerRef.current) return;
    if (mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [safeLat, safeLng],
      zoom: 14,
      zoomControl: interactive,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([safeLat, safeLng], {
      icon: customIcon,
      draggable: interactive,
      title: markerTitle,
    }).addTo(map);

    if (interactive) {
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onChangeRef.current?.(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });
      map.on('click', (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        onChangeRef.current?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      });
    }

    mapRef.current = map;
    markerRef.current = marker;

    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [interactive, markerTitle]);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([safeLat, safeLng]);
    mapRef.current.setView([safeLat, safeLng], mapRef.current.getZoom(), { animate: true });
  }, [safeLat, safeLng]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-[20px] overflow-hidden border border-black/10 dark:border-white/15 bg-slate-200 dark:bg-slate-800`}
    />
  );
};
