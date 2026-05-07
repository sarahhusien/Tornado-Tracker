const NOAA_CSV_URL =
  'https://www.spc.noaa.gov/wcm/data/1950-2024_actual_tornadoes.csv';

export const ratingOptions = ['EF0', 'EF1', 'EF2', 'EF3', 'EF4', 'EF5', 'Unknown'];

function toNumber(value) {
  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? parsedValue : 0;
}

export function normalizeRatingFromMag(mag) {
  if (!Number.isFinite(mag) || mag < 0 || mag > 5) {
    return 'Unknown';
  }

  return `EF${mag}`;
}

export function getDisplayRating(year, mag) {
  if (!Number.isFinite(mag) || mag < 0 || mag > 5) {
    return 'Unknown';
  }

  return year >= 2007 ? `EF${mag}` : `F${mag}`;
}

function parseCsvLine(line) {
  return line.split(',');
}

export function parseNoaaCsv(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  const headers = parseCsvLine(lines[0]);

  return lines
    .slice(1)
    .map((line) => {
      const values = parseCsvLine(line);
      const row = Object.fromEntries(
        headers.map((header, index) => [header, values[index]])
      );

      const startLat = toNumber(row.slat);
      const startLon = toNumber(row.slon);
      const endLat = toNumber(row.elat);
      const endLon = toNumber(row.elon);
      const year = toNumber(row.yr);
      const mag = Number(row.mag);
      const hasEndPoint = endLat !== 0 && endLon !== 0;

      // Some older records only have a start point. In that case we create
      // a very short line so the tornado can still be drawn and clicked.
      const coordinates = hasEndPoint
        ? [
            [startLat, startLon],
            [endLat, endLon],
          ]
        : [
            [startLat, startLon],
            [startLat + 0.08, startLon + 0.08],
          ];

      return {
        id: row.om,
        date: row.date,
        year,
        state: row.st,
        rating: getDisplayRating(year, mag),
        ratingBucket: normalizeRatingFromMag(mag),
        injuries: toNumber(row.inj),
        deaths: toNumber(row.fat),
        pathLength: toNumber(row.len),
        width: toNumber(row.wid),
        coordinates,
      };
    })
    .filter((tornado) => {
      return (
        tornado.state &&
        tornado.coordinates.every(
          (point) =>
            Number.isFinite(point[0]) &&
            Number.isFinite(point[1]) &&
            point[0] !== 0 &&
            point[1] !== 0
        )
      );
    });
}

export async function fetchTornadoData() {
  const response = await fetch(NOAA_CSV_URL);

  if (!response.ok) {
    throw new Error(`NOAA request failed with status ${response.status}`);
  }

  const csvText = await response.text();
  return parseNoaaCsv(csvText);
}
