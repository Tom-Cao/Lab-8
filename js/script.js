// Initialize base map
const map = L.map("map").setView([55, -70], 5);

// Add base tile layer (OpenStreetMap)
const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

// Q7:
// Additional base tile layers
const darkMatter = L.tileLayer(
  "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
  {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://carto.com/attributions">CARTO</a> | © OpenStreetMap contributors',
  }
);

const voyager = L.tileLayer(
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
  {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://carto.com/attributions">CARTO</a> | © OpenStreetMap contributors',
  }
);

// PART 1

// Load GeoJSON of weather stations
const stationsURL =
  "https://raw.githubusercontent.com/brubcam/GEOG-464_Lab-8/refs/heads/main/DATA/climate-stations.geojson";

// Fetch GeoJSON and add to map
function loadStations(url) {
  fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error("Failed to load GeoJSON");
      return response.json();
    })
    .then((data) => {
      // Create GeoJSON layer
      const stationLayer = L.geoJSON(data, {
        onEachFeature: onEachStation,
        pointToLayer: (feature, latlng) =>
          L.circleMarker(latlng, stationStyle(feature)),
      });

      // Q6:
      // Add marker cluster group and then add to map
      const markers = L.markerClusterGroup();
      stationLayer.eachLayer((layer) => markers.addLayer(layer));
      markers.addTo(map);

      // Add layer control (base + clustered overlay)
      const baseMaps = {
        "OpenStreetMap": osm,
        "CartoDB DarkMatter": darkMatter,
        "CartoDB Voyager": voyager,
      };
      const overlayMaps = { "Climate Stations": markers };
      L.control.layers(baseMaps, overlayMaps).addTo(map);
      L.control.scale().addTo(map);
    })
    .catch((err) => console.error("Error loading GeoJSON:", err));
}

// Popup and click handler for each station
function onEachStation(feature, layer) {
  const props = feature.properties;

  // Q2:
  // Changed props for station name and province to the correct property names,
  // and added station ID, and elevation to the popup content.
  const popup = `
    <strong>${props.STATION_NAME}</strong><br>
    Province: ${props.ENG_PROV_NAME}<br>
    Station ID: ${props.STN_ID}<br>
    Elevation: ${props.ELEVATION} m<br>
  `;
  layer.bindPopup(popup);

  // Fetch API data on click
  layer.on("click", () => {
    document.getElementById("station-name").innerHTML =
      "<strong>" + props.STATION_NAME + "</strong>";
    document.getElementById("climate-data").innerHTML =
      "<p>Loading climate data...</p>";
    fetchClimateData(props.CLIMATE_IDENTIFIER);
  });
}

// Q1 Answer:
// .then() means “do this next when the previous step finishes.”
// Here, the first .then() checks the web response and turns it into JSON data.
// The second .then() gets that data and puts the stations on the map.
// .catch() means “if something goes wrong anywhere above, run this.”
// We use it to handle errors (like a bad internet connection) and log a message
// instead of the page breaking.

// PART 2

// Function to fetch Environment Canada climate data
function fetchClimateData(climateID) {

  // Q4:
  // Introduced a 'year' variable (currently 2025) and filtered results by adding LOCAL_YEAR=<year> to the API URL.
  let year = 2025;
  const apiURL = `
    https://api.weather.gc.ca/collections/cl  imate-daily/items?
    limit=10&sortby=-LOCAL_DATE&CLIMATE_IDENTIFIER=${climateID}&LOCAL_YEAR=${year}
  `.replace(/\s+/g, "");

  fetch(apiURL)
    .then((response) => {
      if (!response.ok) throw new Error("Network response was not ok");
      return response.json();
    })
    .then((json) => {
      if (!json.features || json.features.length === 0) {
        console.log("No recent climate data available for this station.");
        return;
      }

      const props = json.features[0].properties;

      console.log("Date:", props.LOCAL_DATE);
      console.log("Mean Temp (°C):", props.MEAN_TEMPERATURE);

      // Q3:
      // Added a third console.log to output TOTAL_PRECIPITATION (in millimetres) from the Climate Daily API response
      console.log("Total Precip (mm):", props.TOTAL_PRECIPITATION);

      // Q9: 
      // Only display values if not null; include individual rain and snow when available
      const container = document.getElementById("climate-data");
      let html = "";

      if (props.LOCAL_DATE !== null) {
        html += `<p><strong>Date:</strong> ${props.LOCAL_DATE}</p>`;
      }
      if (props.MAX_TEMPERATURE !== null) {
        html += `<p><strong>Max Temp:</strong> ${props.MAX_TEMPERATURE} °C</p>`;
      }
      if (props.MIN_TEMPERATURE !== null) {
        html += `<p><strong>Min Temp:</strong> ${props.MIN_TEMPERATURE} °C</p>`;
      }

      let precipHTML = "";
      if (props.TOTAL_PRECIPITATION !== null) {
        precipHTML += `<p><strong>Total Precipitation:</strong> ${props.TOTAL_PRECIPITATION} mm</p>`;
        if (props.TOTAL_RAIN !== null) {
          precipHTML += `<p>&nbsp;&nbsp;Rain: ${props.TOTAL_RAIN} mm</p>`;
        }
        if (props.TOTAL_SNOW !== null) {
          precipHTML += `<p>&nbsp;&nbsp;Snow: ${props.TOTAL_SNOW} mm</p>`;
        }
      }

      container.innerHTML = html + precipHTML;
    })
    .catch((error) => {
      console.error("Error fetching climate data:", error);
    });
}

// PART 3

// Style for stations
function stationStyle(feature) {
  const elev = feature.properties.ELEVATION;

  // Q5:
  // Added a conditional statement to set the fillColor based on elevation
  let fillColor;
  if (elev <= 100) {
    // Low elevation
    fillColor = "#91bfdb"; // light blue
  } else if (elev <= 300) {
    // Medium elevation
    fillColor = "#fc8d59"; // orange
  } else {
    // High elevation
    fillColor = "#d73027"; // red
  }

  return {
    radius: 6,
    fillColor,
    color: "#fff",
    weight: 1,
    opacity: 1,
    fillOpacity: 0.8,
  };
}

// PART 5

// Add elevation color legend
const legend = L.control({ position: "bottomright" });
legend.onAdd = function (map) {
  const div = L.DomUtil.create("div", "info legend");
  // Q8:
  const grades = ["≤ 100", "101 – 300", "≥ 301"];
  const colors = ["#91bfdb", "#fc8d59", "#d73027"];
  div.innerHTML += "<b>Elevation (m)</b><br>";
  for (let i = 0; i < grades.length; i++) {
    div.innerHTML += `<i style="background:${colors[i]}"></i> ${grades[i]}<br>`;
  }
  return div;
};
legend.addTo(map);

// Load map
loadStations(stationsURL);
