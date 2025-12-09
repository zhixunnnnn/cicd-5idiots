const apiUrl = "http://localhost:3000";

// Read tripId from URL
const urlParams = new URLSearchParams(window.location.search);
const tripId = urlParams.get("tripId");

// ❌ REMOVE token — HTTP-only cookie cannot be read anyway
// let token = localStorage.getItem("token") || cookieStore.get("token")?.value;

// store items for searching
let packingItems = [];

window.onload = () => {
  if (!tripId) {
    console.error("Invalid or missing tripId in URL");
    document.getElementById("itemsTableBody").innerHTML =
      '<tr><td colspan="2">Invalid trip selected.</td></tr>';
    return;
  }

  fetchTripInformation(tripId);
  fetchPackingList(tripId);

  // 🔍 activate search box
  document.getElementById("searchInput").addEventListener("input", filterPackingList);
};

function fetchTripInformation(id) {
  fetch(`${apiUrl}/trip/${id}`, {
    method: "GET",
    credentials: "include"
  })
    .then(res => {
       if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return res.json();
    })
    .then(items => {
      document.getElementById("TripName").innerHTML =
          `Packing List for Trip: ${items[0].tripName}`;
    })
    .catch(err => {
      console.error("Error fetching trip:", err);
    });
}

function fetchPackingList(id) {
  fetch(`${apiUrl}/packingList/${id}`, {
    method: "GET",
    credentials: "include"
  })
    .then(res => {
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return res.json();
    })
    .then(items => {
      packingItems = items; // store globally
      renderPackingList(items);
    })
    .catch(err => {
      console.error("Error fetching packing list:", err);
      document.getElementById("itemsTableBody").innerHTML =
        `<tr><td colspan="3">Failed to load packing list.</td></tr>`;
    });
}

function renderPackingList(items) {
  const tableBody = document.getElementById("itemsTableBody");
  tableBody.innerHTML = "";

  if (!items || items.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="4">No items in packing list.</td></tr>';
    return;
  }

  items.forEach(item => {
    const row = document.createElement("tr");
    const itemName = item.customName || (item.template ? item.template.name : "");

    row.setAttribute("id", `row-${item.id}`);

    row.innerHTML = `
      <td>${item.id}</td>
      <td id="name-${item.id}">${itemName}</td>

      <td>
        <input 
          type="checkbox" 
          ${item.isChecked ? "checked" : ""}
          onchange="toggleCheck('${item.id}', this.checked)"
        >
      </td>

      <td>
        ${item.customName ? `<button onclick="editItem('${item.id}')">Edit</button>` : ``}
        <button onclick="deleteItem('${item.id}')">Delete</button>
      </td>
    `;

    tableBody.appendChild(row);
  });
}

// 🔍 Filter items when typing
function filterPackingList() {
  const query = document.getElementById("searchInput").value.toLowerCase();

  const filtered = packingItems.filter(item =>
    (item.customName || (item.template ? item.template.name : ""))
      .toLowerCase()
      .includes(query)
  );

  renderPackingList(filtered);
}

function deleteItem(itemId) {
  if (!confirm("Are you sure you want to delete this item?")) return;

  fetch(`${apiUrl}/packingList/${itemId}`, {
    method: "DELETE",
    credentials: "include" // ✅ send cookies
  })
    .then(res => {
      if (!res.ok) throw new Error("Failed to delete item");
      fetchPackingList(tripId); // Refresh table
    })
    .catch(err => console.error("Error deleting item:", err));
}

function saveItem(itemId) {
  const newName = document.getElementById(`edit-${itemId}`).value.trim();
  if (!newName) return alert("Name cannot be empty");

  fetch(`${apiUrl}/packingList/${itemId}`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ customName: newName })
  })
    .then(res => {
      if (!res.ok) throw new Error("Failed to update item");
      fetchPackingList(tripId);
    })
    .catch(err => console.error("Error updating item:", err));
}

function editItem(itemId) {
  const nameCell = document.getElementById(`name-${itemId}`);
  const originalName = nameCell.textContent;

  nameCell.innerHTML = `
    <input type="text" id="edit-${itemId}" value="${originalName}" style="width: 150px;">
  `;

  const row = document.getElementById(`row-${itemId}`);
  row.children[2].innerHTML = `
    <button onclick="saveItem('${itemId}')">Save</button>
    <button onclick="cancelEdit('${itemId}', '${originalName}')">Cancel</button>
  `;
}

document.getElementById("addItemButton").onclick = () => {
  window.location.href = `addItemToPackingList.html?tripId=${tripId}`;
};

function cancelEdit(itemId, originalName) {
  const nameCell = document.getElementById(`name-${itemId}`);
  nameCell.textContent = originalName;

  const row = document.getElementById(`row-${itemId}`);
  row.children[2].innerHTML = `
    <button onclick="editItem('${itemId}')">Edit</button>
    <button onclick="deleteItem('${itemId}')">Delete</button>
  `;
}

function toggleCheck(itemId, isChecked) {
  fetch(`${apiUrl}/packingList/${itemId}`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ isChecked })
  })
  .then(res => {
    if (!res.ok) throw new Error("Failed to update checkbox");
  })
  .catch(err => console.error("Error updating isChecked:", err));
}
