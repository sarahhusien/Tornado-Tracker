import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { feature } from 'topojson-client';
import { GeoJSON, MapContainer, useMap } from 'react-leaflet';
import statesTopology from 'us-atlas/states-10m.json';
import { stateToFips } from '../data/stateOptions';

const ratingColors = {
  EF0: '#67f08f',
  EF1: '#fff35f',
  EF2: '#ff9f1c',
  EF3: '#ff3b30',
  EF4: '#a54cff',
  EF5: '#14001f',
  Unknown: '#5f6978',
};

const statePalette = [
  '#c7eef8',
  '#f8c3c3',
  '#d4f6c8',
  '#f8f2b8',
  '#e3c0f4',
  '#cbc9f6',
];

const stateBounds = {
  AL: [
    [30.1, -88.6],
    [35.1, -84.8],
  ],
  AR: [
    [33.0, -94.6],
    [36.6, -89.5],
  ],
  IL: [
    [36.9, -91.7],
    [42.6, -87.0],
  ],
  KS: [
    [36.9, -102.1],
    [40.1, -94.5],
  ],
  KY: [
    [36.4, -89.8],
    [39.3, -81.9],
  ],
  MO: [
    [35.9, -95.9],
    [40.7, -89.1],
  ],
  MS: [
    [30.1, -91.7],
    [35.1, -88.0],
  ],
  NE: [
    [40.0, -104.1],
    [43.2, -95.2],
  ],
  OK: [
    [33.5, -103.1],
    [37.1, -94.3],
  ],
  TN: [
    [34.9, -90.4],
    [36.8, -81.5],
  ],
  TX: [
    [25.8, -106.7],
    [36.6, -93.3],
  ],
};

const usaBounds = [
  [24.2, -125.0],
  [49.0, -66.0],
];

function MapBoundsController({ selectedState, selectedStateBounds }) {
  const map = useMap();
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const targetBounds =
      selectedState !== 'ALL' && selectedStateBounds
        ? selectedStateBounds
        : usaBounds;

    // Start farther away, then fly inward so the map "spawns from a distance"
    // before settling onto the full U.S. or the selected state.
    if (!hasAnimatedRef.current) {
      hasAnimatedRef.current = true;
      map.setView([18, -98], 2.4);

      const timer = window.setTimeout(() => {
        map.flyToBounds(targetBounds, {
          padding: [28, 28],
          duration: 1.8,
        });
      }, 250);

      return () => window.clearTimeout(timer);
    }

    if (selectedState !== 'ALL' && selectedStateBounds) {
      map.flyToBounds(selectedStateBounds, {
        padding: [28, 28],
        duration: 1.25,
      });
      return;
    }

    map.flyToBounds(usaBounds, { padding: [28, 28], duration: 1.25 });
  }, [map, selectedState, selectedStateBounds]);

  return null;
}

function TornadoLayer({ tornadoes }) {
  const map = useMap();
  const layerGroupRef = useRef(null);
  const rendererRef = useRef(null);

  useEffect(() => {
    if (!layerGroupRef.current) {
      layerGroupRef.current = L.layerGroup().addTo(map);
    }

    if (!rendererRef.current) {
      rendererRef.current = L.canvas({ padding: 0.5 });
    }

    const layerGroup = layerGroupRef.current;
    layerGroup.clearLayers();
    let isCancelled = false;
    let frameId = null;
    let tornadoIndex = 0;
    const batchSize = 1200;

    // Draw tornado paths imperatively so the app handles the larger NOAA
    // dataset better than creating one React component per path.
    function addNextBatch() {
      if (isCancelled) {
        return;
      }

      const batchEnd = Math.min(tornadoIndex + batchSize, tornadoes.length);

      for (; tornadoIndex < batchEnd; tornadoIndex += 1) {
        const tornado = tornadoes[tornadoIndex];
        const line = L.polyline(tornado.coordinates, {
          color: ratingColors[tornado.ratingBucket] || ratingColors.Unknown,
          weight: 3.5,
          opacity: 0.9,
          renderer: rendererRef.current,
        });

        line.bindPopup(`
          <div class="popup-content">
            <h3>${tornado.rating}</h3>
            <p><strong>Date:</strong> ${tornado.date}</p>
            <p><strong>State:</strong> ${tornado.state}</p>
            <p><strong>Injuries:</strong> ${tornado.injuries}</p>
            <p><strong>Fatalities:</strong> ${tornado.deaths}</p>
            <p><strong>Path length:</strong> ${tornado.pathLength} miles</p>
          </div>
        `);

        layerGroup.addLayer(line);
      }

      if (batchEnd < tornadoes.length) {
        frameId = window.requestAnimationFrame(addNextBatch);
      }
    }

    addNextBatch();

    return () => {
      isCancelled = true;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      layerGroup.clearLayers();
    };
  }, [map, tornadoes]);

  return null;
}

function MapView({ tornadoes, selectedState, isLoading }) {
  const stateFeatures = useMemo(
    () => feature(statesTopology, statesTopology.objects.states),
    []
  );
  const selectedStateBounds = useMemo(() => {
    if (selectedState === 'ALL') {
      return null;
    }

    const targetFips = stateToFips[selectedState];
    const selectedFeature = stateFeatures.features.find(
      (featureItem) => String(featureItem.id).padStart(2, '0') === targetFips
    );

    if (!selectedFeature) {
      return stateBounds[selectedState] || null;
    }

    const bounds = L.geoJSON(selectedFeature).getBounds();
    return [
      [bounds.getSouth(), bounds.getWest()],
      [bounds.getNorth(), bounds.getEast()],
    ];
  }, [selectedState, stateFeatures]);

  return (
    <div className="map-card">
      <MapContainer
        center={[39.5, -98.35]}
        zoom={3}
        minZoom={2.3}
        maxZoom={8}
        preferCanvas={true}
        scrollWheelZoom={true}
        className="leaflet-map"
      >
        <MapBoundsController
          selectedState={selectedState}
          selectedStateBounds={selectedStateBounds}
        />

        <GeoJSON
          data={stateFeatures}
          style={(featureItem) => {
            const featureId = String(featureItem?.id).padStart(2, '0');
            const isSelected =
              selectedState !== 'ALL' &&
              stateToFips[selectedState] === featureId;

            return {
              fillColor:
                statePalette[Number(featureId) % statePalette.length],
              fillOpacity: 1,
              color: isSelected ? '#0f1217' : '#6f7481',
              weight: isSelected ? 2.4 : 0.8,
              opacity: 1,
            };
          }}
        />
        <TornadoLayer tornadoes={tornadoes} />
      </MapContainer>

      {isLoading ? <div className="map-loading">Loading NOAA tornado data...</div> : null}
    </div>
  );
}

export default MapView;
