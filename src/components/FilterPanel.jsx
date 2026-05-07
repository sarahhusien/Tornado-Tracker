const ratingColors = {
  EF0: '#90d26d',
  EF1: '#f2d95c',
  EF2: '#f29c38',
  EF3: '#e4554f',
  EF4: '#7d4bc6',
  EF5: '#231942',
  Unknown: '#8a8f98',
};

function FilterPanel({
  isLoading,
  showAll,
  activeRatings,
  ratingOptions,
  startYear,
  endYear,
  minYear,
  maxYear,
  onShowAllChange,
  onRatingChange,
  onStartYearChange,
  onEndYearChange,
}) {
  return (
    <>
      <section className="table-block">
        <div className="table-heading">Display</div>
        <label className="checkbox-row compact-row">
          <input
            type="checkbox"
            checked={showAll}
            disabled={isLoading}
            onChange={onShowAllChange}
          />
          <span>Show all tornado paths</span>
        </label>
      </section>

      <section className="table-block">
        <div className="table-heading">Intensity</div>
        <div className="rating-list">
          {ratingOptions.map((rating) => (
            <label className="checkbox-row compact-row" key={rating}>
              <input
                type="checkbox"
                checked={activeRatings[rating]}
                disabled={isLoading || !showAll}
                onChange={() => onRatingChange(rating)}
              />
              <span
                className="rating-swatch"
                style={{ backgroundColor: ratingColors[rating] }}
              />
              <span>{rating}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="table-block">
        <div className="table-heading">Years</div>
        <div className="year-grid">
          <label>
            <span>Start</span>
            <input
              type="number"
              min={minYear}
              max={endYear}
              value={startYear}
              disabled={isLoading}
              onChange={(event) =>
                onStartYearChange(
                  Math.min(Number(event.target.value) || minYear, endYear)
                )
              }
            />
          </label>

          <label>
            <span>End</span>
            <input
              type="number"
              min={startYear}
              max={maxYear}
              value={endYear}
              disabled={isLoading}
              onChange={(event) =>
                onEndYearChange(
                  Math.max(Number(event.target.value) || maxYear, startYear)
                )
              }
            />
          </label>
        </div>
      </section>
    </>
  );
}

export default FilterPanel;
