const apiUrl = 'http://localhost:3000';
let selectedTripId = null;

function populateSomethingsTable(id) {
  fetch(`${apiUrl}/packingList?id=${id}`)
    .then((response) => response.json())
    .then((items) => {
      console.log(items);
      const itemsTableBody = document.getElementById('itemsTableBody');
      const rowTemplate = document.getElementById('itemRowTemplate').content;

      itemsTableBody.innerHTML = ''; // Clear existing rows

      items.forEach((item) => {
        const row = document.importNode(rowTemplate, true);

        row.querySelector('.item-id').textContent = item.id;

        // Display either template name or custom name
        const name = item.customName || (item.PackingItemTemplate ? item.PackingItemTemplate.name : 'Unknown');
        row.querySelector('.item-name').textContent = name;

        // Display either template category or "Custom"
        const category = item.customName ? 'Custom' : (item.PackingItemTemplate ? item.PackingItemTemplate.category : '-');
        row.querySelector('.item-category').textContent = category;

        itemsTableBody.appendChild(row);
      });
    })
    .catch((error) => console.error('Error fetching packing list:', error));
}

function populateTripList() {
  fetch(`${apiUrl}/trip`)
    .then((response) => response.json())
    .then((trips) => {
      const tripList = document.getElementById("tripList");
      tripList.innerHTML = "";

      trips.forEach((trip) => {
        const li = document.createElement("li");
        li.classList.add("trip-item");
        li.dataset.id = trip.id;

        li.innerHTML = `
          <strong>${trip.tripName}</strong><br>
          <small>${trip.startDate} → ${trip.endDate}</small>
        `;

        li.onclick = () => {
          document.querySelectorAll(".trip-item")
            .forEach((item) => item.classList.remove("selected"));

          li.classList.add("selected");
          selectedTripId = trip.id;
        };

        tripList.appendChild(li);
      });
    })
    .catch((error) => console.error('Error fetching trips:', error));
}

function openTripPopup() {
  document.getElementById("tripPopup").style.display = "block";
  populateTripList();
}

function closeTripPopup() {
  document.getElementById("tripPopup").style.display = "none";
}

function submitTripSelection() {
  if (!selectedTripId) {
    alert("Please select a trip first");
    return;
  }

  closeTripPopup();
  populateSomethingsTable(selectedTripId);
}