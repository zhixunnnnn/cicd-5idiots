const apiUrl = 'http://localhost:3000';

// Read tripId from URL
const urlParams = new URLSearchParams(window.location.search);
const tripId = urlParams.get("tripId");
let token = localStorage.getItem("token");
window.onload = () => {
  if (!tripId) {
    console.error("Invalid or missing tripId in URL");
    document.getElementById("itemsTableBody").innerHTML =
      '<tr><td colspan="2">Invalid trip selected.</td></tr>';
    return;
  }
  fetchTripInformation(tripId);
  fetchPackingList(tripId);
};

function fetchTripInformation(id) {
  fetch(`${apiUrl}/trip/${id}`)
    .then((res) => {
       if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return res.json();
    })
    .then((items) => {
      console.log(items);
        document.getElementById("TripName").innerHTML =
          `Packing List for Trip: ${items[0].tripName}`;
    })
    .catch((err) => {
      console.error("Error fetching packing list:", err);

    });
}
function fetchPackingList(id) {
  fetch(`${apiUrl}/packingList/${id}`)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return res.json();
    })
    .then((items) => renderPackingList(items))
    .catch((err) => {
      console.error("Error fetching packing list:", err);
      document.getElementById("itemsTableBody").innerHTML =
        `<tr><td colspan="2">Failed to load packing list.</td></tr>`;
    });
}

function renderPackingList(items) {
  const tableBody = document.getElementById("itemsTableBody");
  tableBody.innerHTML = "";

    if (!items || items.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="2">No items in packing list.</td></tr>';
    return;
  }

  items.forEach(item => {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>${item.id}</td>
      <td>${item.customName || (item.template ? item.template.name : "")}</td>
      <td><button onclick="deleteItem('${item.id}')">Delete</button></td>
    `;

    tableBody.appendChild(row);
  });
}

function deleteItem(itemId) {
  if (!confirm("Are you sure you want to delete this item?")) return;

  fetch(`${apiUrl}/packingList/${itemId}`, {
    method: "DELETE",
    headers: { "Authorization": `Bearer ${token}` }
  })
    .then(res => {
      if (!res.ok) throw new Error("Failed to delete item");
      fetchPackingList(tripId); // Refresh table after deletion
    })
    .catch(err => console.error("Error deleting item:", err));
}

    document.getElementById("addItemButton").onclick = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const tripId = urlParams.get("tripId");
      if (!tripId) return alert("No trip selected");
      window.location.href = `addItemToPackingList.html?tripId=${tripId}`;
    };
