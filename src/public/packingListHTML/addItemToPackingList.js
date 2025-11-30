const apiUrl = "http://localhost:3000";
const urlParams = new URLSearchParams(window.location.search);
const tripId = urlParams.get("tripId");

const token = localStorage.getItem("token"); // <-- GET TOKEN

window.onload = () => {
  if (!tripId) return alert("No trip selected");

  if (!token) return alert("You must log in first");

  fetchCatalog();
};

// Fetch catalog items
function fetchCatalog() {
  fetch(`${apiUrl}/packingItemTemplate`, {
    headers: {
      "Authorization": `Bearer ${token}` // <-- SEND TOKEN
    }
  })
    .then(res => res.json())
    .then(items => {
      const catalogList = document.getElementById("catalogList");

      if (!items || items.length === 0) {
        document.getElementById("noCatalogMsg").style.display = "block";
        return;
      }

      items.forEach(item => {
        const li = document.createElement("li");
        li.textContent = item.name;

        const addBtn = document.createElement("button");
        addBtn.textContent = "Add to Trip";
        addBtn.onclick = () => addItemToTrip(item.id, null);

        li.appendChild(addBtn);
        catalogList.appendChild(li);
      });
    })
    .catch(err => {
      console.error("Error fetching catalog:", err);
      document.getElementById("noCatalogMsg").style.display = "block";
    });
}

// Add item to trip
function addItemToTrip(templateId = null, customName = null) {
  fetch(`${apiUrl}/packingList`, {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}` // <-- SEND TOKEN
    },
    body: JSON.stringify({
      tripId: tripId,
      templateId,
      customName
    })
  })
  .then(res => res.json())
  .then(data => {
    alert("Item added!");
    window.location.href = `packingList.html?tripId=${tripId}`;
  })
  .catch(err => console.error("Error adding item:", err));
}

// Handle custom item form submission
document.getElementById("addItemForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("customName").value.trim();
  if (!name) return alert("Enter item name");
  addItemToTrip(null, name);
});
