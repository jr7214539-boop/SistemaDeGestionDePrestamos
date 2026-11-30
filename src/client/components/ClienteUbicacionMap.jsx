import React, { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const CENTRO_REPUBLICA_DOMINICANA = [18.7357, -70.1627];

function SelectorDePunto({ onChange }) {
  useMapEvents({
    click(event) {
      onChange(event.latlng);
    }
  });
  return null;
}

function SincronizarVista({ posicion }) {
  const map = useMap();

  useEffect(() => {
    if (posicion) {
      map.flyTo(posicion, Math.max(map.getZoom(), 16), { duration: 0.7 });
    }
  }, [map, posicion]);

  return null;
}

export function ClienteUbicacionMap({ latitud, longitud, onChange }) {
  const tienePosicion = latitud !== null
    && latitud !== ''
    && longitud !== null
    && longitud !== ''
    && Number.isFinite(Number(latitud))
    && Number.isFinite(Number(longitud));
  const posicion = useMemo(
    () => (tienePosicion ? [Number(latitud), Number(longitud)] : null),
    [latitud, longitud, tienePosicion]
  );
  const marcador = useMemo(() => L.divIcon({
    className: 'cliente-map-marker-wrap',
    html: '<span class="cliente-map-marker" aria-hidden="true"></span>',
    iconSize: [30, 38],
    iconAnchor: [15, 36]
  }), []);
  const markerEvents = useMemo(() => ({
    dragend(event) {
      onChange(event.target.getLatLng());
    }
  }), [onChange]);

  return (
    <div className="cliente-location-map relative h-full min-h-[310px] w-full">
      <MapContainer
        center={posicion || CENTRO_REPUBLICA_DOMINICANA}
        zoom={posicion ? 16 : 8}
        scrollWheelZoom={false}
        className="h-full min-h-[310px] w-full"
        aria-label="Mapa para seleccionar la residencia del cliente"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <SelectorDePunto onChange={onChange} />
        <SincronizarVista posicion={posicion} />
        {posicion && (
          <Marker
            position={posicion}
            icon={marcador}
            draggable
            eventHandlers={markerEvents}
            title="Residencia del cliente. Arrastre para ajustar."
          />
        )}
      </MapContainer>
      <div className="pointer-events-none absolute left-1/2 top-3 z-[500] -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/85 px-3 py-1.5 text-[10px] font-bold text-white shadow-lg backdrop-blur-sm">
        {posicion
          ? 'Haga clic para mover el punto o arrastre el marcador rojo'
          : 'Acerque el mapa y haga clic sobre la residencia'}
      </div>
    </div>
  );
}
