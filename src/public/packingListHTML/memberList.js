const apiUrl = "http://localhost:3000";
const urlParams = new URLSearchParams(window.location.search);
const tripId = urlParams.get("tripId");
const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user"));
console.log(user.id); // ✅ works

let allMembers = [];

window.onload = () => {
  if (!tripId) return alert("No tripId found");

  fetchMembers();
  document.getElementById("searchInput").addEventListener("input", filterMembers);
};

function fetchMembers() {
  fetch(`${apiUrl}/trip/${tripId}/members`, {
    headers: { "Authorization": `Bearer ${token}` }
  })
    .then(res => res.json())
    .then(data => {
      allMembers = data;
      renderMembers(data);
    })
    .catch(err => console.error("Error fetching members:", err));
}

function renderMembers(members) {
  const tableBody = document.getElementById("membersTableBody");
  tableBody.innerHTML = "";

  if (members.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="2">No members found</td></tr>`;
    return;
  }

  members.forEach(member => {
    console.log(member);
    const userId = member.user.id;         // always use related user.id
    const email = member.user.email;

    const isSelf = (userId === user.id);
    console.log("userId:", userId);
    console.log("currentUserId:", user.id);
    console.log("isSelf:", isSelf);

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${email}</td>
      <td>
        ${
          isSelf
            ? `<button disabled>You</button>`
            : `<button onclick="removeMember('${userId}')">Remove</button>`
        }
      </td>
    `;
    tableBody.appendChild(row);
  });
}


function filterMembers() {
  const query = document.getElementById("searchInput").value.toLowerCase();
  const filtered = allMembers.filter(m => m.email.toLowerCase().includes(query));
  renderMembers(filtered);
}

function addMember() {
  const email = document.getElementById("addMemberEmail").value.trim();

  if (!email) return alert("Enter an email");

  fetch(`${apiUrl}/trip/${tripId}/members`, {
    method: "POST",
    headers: { 
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email })
  })
    .then(res => {
      if (!res.ok) throw new Error("Failed to add member");
      return res.json();
    })
    .then(() => {
      fetchMembers();
      document.getElementById("addMemberEmail").value = "";
    })
    .catch(err => console.error("Error adding member:", err));
}

function removeMember(userId) {
  if (!confirm("Remove this member?")) return;

  fetch(`${apiUrl}/trip/${tripId}/members/${userId}`, {
    method: "DELETE",
    headers: { "Authorization": `Bearer ${token}` }
  })
    .then(res => {
      if (!res.ok) throw new Error("Failed to remove member");
      fetchMembers();
    })
    .catch(err => console.error("Error removing member:", err));
}
