 const apiUrl = 'http://localhost:3000'; // your API base URL

        let trips = [];

let selectedTripId = null; // store selected trip

function populateTripDropdown() {
  fetch(`${apiUrl}/trip`)
    .then(response => response.json())
    .then(trips => {
      const tripSelect = document.getElementById("tripSelect");
      tripSelect.innerHTML = '<option value="">-- Select a Trip --</option>';

      trips.forEach(trip => {
        const option = document.createElement("option");
        option.value = trip.id;
        option.textContent = `${trip.tripName} (${trip.startDate} → ${trip.endDate})`;
        tripSelect.appendChild(option);
      });

      // Listen for selection changes
      tripSelect.addEventListener("change", () => {
        selectedTripId = tripSelect.value;
        console.log("Selected Trip ID:", selectedTripId);
      });
    })
    .catch(error => console.error("Error fetching trips:", error));
}

function searchItems(query) {
  fetch(`${apiUrl}/packingList?q=${encodeURIComponent(query)}`)
    .then(res => res.json())
    .then(items => {
      const results = document.getElementById("searchResults");
      results.innerHTML = "";

      items.forEach(item => {
        const li = document.createElement("li");
        li.textContent = `${item.name} (${item.category})`;

        const addButton = document.createElement("button");
        addButton.textContent = "Add to Trip";
        addButton.onclick = () => addItemToTrip(item.id);

        li.appendChild(addButton);
        results.appendChild(li);
      });
    });
}

// Add selected item to trip
function addItemToTrip(itemId) {
  if (!selectedTripId) {
    alert("Please select a trip first!");
    return;
  }

  fetch(`${apiUrl}/packingList`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tripId: selectedTripId, itemId }),
  })
    .then(res => res.json())
    .then(data => alert(`Added: ${data.name}`))
    .catch(console.error);
}

// Handle search form submission
document.getElementById("searchForm").addEventListener("submit", e => {
  e.preventDefault();
  const query = document.getElementById("searchInput").value;
  searchItems(query);
});

window.addEventListener("DOMContentLoaded", populateTripDropdown);
