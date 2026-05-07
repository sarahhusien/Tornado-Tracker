function StateSelector({ isLoading, selectedState, stateOptions, onStateChange }) {
  return (
    <section className="table-block">
      <div className="table-heading">Location</div>
      <label className="table-label" htmlFor="state-selector">
        State focus
      </label>
      <select
        id="state-selector"
        value={selectedState}
        disabled={isLoading}
        onChange={(event) => onStateChange(event.target.value)}
      >
        {stateOptions.map((state) => (
          <option key={state.value} value={state.value}>
            {state.name}
          </option>
        ))}
      </select>
    </section>
  );
}

export default StateSelector;
