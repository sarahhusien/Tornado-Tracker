import { useEffect, useMemo, useState } from 'react';
import FilterPanel from './components/FilterPanel';
import MapView from './components/MapView';
import StateSelector from './components/StateSelector';
import { stateOptions } from './data/stateOptions';
import { fetchTornadoData, ratingOptions } from './utils/tornadoData';

function App() {
  const [tornadoes, setTornadoes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showAll, setShowAll] = useState(true);
  const [selectedState, setSelectedState] = useState('ALL');
  const [activeRatings, setActiveRatings] = useState(
    ratingOptions.reduce((accumulator, rating) => {
      accumulator[rating] = true;
      return accumulator;
    }, {})
  );
  const [startYear, setStartYear] = useState(1950);
  const [endYear, setEndYear] = useState(2024);

  useEffect(() => {
    let isMounted = true;

    async function loadTornadoes() {
      try {
        const records = await fetchTornadoData();

        if (!isMounted) {
          return;
        }

        const yearValues = records.map((tornado) => tornado.year);
        const minYear = Math.min(...yearValues);
        const maxYear = Math.max(...yearValues);

        setTornadoes(records);
        setStartYear(minYear);
        setEndYear(maxYear);
      } catch {
        if (!isMounted) {
          return;
        }

        setLoadError(
          'Could not load the NOAA tornado dataset. Please try again in a moment.'
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadTornadoes();

    return () => {
      isMounted = false;
    };
  }, []);

  const minYear = useMemo(() => {
    if (tornadoes.length === 0) {
      return 1950;
    }

    return Math.min(...tornadoes.map((tornado) => tornado.year));
  }, [tornadoes]);

  const maxYear = useMemo(() => {
    if (tornadoes.length === 0) {
      return 2024;
    }

    return Math.max(...tornadoes.map((tornado) => tornado.year));
  }, [tornadoes]);

  const filteredTornadoes = useMemo(() => {
    // Keep the filtering logic in one place so the map updates automatically
    // whenever the user changes the state, year range, or rating checkboxes.
    return tornadoes.filter((tornado) => {
      const matchesState =
        selectedState === 'ALL' || tornado.state === selectedState;
      const matchesYear =
        tornado.year >= Number(startYear) && tornado.year <= Number(endYear);
      const matchesRating = showAll && activeRatings[tornado.ratingBucket];

      return matchesState && matchesYear && matchesRating;
    });
  }, [activeRatings, endYear, selectedState, showAll, startYear, tornadoes]);

  const handleShowAllChange = () => {
    setShowAll((currentValue) => !currentValue);
  };

  const handleRatingChange = (rating) => {
    setActiveRatings((currentRatings) => ({
      ...currentRatings,
      [rating]: !currentRatings[rating],
    }));
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="control-title">
          <p className="eyebrow">Historical Tornado Map</p>
          <h1>Past tornado tracks across the U.S.</h1>
          <p className="hero-text">
            Pick a state, narrow the years, and toggle intensity levels from the
            table on the left. Data comes from the NOAA Storm Prediction Center.
          </p>
        </div>

        <div className="control-table">
          <StateSelector
            isLoading={isLoading}
            selectedState={selectedState}
            stateOptions={stateOptions}
            onStateChange={setSelectedState}
          />

          <FilterPanel
            isLoading={isLoading}
            showAll={showAll}
            activeRatings={activeRatings}
            ratingOptions={ratingOptions}
            startYear={startYear}
            endYear={endYear}
            minYear={minYear}
            maxYear={maxYear}
            onShowAllChange={handleShowAllChange}
            onRatingChange={handleRatingChange}
            onStartYearChange={setStartYear}
            onEndYearChange={setEndYear}
          />

          <div className="table-block table-summary">
            <div className="table-label">Visible paths</div>
            <div className="table-value">
              {isLoading ? 'Loading...' : filteredTornadoes.length.toLocaleString()}
            </div>
          </div>

          <div className="table-block table-summary">
            <div className="table-label">Year window</div>
            <div className="table-value">
              {startYear} - {endYear}
            </div>
          </div>

          <div className="table-block table-summary">
            <div className="table-label">Dataset</div>
            <div className="table-value small-value">NOAA / SPC 1950-2024</div>
          </div>

          {loadError ? (
            <div className="table-block error-block">{loadError}</div>
          ) : null}
        </div>
      </aside>

      <main className="map-section">
        <MapView
          tornadoes={filteredTornadoes}
          selectedState={selectedState}
          isLoading={isLoading}
        />
      </main>
    </div>
  );
}

export default App;
