const apiUrl = 'http://localhost:3000';
let selectedTripId = null;

window.onload = populateTripList;

function populateTripList() {
  fetch(`${apiUrl}/trip`)
    .then((response) => response.json())
    .then((trips) => {
      const tableBody = document.getElementById("itemsTableBody");
      tableBody.innerHTML = ""; // Clear old rows

      trips.forEach((trip) => {
        const row = document.createElement("tr");

        row.innerHTML = `
          <td>${trip.id}</td>
          <td>${trip.tripName}</td>
        `;

        tableBody.appendChild(row);
      });
    })
    .catch((error) => console.error('Error fetching trips:', error));
}
