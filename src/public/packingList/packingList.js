const apiUrl = 'http://localhost:3000';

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
        row.querySelector('.item-name').textContent = item.name;
        row.querySelector('.item-category').textContent = item.category;

        itemsTableBody.appendChild(row);
      });
    })
    .catch((error) => console.error('Error fetching somethings:', error));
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
          // Remove previous selection styling
          document
            .querySelectorAll(".trip-item")
            .forEach((item) => item.classList.remove("selected"));

          // Mark selected item
          li.classList.add("selected");
          selectedTripId = trip.id;
        };

        tripList.appendChild(li);
      });
    })
    .catch((error) => console.error('Error fetching somethings:', error));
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

  // Call your custom function
  populateSomethingsTable(selectedTripId);
}

