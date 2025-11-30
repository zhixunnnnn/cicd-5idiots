const apiUrl = "http://localhost:3000";

window.onload = populateTripList;

function populateTripList() {
  fetch(`${apiUrl}/trip`)
    .then((response) => response.json())
    .then((trips) => {
      const tableBody = document.getElementById("itemsTableBody");
      tableBody.innerHTML = "";

      trips.forEach((trip) => {
        const row = document.createElement("tr");

        row.innerHTML = `
          <td>${trip.tripName}</td>
          <td>
            <button onclick="goToPackingList('${trip.id}')">View</button>
          </td>
        `;

        tableBody.appendChild(row);
      });
    })
    .catch((error) => console.error("Error fetching trips:", error));
}

function goToPackingList(id) {
  window.location.href = `packingList.html?tripId=${id}`;
}
