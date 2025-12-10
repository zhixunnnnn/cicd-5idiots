/**
 * Admin Dashboard JavaScript
 * Handles user management, analytics, and dashboard functionality
 * Follows SOLID principles: Single Responsibility for each function/class
 */

// ============================================================================
// CONSTANTS
// ============================================================================

const API_BASE = "/api/admin";
const USERS_ENDPOINT = `${API_BASE}/users`;
const STATS_ENDPOINT = `${API_BASE}/stats`;
const ANALYTICS_ENDPOINT = `${API_BASE}/analytics`;

// ============================================================================
// STATE MANAGEMENT
// ============================================================================

const AdminState = {
  currentPage: 1,
  pageLimit: 20,
  totalPages: 1,
  totalUsers: 0,
  filters: {
    search: "",
    role: "",
    dateRange: "",
  },
  sort: {
    column: "createdAt",
    direction: "desc",
  },
  users: [],
  selectedUsers: new Set(),
  charts: {},
  refreshInterval: null,
  autoRefreshEnabled: true,
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Formats date to readable string
 */
function formatDate(dateString) {
  if (!dateString) return "N/A";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Formats date to relative time (e.g., "2 days ago")
 */
function formatRelativeTime(dateString) {
  if (!dateString) return "N/A";
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  return formatDate(dateString);
}

/**
 * Gets initials from name
 */
function getInitials(name) {
  if (!name) return "U";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

/**
 * Shows message to user
 */
function showMessage(message, type = "success") {
  // Use messageManager if available, otherwise console
  if (window.MessageManager) {
    window.MessageManager.show(message, type);
  } else {
    console.log(`[${type.toUpperCase()}] ${message}`);
    alert(message);
  }
}

/**
 * Gets auth token from storage
 */
function getAuthToken() {
  return localStorage.getItem("token") || sessionStorage.getItem("token");
}

/**
 * Makes authenticated API request
 */
async function apiRequest(url, options = {}) {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      window.location.href = "/auth";
      throw new Error("Unauthorized");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Request failed: ${response.status}`);
  }

  return response.json();
}

// ============================================================================
// USER MANAGEMENT
// ============================================================================

/**
 * Fetches users from API with current filters and pagination
 */
async function fetchUsers() {
  try {
    const params = new URLSearchParams({
      page: AdminState.currentPage.toString(),
      limit: AdminState.pageLimit.toString(),
    });

    if (AdminState.filters.search) {
      params.append("search", AdminState.filters.search);
    }
    if (AdminState.filters.role) {
      params.append("role", AdminState.filters.role);
    }
    if (AdminState.filters.dateRange) {
      const dateRange = AdminState.filters.dateRange;
      if (dateRange === "7d") {
        const date = new Date();
        date.setDate(date.getDate() - 7);
        params.append("dateFrom", date.toISOString());
      } else if (dateRange === "30d") {
        const date = new Date();
        date.setDate(date.getDate() - 30);
        params.append("dateFrom", date.toISOString());
      } else if (dateRange === "90d") {
        const date = new Date();
        date.setDate(date.getDate() - 90);
        params.append("dateFrom", date.toISOString());
      }
    }

    // Add sort parameters
    if (AdminState.sort.column) {
      params.append("sortBy", AdminState.sort.column);
      params.append("sortOrder", AdminState.sort.direction);
    }

    const data = await apiRequest(`${USERS_ENDPOINT}?${params.toString()}`);

    // API returns: { users: [...], pagination: { page, limit, total, totalPages } }
    AdminState.users = data.users || [];
    AdminState.totalUsers = data.pagination?.total || 0;
    AdminState.totalPages = data.pagination?.totalPages || 1;
    AdminState.currentPage = data.pagination?.page || 1;

    renderUsersTable();
    updatePagination();
    renderFilterPills();
  } catch (error) {
    console.error("Error fetching users:", error);
    showMessage("Failed to load users: " + error.message, "error");
    renderUsersTableError();
  }
}

/**
 * Renders users table with new design
 */
function renderUsersTable() {
  const container = document.getElementById("usersTableBody");
  if (!container) return;

  if (AdminState.users.length === 0) {
  container.innerHTML = `
    <div style="display: flex; width: 100%; border-bottom: 1px solid var(--border); padding: 3rem 0;">
      <div style="width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem;">
        <i data-lucide="users" style="width: 3rem; height: 3rem; color: var(--muted);"></i>
        <p style="color: var(--muted); font-size: 0.875rem;">No users found</p>
      </div>
    </div>
  `;
    if (window.lucide?.createIcons) window.lucide.createIcons();
    return;
  }

  container.innerHTML = AdminState.users
    .map(
      (user) => `
    <div class="notion-table-view-row" data-user-id="${user.id}">
      <!-- Checkbox Column (Sticky) -->
      <div class="notion-table-view-checkbox-column" style="width: 40px; min-width: 40px;">
        <div class="notion-table-view-checkbox-wrapper" style="display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; padding: 0 12px;">
          <div class="notion-table-view-checkbox-input ${AdminState.selectedUsers.has(user.id) ? "checked" : ""}" data-user-id="${user.id}" onclick="event.stopPropagation(); toggleUserSelection('${user.id}')" style="cursor: pointer;">
            <input type="checkbox" ${AdminState.selectedUsers.has(user.id) ? "checked" : ""} style="position: absolute; opacity: 0; width: 16px; height: 16px; top: 0; left: 0; cursor: pointer; z-index: 10; margin: 0;">
            <div class="notion-table-view-checkbox-checkmark">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor">
                <path d="M4 8l2.5 2.5L12 5" stroke-linecap="round" stroke-linejoin="round"></path>
              </svg>
            </div>
          </div>
        </div>
      </div>

      <!-- Name Cell -->
      <div class="notion-table-view-cell" style="width: 200px;">
        <div class="notion-table-view-cell-content">
          <div class="notion-table-view-cell-inner" role="button" tabindex="0">
            <div style="display: flex; align-items: flex-start; gap: 1px;">
              <div style="flex-shrink: 0;">
                <div class="user-avatar">
                  ${getInitials(user.name || user.email)}
                </div>
              </div>
              <div style="flex-grow: 1; min-width: 0px;">
                <span style="line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; font-weight: 500;">${escapeHtml(user.name || "Unknown")}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Email Cell -->
      <div class="notion-table-view-cell" style="width: 220px;">
        <div class="notion-table-view-cell-content">
          <div class="notion-table-view-cell-inner readonly">
            <span style="line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: inline; color: var(--muted);">${escapeHtml(user.email)}</span>
          </div>
        </div>
      </div>

      <!-- Role Cell -->
      <div class="notion-table-view-cell" style="width: 100px;">
        <div class="notion-table-view-cell-content">
          <div class="notion-table-view-cell-inner readonly" style="padding-top: 6px; padding-bottom: 6px;">
            <span class="role-badge ${user.userRole || "user"}">${escapeHtml(user.userRole || "user")}</span>
          </div>
        </div>
      </div>

      <!-- Joined Date Cell -->
      <div class="notion-table-view-cell" style="width: 140px;">
        <div class="notion-table-view-cell-content">
          <div class="notion-table-view-cell-inner readonly">
            <span style="line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: inline; color: var(--muted);">${formatDate(user.createdAt)}</span>
          </div>
        </div>
      </div>

      <!-- Status Cell -->
      <div class="notion-table-view-cell" style="width: 100px;">
        <div class="notion-table-view-cell-content">
          <div class="notion-table-view-cell-inner readonly" style="padding-top: 6px; padding-bottom: 6px;">
            <span class="status-badge active">Active</span>
          </div>
        </div>
      </div>

      <!-- Last Active Cell -->
      <div class="notion-table-view-cell" style="width: 120px;">
        <div class="notion-table-view-cell-content">
          <div class="notion-table-view-cell-inner readonly">
            <span style="line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: inline; color: var(--muted); font-size: 13px;">${formatRelativeTime(user.updatedAt || user.createdAt)}</span>
          </div>
        </div>
      </div>

      <!-- Trips Cell -->
      <div class="notion-table-view-cell" style="width: 80px;">
        <div class="notion-table-view-cell-content">
          <div class="notion-table-view-cell-inner readonly" style="display: flex; align-items: center; justify-content: center;">
            <span style="line-height: 1.5; color: var(--text); font-weight: 500;">${user._count?.tripsCreated || 0}</span>
          </div>
        </div>
      </div>

      <!-- Provider Cell -->
      <div class="notion-table-view-cell" style="width: 90px;">
        <div class="notion-table-view-cell-content">
          <div class="notion-table-view-cell-inner readonly" style="display: flex; align-items: center; justify-content: center; padding-top: 6px; padding-bottom: 6px;">
            <span class="role-badge" style="background: ${user.authProvider === "google" ? "rgba(66, 133, 244, 0.1)" : user.authProvider === "github" ? "rgba(36, 41, 47, 0.1)" : "rgba(139, 92, 246, 0.1)"}; color: ${user.authProvider === "google" ? "rgb(66, 133, 244)" : user.authProvider === "github" ? "rgb(36, 41, 47)" : "rgb(139, 92, 246)"}; text-transform: capitalize; font-size: 12px; padding: 2px 8px;">${escapeHtml(user.authProvider || "local")}</span>
          </div>
        </div>
      </div>

      <!-- Actions Cell -->
      <div class="notion-table-view-cell" style="flex-grow: 1; min-width: 120px;">
        <div class="notion-table-view-cell-content">
          <div class="notion-table-view-cell-inner readonly" style="display: flex; align-items: center; justify-content: center; gap: 0.25rem; padding-top: 8px; padding-bottom: 8px;">
            <button class="action-button edit" onclick="event.stopPropagation(); editUser('${user.id}')" title="Edit User" aria-label="Edit user">
              <i data-lucide="pencil" style="width: 14px; height: 14px;"></i>
            </button>
            <button class="action-button reset" onclick="event.stopPropagation(); resetUserPassword('${user.id}')" title="Reset Password" aria-label="Reset password">
              <i data-lucide="key" style="width: 14px; height: 14px;"></i>
            </button>
            <button class="action-button delete" onclick="event.stopPropagation(); deleteUser('${user.id}')" title="Delete User" aria-label="Delete user">
              <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  `
    )
    .join("");

  // Initialize Lucide icons
  if (window.lucide?.createIcons) {
    window.lucide.createIcons();
  }

  // Update select all checkbox and bulk actions bar
  updateSelectAllCheckbox();
  updateBulkActionsBar();

  // Render filter pills
  renderFilterPills();

  // Initialize pagination display
  updatePagination();

  // Update sort indicators
  updateSortIndicators();
}

/**
 * Renders error state for users table
 */
function renderUsersTableError() {
  const container = document.getElementById("usersTableBody");
  if (!container) return;

  container.innerHTML = `
    <div style="display: flex; width: 100%; border-bottom: 1px solid var(--border); padding: 3rem 0;">
      <div style="width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem;">
        <i data-lucide="alert-circle" style="width: 3rem; height: 3rem; color: #ef4444;"></i>
        <p style="color: var(--muted); font-size: 0.875rem;">Failed to load users</p>
        <button onclick="fetchUsers()" style="margin-top: 0.5rem; padding: 0.5rem 1rem; background: var(--navy); color: white; border-radius: 0.375rem; border: none; cursor: pointer; font-size: 0.875rem; transition: background 0.15s ease;" onmouseover="this.style.background='var(--navy-light)'" onmouseout="this.style.background='var(--navy)'">
          Retry
        </button>
      </div>
    </div>
  `;
  if (window.lucide?.createIcons) window.lucide.createIcons();
}

/**
 * Updates pagination UI
 */
function updatePagination() {
  const paginationStartEl = document.getElementById("paginationStart");
  const paginationEndEl = document.getElementById("paginationEnd");
  const paginationTotalEl = document.getElementById("paginationTotal");

  if (!paginationStartEl || !paginationEndEl || !paginationTotalEl) {
    return;
  }

  const start = AdminState.totalUsers === 0 ? 0 : (AdminState.currentPage - 1) * AdminState.pageLimit + 1;
  const end = Math.min(AdminState.currentPage * AdminState.pageLimit, AdminState.totalUsers);

  paginationStartEl.textContent = start;
  paginationEndEl.textContent = end;
  paginationTotalEl.textContent = AdminState.totalUsers;

  const prevBtn = document.getElementById("prevPageBtn");
  const nextBtn = document.getElementById("nextPageBtn");

  if (prevBtn) {
    prevBtn.disabled = AdminState.currentPage === 1;
    prevBtn.style.opacity = AdminState.currentPage === 1 ? "0.5" : "1";
    prevBtn.style.cursor = AdminState.currentPage === 1 ? "not-allowed" : "pointer";
  }
  if (nextBtn) {
    nextBtn.disabled = AdminState.currentPage >= AdminState.totalPages;
    nextBtn.style.opacity = AdminState.currentPage >= AdminState.totalPages ? "0.5" : "1";
    nextBtn.style.cursor = AdminState.currentPage >= AdminState.totalPages ? "not-allowed" : "pointer";
  }
}

/**
 * Toggles user selection (global function for onclick handler)
 */
window.toggleUserSelection = function toggleUserSelection(userId) {
  if (AdminState.selectedUsers.has(userId)) {
    AdminState.selectedUsers.delete(userId);
  } else {
    AdminState.selectedUsers.add(userId);
  }
  updateSelectAllCheckbox();
  updateBulkActionsBar();
  renderUsersTable();
}

/**
 * Toggles select all users (global function for onclick handler)
 */
window.toggleSelectAll = function toggleSelectAll() {
  const allSelected = AdminState.users.every((user) =>
    AdminState.selectedUsers.has(user.id)
  );

  if (allSelected) {
    // Deselect all
    AdminState.selectedUsers.clear();
  } else {
    // Select all visible users
    AdminState.users.forEach((user) => {
      AdminState.selectedUsers.add(user.id);
    });
  }

  updateSelectAllCheckbox();
  updateBulkActionsBar();
  renderUsersTable();
}

/**
 * Updates select all checkbox state
 */
function updateSelectAllCheckbox() {
  const checkbox = document.getElementById("selectAllCheckbox");
  const checkboxInput = document.getElementById("selectAllCheckboxInput");
  if (!checkbox || !checkboxInput) return;

  const allSelected =
    AdminState.users.length > 0 &&
    AdminState.users.every((user) => AdminState.selectedUsers.has(user.id));

  if (allSelected) {
    checkbox.classList.add("checked");
    checkboxInput.checked = true;
  } else {
    checkbox.classList.remove("checked");
    checkboxInput.checked = false;
  }
}

/**
 * Updates bulk actions bar visibility and count
 */
function updateBulkActionsBar() {
  const bar = document.getElementById("bulkActionsBar");
  const countSpan = document.getElementById("selectedCount");

  if (!bar || !countSpan) return;

  const count = AdminState.selectedUsers.size;

  if (count > 0) {
    bar.classList.remove("hidden");
    countSpan.textContent = `${count} ${count === 1 ? "user" : "users"} selected`;
    // Animate in - Notion style
    requestAnimationFrame(() => {
      bar.style.opacity = "1";
      bar.style.maxHeight = "100px";
      bar.style.transform = "translateY(0)";
      bar.style.marginTop = "1.5rem";
      bar.style.paddingTop = "12px";
    });
  } else {
    // Animate out immediately - no hanging
    bar.style.opacity = "0";
    bar.style.maxHeight = "0";
    bar.style.transform = "translateY(-12px)";
    bar.style.marginTop = "0";
    bar.style.paddingTop = "0";
    // Hide immediately after transition
    setTimeout(() => {
      bar.classList.add("hidden");
    }, 150); // Reduced from 300ms
  }
}

/**
 * Clears all selections
 */
function clearSelection() {
  AdminState.selectedUsers.clear();
  updateSelectAllCheckbox();
  updateBulkActionsBar();
  renderUsersTable();
}

/**
 * Bulk delete selected users
 */
async function bulkDeleteUsers() {
  const userIds = Array.from(AdminState.selectedUsers);
  if (userIds.length === 0) return;

  if (
    !confirm(
      `Are you sure you want to delete ${userIds.length} user(s)? This action cannot be undone.`
    )
  ) {
    return;
  }

  try {
    // Delete users in parallel
    await Promise.all(
      userIds.map((userId) =>
        apiRequest(`${USERS_ENDPOINT}/${userId}`, {
          method: "DELETE",
        })
      )
    );

    showMessage(
      `Successfully deleted ${userIds.length} user(s)`,
      "success"
    );
    clearSelection();
    fetchUsers();
  } catch (error) {
    console.error("Error bulk deleting users:", error);
    showMessage("Failed to delete some users: " + error.message, "error");
  }
}

/**
 * Bulk reset passwords for selected users
 */
async function bulkResetPasswords() {
  const userIds = Array.from(AdminState.selectedUsers);
  if (userIds.length === 0) return;

  try {
    // Reset passwords in parallel
    const results = await Promise.all(
      userIds.map((userId) =>
        apiRequest(`${USERS_ENDPOINT}/${userId}/reset-password`, {
          method: "POST",
        })
      )
    );

    // Show results
    const passwords = results.map((r) => r.temporaryPassword || "").join("\n");
    alert(
      `Temporary passwords for ${userIds.length} user(s):\n\n${passwords}\n\nPlease copy and share these securely.`
    );

    showMessage(
      `Successfully reset passwords for ${userIds.length} user(s)`,
      "success"
    );
    clearSelection();
  } catch (error) {
    console.error("Error bulk resetting passwords:", error);
    showMessage("Failed to reset some passwords: " + error.message, "error");
  }
}

/**
 * Escapes HTML to prevent XSS
 */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Handles user edit (global function for onclick handler)
 */
window.editUser = async function editUser(userId) {
  try {
    const userData = await apiRequest(`${USERS_ENDPOINT}/${userId}`);
    const user = userData.user;

    // Populate edit modal
    document.getElementById("editUserName").value = user.name || "";
    document.getElementById("editUserEmail").value = user.email || "";
    const userRole = user.userRole || "user";
    document.getElementById("editUserRole").value = userRole;

    // Update custom role selector
    const roleDropdown = document.getElementById("roleDropdown");
    const roleDropdownSelected = document.getElementById("roleDropdownSelected");
    if (roleDropdown && roleDropdownSelected) {
      // Update selected option
      roleDropdown.querySelectorAll(".custom-role-selector-option").forEach((opt) => {
        opt.classList.remove("selected");
        if (opt.dataset.role === userRole) {
          opt.classList.add("selected");
        }
      });

      // Update button display
      const selectedOption = roleDropdown.querySelector(`[data-role="${userRole}"]`);
      if (selectedOption) {
        const badge = selectedOption.querySelector(".role-selector-badge").cloneNode(true);
        roleDropdownSelected.innerHTML = "";
        roleDropdownSelected.appendChild(badge);
      }
    }

    // Store current userId
    document.getElementById("editUserForm").dataset.userId = userId;

    // Show modal with animation
    const modal = document.getElementById("editUserModal");
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    requestAnimationFrame(() => {
      modal.classList.add("show");
    });
  } catch (error) {
    console.error("Error fetching user:", error);
    showMessage("Failed to load user data: " + error.message, "error");
  }
}

// Store current delete operation userId
let currentDeleteUserId = null;

/**
 * Handles user deletion - opens custom modal (global function for onclick handler)
 */
window.deleteUser = async function deleteUser(userId) {
  const user = AdminState.users.find((u) => u.id === userId);
  if (!user) return;

  currentDeleteUserId = userId;
  document.getElementById("deleteUserName").textContent = user.name || user.email;
  const modal = document.getElementById("deleteUserModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  requestAnimationFrame(() => {
    modal.classList.add("show");
  });
  if (window.lucide?.createIcons) window.lucide.createIcons();
}

/**
 * Confirms and executes user deletion
 */
async function confirmDeleteUser() {
  if (!currentDeleteUserId) return;

  try {
    await apiRequest(`${USERS_ENDPOINT}/${currentDeleteUserId}`, {
      method: "DELETE",
    });

    showMessage("User deleted successfully", "success");
    closeDeleteUserModal();
    fetchUsers();
  } catch (error) {
    console.error("Error deleting user:", error);
    showMessage("Failed to delete user: " + error.message, "error");
  }
}

/**
 * Closes delete user modal
 */
function closeDeleteUserModal() {
  currentDeleteUserId = null;
  const modal = document.getElementById("deleteUserModal");
  modal.classList.remove("show");
  setTimeout(() => {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }, 250);
}

/**
 * Handles password reset - opens modal directly (global function for onclick handler)
 */
window.resetUserPassword = async function resetUserPassword(userId) {
  try {
    const data = await apiRequest(`${USERS_ENDPOINT}/${userId}/reset-password`, {
      method: "POST",
    });

    // Show password in modal with animation
    document.getElementById("resetPasswordUserEmail").textContent = data.email || "user";
    document.getElementById("temporaryPasswordDisplay").value = data.temporaryPassword || "";
    const modal = document.getElementById("resetPasswordModal");
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    requestAnimationFrame(() => {
      modal.classList.add("show");
    });
    if (window.lucide?.createIcons) window.lucide.createIcons();
  } catch (error) {
    console.error("Error resetting password:", error);
    showMessage("Failed to reset password: " + error.message, "error");
  }
}

/**
 * Closes reset password modal
 */
function closeResetPasswordModal() {
  const modal = document.getElementById("resetPasswordModal");
  modal.classList.remove("show");
  setTimeout(() => {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }, 250);
}

// ============================================================================
// STATS DASHBOARD
// ============================================================================

/**
 * Fetches and displays dashboard stats with smooth animations
 */
async function fetchStats() {
  try {
    const data = await apiRequest(STATS_ENDPOINT);
    const stats = data.stats || {};

    // Animate stat updates with counting effect
    animateStatUpdate("statTotalUsers", stats.totalUsers || 0);
    animateStatUpdate("statActiveUsers", stats.activeUsersLast30Days || 0);
    animateStatUpdate("statTotalTrips", stats.totalTrips || 0);
    animateStatUpdate("statQuizCompletions", stats.quizCompletions || 0);

    // Update platform stats
    updatePlatformStats(stats);

    // Also fetch and display recent users
    fetchRecentUsers();

    // Check system health
    checkSystemHealth();
  } catch (error) {
    console.error("Error fetching stats:", error);
    showMessage("Failed to load statistics", "error");
  }
}

/**
 * Fetches and displays recent users on the overview tab - Notion Style
 */
async function fetchRecentUsers() {
  try {
    // Fetch first 5 users sorted by creation date
    const data = await apiRequest(`${USERS_ENDPOINT}?page=1&limit=5&sortBy=createdAt&sortOrder=desc`);
    const users = data.users || [];

    const container = document.getElementById("recentUsersContainer");
    if (!container) return;

    if (users.length === 0) {
      container.innerHTML = `
        <div class="flex items-center justify-center py-12">
          <p style="font-size: 14px; color: #9CA3AF;">No users registered yet</p>
        </div>
      `;
      return;
    }

    container.innerHTML = users.map(user => `
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 12px; border-radius: 6px; transition: all 150ms; cursor: pointer; border: 1px solid transparent;" onmouseenter="this.style.background='rgba(0, 0, 0, 0.02)'; this.style.borderColor='rgba(0, 0, 0, 0.06)';" onmouseleave="this.style.background='transparent'; this.style.borderColor='transparent';">
        <div style="display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0;">
          <div style="width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(135deg, #1e3a5f 0%, #2d5a8f 100%); display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 14px; flex-shrink: 0;">
            ${getInitials(user.name || user.email)}
          </div>
          <div style="flex: 1; min-width: 0;">
            <p style="font-weight: 500; font-size: 14px; color: #111827; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(user.name || "Unknown")}</p>
            <p style="font-size: 13px; color: #6B7280; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(user.email)}</p>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 12px; flex-shrink: 0;">
          <span style="font-size: 12px; padding: 4px 10px; border-radius: 12px; font-weight: 500; background: ${user.userRole === 'admin' ? 'rgba(139, 92, 246, 0.1)' : 'rgba(59, 130, 246, 0.1)'}; color: ${user.userRole === 'admin' ? '#8B5CF6' : '#3B82F6'};">
            ${escapeHtml(user.userRole || 'user')}
          </span>
          <span style="font-size: 12px; color: #9CA3AF; white-space: nowrap;">${formatRelativeTime(user.createdAt)}</span>
        </div>
      </div>
    `).join('');
  } catch (error) {
    console.error("Error fetching recent users:", error);
    const container = document.getElementById("recentUsersContainer");
    if (container) {
      container.innerHTML = `
        <div class="flex items-center justify-center py-12">
          <p style="font-size: 14px; color: #9CA3AF;">Failed to load recent users</p>
        </div>
      `;
    }
  }
}

/**
 * Animates stat number updates with counting effect
 */
function animateStatUpdate(elementId, targetValue) {
  const element = document.getElementById(elementId);
  if (!element) return;

  const currentValue = parseInt(element.textContent) || 0;

  // If values are the same, no need to animate
  if (currentValue === targetValue) return;

  const duration = 600; // Animation duration in ms
  const steps = 20; // Number of steps in animation
  const stepDuration = duration / steps;
  const increment = (targetValue - currentValue) / steps;

  let currentStep = 0;

  const interval = setInterval(() => {
    currentStep++;

    if (currentStep >= steps) {
      element.textContent = targetValue;
      clearInterval(interval);
    } else {
      const newValue = Math.round(currentValue + (increment * currentStep));
      element.textContent = newValue;
    }
  }, stepDuration);
}

/**
 * Updates platform stats in the sidebar
 */
function updatePlatformStats(stats) {
  // Calculate average trips per user
  const avgTrips = stats.totalUsers > 0
    ? (stats.totalTrips / stats.totalUsers).toFixed(1)
    : 0;

  // Animate updates
  const avgTripsEl = document.getElementById("statAvgTrips");
  if (avgTripsEl) avgTripsEl.textContent = avgTrips;

  // Get new users today (this would need to be added to the stats endpoint)
  const newTodayEl = document.getElementById("statNewToday");
  if (newTodayEl) newTodayEl.textContent = stats.newUsersToday || 0;

  // Total personas
  const totalPersonasEl = document.getElementById("statTotalPersonas");
  if (totalPersonasEl) totalPersonasEl.textContent = stats.totalPersonas || 0;
}

/**
 * Checks system health and updates status indicators
 */
async function checkSystemHealth() {
  const statusItems = [
    { id: 'Database', endpoint: STATS_ENDPOINT },
    { id: 'API', endpoint: STATS_ENDPOINT },
    { id: 'Auth', endpoint: '/api/auth/check' }
  ];

  for (const item of statusItems) {
    const dotEl = document.getElementById(`status${item.id}`);
    const textEl = document.getElementById(`status${item.id}Text`);

    if (!dotEl || !textEl) continue;

    try {
      // For Database and API, we'll just check if stats endpoint works
      if (item.id === 'Database' || item.id === 'API') {
        const response = await fetch(item.endpoint, {
          headers: {
            'Authorization': `Bearer ${getAuthToken()}`
          }
        });

        if (response.ok) {
          setSystemStatus(dotEl, textEl, 'operational');
        } else {
          setSystemStatus(dotEl, textEl, 'degraded');
        }
      } else {
        // For Auth, check if token is valid
        const token = getAuthToken();
        if (token) {
          setSystemStatus(dotEl, textEl, 'operational');
        } else {
          setSystemStatus(dotEl, textEl, 'down');
        }
      }
    } catch (error) {
      setSystemStatus(dotEl, textEl, 'down');
    }
  }
}

/**
 * Helper to set system status indicator
 */
function setSystemStatus(dotEl, textEl, status) {
  const statuses = {
    operational: {
      color: '#10B981',
      text: 'Operational',
      shadow: 'rgba(16, 185, 129, 0.12)'
    },
    degraded: {
      color: '#F59E0B',
      text: 'Degraded',
      shadow: 'rgba(245, 158, 11, 0.12)'
    },
    down: {
      color: '#EF4444',
      text: 'Down',
      shadow: 'rgba(239, 68, 68, 0.12)'
    }
  };

  const config = statuses[status] || statuses.down;
  dotEl.style.background = config.color;
  dotEl.style.boxShadow = `0 0 0 3px ${config.shadow}`;
  textEl.textContent = config.text;
  textEl.style.color = config.color;
}

// ============================================================================
// ANALYTICS & CHARTS
// ============================================================================

/**
 * Fetches analytics data and renders charts
 */
async function fetchAnalytics(dateRange = "30d") {
  try {
    console.log("[Analytics] Fetching analytics data for date range:", dateRange);
    const data = await apiRequest(`${ANALYTICS_ENDPOINT}?dateRange=${dateRange}`);
    console.log("[Analytics] Received data:", data);

    renderUserGrowthChart(data.userGrowth || []);
    renderTripCreationChart(data.tripCreation || []);
    renderActiveUsersChart(data.activeUsers || []);
    renderPersonaDistributionChart(data.personaDistribution || []);
    renderAnalyticsSummary(data.summary || {}, data.roleDistribution || []);

    console.log("[Analytics] Charts rendered successfully");
  } catch (error) {
    console.error("[Analytics] Error fetching analytics:", error);
    showMessage("Failed to load analytics data", "error");
  }
}

/**
 * Renders user growth chart
 */
function renderUserGrowthChart(data) {
  console.log("[Chart] renderUserGrowthChart called with data:", data);
  const canvas = document.getElementById("userGrowthChart");
  console.log("[Chart] Canvas found:", !!canvas, "Chart.js available:", !!window.Chart);

  if (!canvas) {
    console.error("[Chart] Canvas element 'userGrowthChart' not found!");
    return;
  }

  if (!window.Chart) {
    console.error("[Chart] Chart.js not loaded!");
    return;
  }

  const ctx = canvas.getContext("2d");
  if (AdminState.charts.userGrowth) {
    AdminState.charts.userGrowth.destroy();
  }

  // Show empty state if no data
  if (!data || !data.labels || data.labels.length === 0) {
    console.log("[Chart] No data to display, showing empty state");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "14px Inter";
    ctx.fillStyle = "var(--muted)";
    ctx.textAlign = "center";
    ctx.fillText("No user growth data available", canvas.width / 2, canvas.height / 2);
    return;
  }

  console.log("[Chart] Creating chart with labels:", data.labels, "data:", data.data);

  AdminState.charts.userGrowth = new Chart(ctx, {
    type: "line",
    data: {
      labels: data.labels || [],
      datasets: [
        {
          label: "New Users",
          data: data.data || [],
          borderColor: "rgb(30, 58, 95)",
          backgroundColor: "rgba(30, 58, 95, 0.1)",
          tension: 0.4,
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
        },
      },
    },
  });
}

/**
 * Renders trip creation chart
 */
function renderTripCreationChart(data) {
  const canvas = document.getElementById("tripCreationChart");
  if (!canvas || !window.Chart) return;

  const ctx = canvas.getContext("2d");
  if (AdminState.charts.tripCreation) {
    AdminState.charts.tripCreation.destroy();
  }

  // Show empty state if no data
  if (!data || !data.labels || data.labels.length === 0) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "14px Inter";
    ctx.fillStyle = "var(--muted)";
    ctx.textAlign = "center";
    ctx.fillText("No trip data available", canvas.width / 2, canvas.height / 2);
    return;
  }

  AdminState.charts.tripCreation = new Chart(ctx, {
    type: "bar",
    data: {
      labels: data.labels || [],
      datasets: [
        {
          label: "Trips Created",
          data: data.data || [],
          backgroundColor: "rgba(30, 58, 95, 0.8)",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
        },
      },
    },
  });
}

/**
 * Renders active users chart
 */
function renderActiveUsersChart(data) {
  const canvas = document.getElementById("activeUsersChart");
  if (!canvas || !window.Chart) return;

  const ctx = canvas.getContext("2d");
  if (AdminState.charts.activeUsers) {
    AdminState.charts.activeUsers.destroy();
  }

  // Show empty state if no data
  if (!data || !data.labels || data.labels.length === 0) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "14px Inter";
    ctx.fillStyle = "var(--muted)";
    ctx.textAlign = "center";
    ctx.fillText("No active user data available", canvas.width / 2, canvas.height / 2);
    return;
  }

  AdminState.charts.activeUsers = new Chart(ctx, {
    type: "line",
    data: {
      labels: data.labels || [],
      datasets: [
        {
          label: "Active Users",
          data: data.data || [],
          borderColor: "rgb(16, 185, 129)",
          backgroundColor: "rgba(16, 185, 129, 0.1)",
          tension: 0.4,
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
        },
      },
    },
  });
}

/**
 * Renders persona distribution chart
 */
function renderPersonaDistributionChart(data) {
  const canvas = document.getElementById("personaDistributionChart");
  if (!canvas || !window.Chart) return;

  const ctx = canvas.getContext("2d");
  if (AdminState.charts.personaDistribution) {
    AdminState.charts.personaDistribution.destroy();
  }

  // Show empty state if no data
  if (!data || data.length === 0) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "14px Inter";
    ctx.fillStyle = "var(--muted)";
    ctx.textAlign = "center";
    ctx.fillText("No persona data available", canvas.width / 2, canvas.height / 2);
    return;
  }

  AdminState.charts.personaDistribution = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: data.map((d) => d.name || d.archetype) || [],
      datasets: [
        {
          data: data.map((d) => d.count) || [],
          backgroundColor: [
            "rgba(30, 58, 95, 0.8)",
            "rgba(139, 92, 246, 0.8)",
            "rgba(251, 191, 36, 0.8)",
            "rgba(16, 185, 129, 0.8)",
            "rgba(236, 72, 153, 0.8)",
            "rgba(59, 130, 246, 0.8)",
            "rgba(249, 115, 22, 0.8)",
            "rgba(168, 85, 247, 0.8)",
          ],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
        },
      },
    },
  });
}

/**
 * Renders analytics summary statistics
 */
function renderAnalyticsSummary(summary, roleDistribution) {
  const summaryContainer = document.getElementById("analyticsSummary");
  if (!summaryContainer) return;

  const {
    totalUsers = 0,
    totalTrips = 0,
    totalPersonas = 0,
    quizCompletionRate = 0,
  } = summary;

  // Calculate role breakdown
  // roleDistribution is an object like { user: 10, admin: 2, premium: 5 }
  let roleBreakdown = "";
  if (roleDistribution && typeof roleDistribution === "object") {
    roleBreakdown = Object.entries(roleDistribution).map(([role, count]) => {
      const percentage = totalUsers > 0 ? ((count / totalUsers) * 100).toFixed(1) : 0;
      return `${role}: ${count} (${percentage}%)`;
    }).join(" • ");
  }

  summaryContainer.innerHTML = `
    <div class="border border-[var(--border)] rounded-lg p-5 bg-[var(--canvas)] hover:border-[var(--navy)] transition-colors duration-300">
      <div class="flex items-start justify-between mb-3">
        <div class="flex items-center gap-2">
          <div class="h-8 w-8 rounded-sm bg-[var(--navy)] flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--sheet)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <p class="text-[0.6875rem] uppercase tracking-[0.3em] text-[var(--muted)] font-semibold">Users</p>
        </div>
      </div>
      <p class="text-3xl font-semibold mb-2 text-[var(--ink)]">${totalUsers.toLocaleString()}</p>
      <p class="text-xs text-[var(--muted)] leading-relaxed">${roleBreakdown || "No role data"}</p>
    </div>

    <div class="border border-[var(--border)] rounded-lg p-5 bg-[var(--canvas)] hover:border-[var(--navy)] transition-colors duration-300">
      <div class="flex items-start justify-between mb-3">
        <div class="flex items-center gap-2">
          <div class="h-8 w-8 rounded-sm bg-[var(--navy)] flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--sheet)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
          </div>
          <p class="text-[0.6875rem] uppercase tracking-[0.3em] text-[var(--muted)] font-semibold">Trips</p>
        </div>
      </div>
      <p class="text-3xl font-semibold mb-2 text-[var(--ink)]">${totalTrips.toLocaleString()}</p>
      <p class="text-xs text-[var(--muted)] leading-relaxed">Total trips created</p>
    </div>

    <div class="border border-[var(--border)] rounded-lg p-5 bg-[var(--canvas)] hover:border-[var(--navy)] transition-colors duration-300">
      <div class="flex items-start justify-between mb-3">
        <div class="flex items-center gap-2">
          <div class="h-8 w-8 rounded-sm bg-[var(--navy)] flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--sheet)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>
          </div>
          <p class="text-[0.6875rem] uppercase tracking-[0.3em] text-[var(--muted)] font-semibold">Quiz Rate</p>
        </div>
      </div>
      <p class="text-3xl font-semibold mb-2 text-[var(--ink)]">${quizCompletionRate.toFixed(1)}%</p>
      <p class="text-xs text-[var(--muted)] leading-relaxed">${totalPersonas} personas available</p>
    </div>
  `;
}

// ============================================================================
// EVENT HANDLERS
// ============================================================================

/**
 * Escapes HTML to prevent XSS
 */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Renders active filter pills
 */
function renderFilterPills() {
  const container = document.getElementById("activeFiltersContainer");
  if (!container) return;

  const filters = [];
  
  if (AdminState.filters.search) {
    filters.push({
      type: "search",
      label: "Name",
      value: AdminState.filters.search,
      display: `Name: ${escapeHtml(AdminState.filters.search)}`,
    });
  }
  
  if (AdminState.filters.role) {
    const roleLabels = {
      "user": "User",
      "admin": "Admin",
      "premium": "Premium",
    };
    filters.push({
      type: "role",
      label: "Role",
      value: AdminState.filters.role,
      display: `Role: ${roleLabels[AdminState.filters.role] || AdminState.filters.role}`,
    });
  }
  
  if (AdminState.filters.dateRange) {
    const dateLabels = {
      "7d": "Last 7 days",
      "30d": "Last 30 days",
      "90d": "Last 90 days",
    };
    filters.push({
      type: "dateRange",
      label: "Date",
      value: AdminState.filters.dateRange,
      display: `Date: ${dateLabels[AdminState.filters.dateRange] || AdminState.filters.dateRange}`,
    });
  }

  container.innerHTML = filters
    .map(
      (filter) => `
      <div class="notion-filter-pill" data-filter-type="${filter.type}">
        <span style="max-width: 180px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${filter.display}</span>
        <span class="filter-remove" onclick="event.stopPropagation(); removeFilter('${filter.type}')" title="Remove filter" style="margin-left: 4px;">
          <svg viewBox="0 0 14 14" style="width: 12px; height: 12px; fill: currentColor; display: block;">
            <path d="M7 5.586l4.293-4.293a1 1 0 111.414 1.414L8.414 7l4.293 4.293a1 1 0 01-1.414 1.414L7 8.414l-4.293 4.293a1 1 0 01-1.414-1.414L5.586 7 1.293 2.707a1 1 0 011.414-1.414L7 5.586z"></path>
          </svg>
        </span>
      </div>
    `
    )
    .join("");

  if (window.lucide?.createIcons) window.lucide.createIcons();
}

/**
 * Removes a filter
 */
window.removeFilter = function removeFilter(filterType) {
  if (filterType === "search") {
    AdminState.filters.search = "";
    document.getElementById("userSearch").value = "";
  } else if (filterType === "role") {
    AdminState.filters.role = "";
    document.getElementById("userRoleFilter").value = "";
  } else if (filterType === "dateRange") {
    AdminState.filters.dateRange = "";
    document.getElementById("userDateFilter").value = "";
  }

  AdminState.currentPage = 1;
  renderFilterPills();
  fetchUsers();
};

/**
 * Handles column sorting
 */
window.handleColumnSort = function handleColumnSort(column) {
  // Toggle direction if clicking same column, otherwise default to ascending
  if (AdminState.sort.column === column) {
    AdminState.sort.direction = AdminState.sort.direction === "asc" ? "desc" : "asc";
  } else {
    AdminState.sort.column = column;
    AdminState.sort.direction = "asc";
  }

  // Reset to first page when sorting changes
  AdminState.currentPage = 1;

  // Update sort indicators in UI
  updateSortIndicators();

  // Fetch users with new sort
  fetchUsers();
};

/**
 * Updates sort indicator arrows in table headers with smooth animation
 */
function updateSortIndicators() {
  // Find the header cell for the current sort column
  const currentHeaderCell = document.querySelector(`[data-sort-column="${AdminState.sort.column}"]`);

  // Remove indicators from other columns with fade out
  document.querySelectorAll(".sort-indicator").forEach(el => {
    const parent = el.closest("[data-sort-column]");
    if (parent !== currentHeaderCell) {
      el.style.opacity = "0";
      el.style.transform = "scale(0.8)";
      setTimeout(() => el.remove(), 150);
    }
  });

  if (!currentHeaderCell) return;

  const contentDiv = currentHeaderCell.querySelector(".notion-table-view-header-cell-content");
  if (!contentDiv) return;

  // Check if indicator already exists for this column
  let indicator = contentDiv.querySelector(".sort-indicator");

  if (indicator) {
    // Update existing indicator with rotation animation
    const svg = indicator.querySelector("svg");
    if (svg) {
      // Always use the up arrow, just rotate it
      const path = svg.querySelector("path");
      if (path) {
        path.setAttribute("d", "M7 3l4 4H3l4-4z");
      }

      // Set absolute rotation based on direction
      svg.style.transition = "transform 300ms cubic-bezier(0.4, 0, 0.2, 1)";

      // Force a reflow to ensure the transition happens
      void svg.offsetWidth;

      // Set the rotation - asc is 0deg (up), desc is 180deg (down)
      if (AdminState.sort.direction === "asc") {
        svg.style.transform = "rotate(0deg)";
      } else {
        svg.style.transform = "rotate(180deg)";
      }
    }
  } else {
    // Create new indicator - always start with up arrow
    indicator = document.createElement("div");
    indicator.className = "sort-indicator";
    indicator.style.cssText = "display: flex; align-items: center; margin-left: 4px; opacity: 0; transform: scale(0.8); transition: opacity 200ms ease-out, transform 200ms ease-out;";

    // Always use the same arrow SVG, we'll rotate it via transform
    const initialRotation = AdminState.sort.direction === "desc" ? "rotate(180deg)" : "rotate(0deg)";
    const arrow = `<svg viewBox="0 0 14 14" style="width: 12px; height: 12px; fill: var(--navy); display: block; transition: transform 300ms cubic-bezier(0.4, 0, 0.2, 1); transform: ${initialRotation};"><path d="M7 3l4 4H3l4-4z"></path></svg>`;

    indicator.innerHTML = arrow;
    contentDiv.appendChild(indicator);

    // Trigger fade-in animation
    requestAnimationFrame(() => {
      indicator.style.opacity = "1";
      indicator.style.transform = "scale(1)";
    });
  }
}

/**
 * Handles filter application
 */
function handleApplyFilters() {
  AdminState.filters.search = document.getElementById("userSearch").value.trim();
  AdminState.filters.role = document.getElementById("userRoleFilter").value;
  AdminState.filters.dateRange = document.getElementById("userDateFilter").value;
  AdminState.currentPage = 1;
  renderFilterPills();
  fetchUsers();
}

/**
 * Handles filter reset
 */
function handleResetFilters() {
  document.getElementById("userSearch").value = "";
  document.getElementById("userRoleFilter").value = "";
  document.getElementById("userDateFilter").value = "";
  AdminState.filters = {
    search: "",
    role: "",
    dateRange: "",
  };
  AdminState.currentPage = 1;
  renderFilterPills();
  fetchUsers();
}

/**
 * Handles pagination
 */
function handlePreviousPage() {
  if (AdminState.currentPage > 1) {
    AdminState.currentPage--;
    fetchUsers();
  }
}

function handleNextPage() {
  if (AdminState.currentPage < AdminState.totalPages) {
    AdminState.currentPage++;
    fetchUsers();
  }
}

/**
 * Handles edit user form submission
 */
async function handleEditUserSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const userId = form.dataset.userId;
  if (!userId) return;

  const updateData = {
    name: document.getElementById("editUserName").value.trim(),
    email: document.getElementById("editUserEmail").value.trim(),
    userRole: document.getElementById("editUserRole").value,
  };

  try {
    await apiRequest(`${USERS_ENDPOINT}/${userId}`, {
      method: "PUT",
      body: JSON.stringify(updateData),
    });

    showMessage("User updated successfully", "success");
    const modal = document.getElementById("editUserModal");
    modal.classList.remove("show");
    setTimeout(() => {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }, 250);
    clearSelection(); // Clear selections after update
    fetchUsers();
  } catch (error) {
    console.error("Error updating user:", error);
    showMessage("Failed to update user: " + error.message, "error");
  }
}

/**
 * Handles analytics date range change
 */
function handleAnalyticsDateRangeChange() {
  const dateRange = document.getElementById("analyticsDateRange").value;
  fetchAnalytics(dateRange);
}

/**
 * Starts auto-refresh for dashboard stats
 * Refreshes stats every 30 seconds when on the overview tab
 */
function startAutoRefresh() {
  // Clear any existing interval
  if (AdminState.refreshInterval) {
    clearInterval(AdminState.refreshInterval);
  }

  // Only start if auto-refresh is enabled
  if (!AdminState.autoRefreshEnabled) return;

  // Refresh every 30 seconds
  AdminState.refreshInterval = setInterval(() => {
    // Only refresh if user is on the overview tab
    const overviewTab = document.querySelector('[data-tab="overview"]');
    const isOverviewActive = overviewTab?.getAttribute('aria-selected') === 'true';

    if (isOverviewActive) {
      fetchStats();
    }
  }, 30000); // 30 seconds
}

/**
 * Stops auto-refresh
 */
function stopAutoRefresh() {
  if (AdminState.refreshInterval) {
    clearInterval(AdminState.refreshInterval);
    AdminState.refreshInterval = null;
  }
}

/**
 * Toggles auto-refresh on/off
 */
window.toggleAutoRefresh = function toggleAutoRefresh() {
  AdminState.autoRefreshEnabled = !AdminState.autoRefreshEnabled;

  if (AdminState.autoRefreshEnabled) {
    startAutoRefresh();
    showMessage("Auto-refresh enabled", "success");
  } else {
    stopAutoRefresh();
    showMessage("Auto-refresh disabled", "info");
  }

  // Update toggle button state if it exists
  updateAutoRefreshButton();
};

/**
 * Updates auto-refresh button visual state
 */
function updateAutoRefreshButton() {
  const button = document.getElementById("autoRefreshToggle");
  if (!button) return;

  if (AdminState.autoRefreshEnabled) {
    button.classList.add("active");
    button.setAttribute("title", "Auto-refresh enabled (click to disable)");
  } else {
    button.classList.remove("active");
    button.setAttribute("title", "Auto-refresh disabled (click to enable)");
  }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * Initializes custom role selector dropdown
 */
function initializeRoleSelector() {
  const button = document.getElementById("roleDropdownButton");
  const dropdown = document.getElementById("roleDropdown");
  const hiddenInput = document.getElementById("editUserRole");
  const selectedSpan = document.getElementById("roleDropdownSelected");

  if (!button || !dropdown || !hiddenInput || !selectedSpan) return;

  // Toggle dropdown
  button.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdown.classList.toggle("show");
  });

  // Close dropdown when clicking outside
  document.addEventListener("click", (e) => {
    if (!button.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.classList.remove("show");
    }
  });

  // Handle option selection
  dropdown.querySelectorAll(".custom-role-selector-option").forEach((option) => {
    option.addEventListener("click", (e) => {
      e.stopPropagation();
      const role = option.dataset.role;

      // Update hidden input
      hiddenInput.value = role;

      // Update selected display
      const badge = option.querySelector(".role-selector-badge").cloneNode(true);
      selectedSpan.innerHTML = "";
      selectedSpan.appendChild(badge);

      // Update selected state
      dropdown.querySelectorAll(".custom-role-selector-option").forEach((opt) => {
        opt.classList.remove("selected");
      });
      option.classList.add("selected");

      // Close dropdown
      dropdown.classList.remove("show");
    });
  });
}

/**
 * Initializes admin dashboard
 */
function initializeAdminDashboard() {
  // Initialize custom role selector
  initializeRoleSelector();

  // Load stats on overview tab
  fetchStats();

  // Start auto-refresh for stats
  startAutoRefresh();

  // Setup event listeners
  // Filters - now auto-apply on search
  const userSearchInput = document.getElementById("userSearch");
  if (userSearchInput) {
    let searchTimeout;
    userSearchInput.addEventListener("input", () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        handleApplyFilters();
      }, 300); // Debounce search
    });
  }

  document.getElementById("userRoleFilter")?.addEventListener("change", handleApplyFilters);
  document.getElementById("userDateFilter")?.addEventListener("change", handleApplyFilters);

  // Add Filter button - show/hide dropdown
  const addFilterBtn = document.getElementById("addFilterBtn");
  const filterDropdown = document.getElementById("filterDropdown");
  if (addFilterBtn && filterDropdown) {
    // Move dropdown to body to prevent any parent overflow clipping
    document.body.appendChild(filterDropdown);

    addFilterBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isHidden = filterDropdown.style.display === "none" || filterDropdown.style.display === "";

      if (isHidden) {
        // Calculate position based on button
        const rect = addFilterBtn.getBoundingClientRect();

        // Set position first
        filterDropdown.style.top = (rect.bottom + window.scrollY + 4) + "px";
        filterDropdown.style.left = (rect.left + window.scrollX) + "px";

        // Make visible
        filterDropdown.style.display = "block";
        filterDropdown.classList.remove("hidden");

        // Trigger fade-in animation
        requestAnimationFrame(() => {
          filterDropdown.style.opacity = "1";
          filterDropdown.style.transform = "translateY(0) scale(1)";
          filterDropdown.style.pointerEvents = "auto";
        });
      } else {
        filterDropdown.style.opacity = "0";
        filterDropdown.style.transform = "translateY(-4px) scale(0.98)";
        filterDropdown.style.pointerEvents = "none";
        setTimeout(() => {
          filterDropdown.style.display = "none";
          filterDropdown.classList.add("hidden");
        }, 200);
      }
      
      // Initialize Lucide icons in dropdown if not already done
      if (window.lucide?.createIcons && isHidden) {
        setTimeout(() => window.lucide.createIcons(), 0);
      }
    });

    // Close dropdown when clicking outside
    document.addEventListener("click", (e) => {
      if (!addFilterBtn.contains(e.target) && !filterDropdown.contains(e.target)) {
        filterDropdown.style.opacity = "0";
        filterDropdown.style.transform = "translateY(-4px) scale(0.98)";
        filterDropdown.style.pointerEvents = "none";
        setTimeout(() => {
          filterDropdown.style.display = "none";
          filterDropdown.classList.add("hidden");
        }, 200);
      }
    });

    // Filter dropdown items - handle filter selection
    filterDropdown.querySelectorAll(".filter-dropdown-item").forEach((item) => {
      item.addEventListener("click", (e) => {
        e.stopPropagation();
        const filterType = item.dataset.filterType;

        if (filterType === "role") {
          const roleValue = item.dataset.roleValue;
          document.getElementById("userRoleFilter").value = roleValue;
          AdminState.filters.role = roleValue;
        } else if (filterType === "dateRange") {
          const dateValue = item.dataset.dateValue;
          document.getElementById("userDateFilter").value = dateValue;
          AdminState.filters.dateRange = dateValue;
        }

        // Close dropdown with animation
        filterDropdown.style.opacity = "0";
        filterDropdown.style.transform = "translateY(-4px) scale(0.98)";
        filterDropdown.style.pointerEvents = "none";
        setTimeout(() => {
          filterDropdown.style.display = "none";
          filterDropdown.classList.add("hidden");
        }, 200);

        // Apply filters
        AdminState.currentPage = 1;
        renderFilterPills();
        fetchUsers();
      });
    });
  }
  
  document.getElementById("prevPageBtn")?.addEventListener("click", handlePreviousPage);
  document.getElementById("nextPageBtn")?.addEventListener("click", handleNextPage);
  
  // Edit User Modal
  document.getElementById("editUserForm")?.addEventListener("submit", handleEditUserSubmit);
  document.getElementById("cancelEditUser")?.addEventListener("click", () => {
    const modal = document.getElementById("editUserModal");
    modal.classList.remove("show");
    setTimeout(() => {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }, 250);
  });
  document.getElementById("closeEditUserModal")?.addEventListener("click", () => {
    const modal = document.getElementById("editUserModal");
    modal.classList.remove("show");
    setTimeout(() => {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }, 250);
  });

  // Delete User Modal
  document.getElementById("confirmDeleteUser")?.addEventListener("click", confirmDeleteUser);
  document.getElementById("cancelDeleteUser")?.addEventListener("click", closeDeleteUserModal);
  document.getElementById("closeDeleteUserModal")?.addEventListener("click", closeDeleteUserModal);

  // Reset Password Modal
  document.getElementById("closeResetPasswordModal")?.addEventListener("click", closeResetPasswordModal);
  document.getElementById("closeResetPasswordModalBtn")?.addEventListener("click", closeResetPasswordModal);

  // Copy password button
  document.getElementById("copyPassword")?.addEventListener("click", () => {
    const passwordInput = document.getElementById("temporaryPasswordDisplay");
    if (passwordInput && passwordInput.value) {
      navigator.clipboard.writeText(passwordInput.value).then(() => {
        showMessage("Password copied to clipboard", "success");
      });
    }
  });

  // Bulk Actions
  document.getElementById("bulkDeleteBtn")?.addEventListener("click", bulkDeleteUsers);
  document.getElementById("bulkResetPasswordBtn")?.addEventListener("click", bulkResetPasswords);
  document.getElementById("clearSelectionBtn")?.addEventListener("click", clearSelection);

  // Analytics
  document.getElementById("analyticsDateRange")?.addEventListener("change", handleAnalyticsDateRangeChange);
  document.getElementById("applyAnalyticsFilter")?.addEventListener("click", () => {
    const dateRange = document.getElementById("analyticsDateRange").value;
    fetchAnalytics(dateRange);
  });

  // Close modals on backdrop click
  document.getElementById("editUserModal")?.addEventListener("click", (e) => {
    if (e.target.id === "editUserModal") {
      const modal = e.target;
      modal.classList.remove("show");
      setTimeout(() => {
        modal.classList.add("hidden");
        modal.classList.remove("flex");
      }, 250);
    }
  });
  document.getElementById("deleteUserModal")?.addEventListener("click", (e) => {
    if (e.target.id === "deleteUserModal") {
      closeDeleteUserModal();
    }
  });
  document.getElementById("resetPasswordModal")?.addEventListener("click", (e) => {
    if (e.target.id === "resetPasswordModal") {
      closeResetPasswordModal();
    }
  });

  // Load users when users tab is shown - ALWAYS fetch to ensure fresh data
  const usersTabButton = document.querySelector('[data-tab="users"]');
  if (usersTabButton) {
    usersTabButton.addEventListener("click", () => {
      // Always fetch users to ensure count is up to date
      fetchUsers();
    });
  }

  // Check if users tab is active on load - REMOVED
  // The users tab starts inactive, so we shouldn't fetch on load
  // Users will be fetched when the tab is clicked

  // Load analytics when analytics tab is shown
  const analyticsTabButton = document.querySelector('[data-tab="analytics"]');
  console.log("[Init] Analytics tab button found:", !!analyticsTabButton);
  if (analyticsTabButton) {
    analyticsTabButton.addEventListener("click", () => {
      console.log("[Analytics] Tab button clicked!");
      const dateRange = document.getElementById("analyticsDateRange")?.value || "30d";
      fetchAnalytics(dateRange);
    });
  }

  // Check if analytics tab is already active on page load (e.g., after refresh)
  const analyticsTab = document.getElementById("analyticsTab");
  console.log("[Init] Analytics tab found:", !!analyticsTab, "Active:", analyticsTab?.classList.contains("active"));
  if (analyticsTab && analyticsTab.classList.contains("active")) {
    const dateRange = document.getElementById("analyticsDateRange")?.value || "30d";
    console.log("[Init] Analytics tab is active, fetching data...");
    fetchAnalytics(dateRange);
  }
}

// Initialize on DOM load
document.addEventListener("DOMContentLoaded", initializeAdminDashboard);

// Make functions globally available for onclick handlers
window.editUser = editUser;
window.deleteUser = deleteUser;
window.resetUserPassword = resetUserPassword;
window.toggleUserSelection = toggleUserSelection;
window.fetchUsers = fetchUsers;
