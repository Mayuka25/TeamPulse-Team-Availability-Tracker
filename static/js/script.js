// ==========================================
// TEAMPULSE — TEAM AVAILABILITY DASHBOARD
// ==========================================

const API = "";

// DOM ELEMENTS
const membersGrid = document.getElementById("membersGrid");
const totalMembers = document.getElementById("totalMembers");
const availableMembers = document.getElementById("availableMembers");
const unavailableMembers = document.getElementById("unavailableMembers");
const departmentCount = document.getElementById("departmentCount");

const searchInput = document.getElementById("searchInput");
const departmentFilter = document.getElementById("departmentFilter");
const statusFilter = document.getElementById("statusFilter");
const refreshBtn = document.getElementById("refreshBtn");

const memberModal = document.getElementById("memberModal");
const memberForm = document.getElementById("memberForm");
const memberId = document.getElementById("memberId");
const modalTitle = document.getElementById("modalTitle");
const modalDescription = document.getElementById("modalDescription");
const saveMemberBtn = document.getElementById("saveMemberBtn");

const deleteModal = document.getElementById("deleteModal");
const deleteMemberName = document.getElementById("deleteMemberName");

const activityList = document.getElementById("activityList");

let members = [];
let deleteTargetId = null;
let searchTimer = null;
let toastTimer = null;


// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
    setCurrentDate();
    loadDashboard();
    setupEventListeners();
});

function setCurrentDate() {
    const dateElement = document.getElementById("topbarDate");

    if (dateElement) {
        dateElement.textContent = new Date().toLocaleDateString(
            "en-US",
            {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric"
            }
        );
    }
}


// ==========================================
// EVENT LISTENERS
// ==========================================

function setupEventListeners() {

    // Search
    searchInput.addEventListener("input", () => {
        clearTimeout(searchTimer);

        searchTimer = setTimeout(() => {
            loadMembers();
        }, 300);
    });

    // Filters
    departmentFilter.addEventListener("change", loadMembers);
    statusFilter.addEventListener("change", loadMembers);

    // Refresh
    refreshBtn.addEventListener("click", loadDashboard);

    // Add member
    document.getElementById("addMemberBtn")?.addEventListener(
        "click",
        openAddModal
    );

    // Close modal
    document.getElementById("closeModal").addEventListener(
        "click",
        closeMemberModal
    );

    document.getElementById("cancelModal").addEventListener(
        "click",
        closeMemberModal
    );

    // Form submit
    memberForm.addEventListener("submit", saveMember);

    // Delete modal
    document.getElementById("cancelDelete").addEventListener(
        "click",
        closeDeleteModal
    );

    document.getElementById("confirmDelete").addEventListener(
        "click",
        deleteMember
    );

    // Click outside modal
    memberModal.addEventListener("click", (event) => {
        if (event.target === memberModal) {
            closeMemberModal();
        }
    });

    deleteModal.addEventListener("click", (event) => {
        if (event.target === deleteModal) {
            closeDeleteModal();
        }
    });

    // Escape key
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeMemberModal();
            closeDeleteModal();
        }
    });

    // Member card actions
    membersGrid.addEventListener("click", handleMemberActions);

    // Navigation
    document.querySelectorAll(".nav-item").forEach(link => {
        link.addEventListener("click", function () {
            document.querySelectorAll(".nav-item").forEach(item => {
                item.classList.remove("active");
            });

            this.classList.add("active");
        });
    });
}


// ==========================================
// DASHBOARD DATA
// ==========================================

async function loadDashboard() {
    refreshBtn.disabled = true;

    try {
        await Promise.all([
            loadMembers(),
            loadStats(),
            loadActivity()
        ]);
    } catch (error) {
        console.error("Dashboard loading error:", error);
        showToast("Unable to load dashboard data", "error");
    } finally {
        refreshBtn.disabled = false;
    }
}


// ==========================================
// FETCH MEMBERS
// ==========================================

async function loadMembers() {
    try {
        membersGrid.innerHTML = `
            <div class="loading-state">
                <div class="loader"></div>
                <p>Loading team members...</p>
            </div>
        `;

        const params = new URLSearchParams();

        const search = searchInput.value.trim();
        const department = departmentFilter.value;
        const status = statusFilter.value;

        if (search) params.append("search", search);
        if (department) params.append("department", department);
        if (status) params.append("status", status);

        const response = await fetch(
            `${API}/api/members?${params.toString()}`
        );

        if (!response.ok) {
            throw new Error("Failed to fetch members");
        }

        const data = await response.json();

        members = Array.isArray(data) ? data : data.members || [];

        renderMembers();

        const countElement = document.getElementById("memberCount");

        if (countElement) {
            countElement.textContent =
                `${members.length} MEMBERS`;
        }

    } catch (error) {
        console.error(error);

        membersGrid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">⚠</div>
                <h3>Unable to load members</h3>
                <p>Please check your server connection and try again.</p>
            </div>
        `;
    }
}


// ==========================================
// RENDER MEMBERS
// ==========================================

function renderMembers() {

    if (!members.length) {
        membersGrid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">◎</div>
                <h3>No team members found</h3>
                <p>Try changing your search or filters.</p>
            </div>
        `;
        return;
    }

    membersGrid.innerHTML = members.map((member, index) => {

        const isAvailable = Boolean(Number(member.availability));

        const initials = member.name
            .split(" ")
            .map(part => part.charAt(0))
            .slice(0, 2)
            .join("")
            .toUpperCase();

        const avatarClass = `avatar-${index % 6}`;

        return `
            <article class="member-card">

                <div class="member-top">

                    <div class="member-avatar ${avatarClass}">
                        ${escapeHTML(initials)}
                    </div>

                    <div class="member-info">
                        <h3>${escapeHTML(member.name)}</h3>
                        <p>${escapeHTML(member.role)}</p>
                    </div>

                    <button
                        class="more-button"
                        type="button"
                        aria-label="Member actions"
                    >•••</button>

                </div>

                <p class="member-email">
                    ✉ ${escapeHTML(member.email)}
                </p>

                <div class="member-bottom">

                    <span class="department-tag">
                        ${escapeHTML(member.department)}
                    </span>

                    <div class="status-control">

                        <span class="status-text ${
                            isAvailable
                                ? "is-available"
                                : "is-unavailable"
                        }">
                            ${isAvailable ? "Available" : "Unavailable"}
                        </span>

                        <button
                            class="toggle-switch ${
                                isAvailable ? "available" : "unavailable"
                            }"
                            data-action="toggle"
                            data-id="${member.id}"
                            type="button"
                            aria-label="Toggle availability"
                            aria-pressed="${isAvailable}"
                        ></button>

                    </div>

                </div>

                <div class="card-actions">

                    <button
                        class="card-action"
                        data-action="edit"
                        data-id="${member.id}"
                        type="button"
                    >
                        ✎ Edit
                    </button>

                    <button
                        class="card-action delete"
                        data-action="delete"
                        data-id="${member.id}"
                        type="button"
                    >
                        ♲ Delete
                    </button>

                </div>

            </article>
        `;
    }).join("");
}


// ==========================================
// AVAILABILITY TOGGLE
// ==========================================

async function toggleAvailability(id, button) {

    const member = members.find(item => Number(item.id) === Number(id));

    if (!member) return;

    const currentStatus = Boolean(Number(member.availability));
    const newStatus = !currentStatus;

    button.disabled = true;

    try {

        const response = await fetch(
            `${API}/api/members/${id}/availability`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    availability: newStatus
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Availability update failed");
        }

        showToast(
            `${member.name} is now ${
                newStatus ? "Available" : "Unavailable"
            }`
        );

        // Fetch updated database values
        await Promise.all([
            loadMembers(),
            loadStats(),
            loadActivity()
        ]);

    } catch (error) {
        console.error(error);
        showToast(error.message || "Could not update availability", "error");
        button.disabled = false;
    }
}


// ==========================================
// STATISTICS
// ==========================================

async function loadStats() {

    try {

        const response = await fetch(`${API}/api/stats`);

        if (!response.ok) {
            throw new Error("Stats request failed");
        }

        const stats = await response.json();

        totalMembers.textContent = stats.total ?? 0;
        availableMembers.textContent = stats.available ?? 0;
        unavailableMembers.textContent = stats.unavailable ?? 0;
        departmentCount.textContent = stats.departments ?? 0;

        const total = Number(stats.total) || 0;
        const available = Number(stats.available) || 0;
        const unavailable = Number(stats.unavailable) || 0;

        const percentage = total > 0
            ? Math.round((available / total) * 100)
            : 0;

        document.getElementById(
            "availabilityPercentage"
        ).textContent = `${percentage}%`;

        document.getElementById(
            "overviewAvailable"
        ).textContent = available;

        document.getElementById(
            "overviewUnavailable"
        ).textContent = unavailable;

        const ring = document.getElementById("availabilityRing");

        ring.style.background = `
            conic-gradient(
                var(--green) 0% ${percentage}%,
                #eef0ec ${percentage}% 100%
            )
        `;

    } catch (error) {
        console.error("Stats error:", error);
    }
}


// ==========================================
// ACTIVITY LOG
// ==========================================

async function loadActivity() {

    try {

        const response = await fetch(`${API}/api/activity`);

        if (!response.ok) {
            throw new Error("Activity request failed");
        }

        const data = await response.json();

        const activities = Array.isArray(data)
            ? data
            : data.activities || [];

        renderActivity(activities);

    } catch (error) {
        console.error("Activity error:", error);

        activityList.innerHTML = `
            <div class="activity-empty">
                Unable to load activity history.
            </div>
        `;
    }
}


function renderActivity(activities) {

    if (!activities.length) {
        activityList.innerHTML = `
            <div class="activity-empty">
                No recent activity yet.
            </div>
        `;
        return;
    }

    activityList.innerHTML = activities.map(activity => {

        const action = String(activity.action || "");
        const isAvailable = action.toLowerCase().includes("available")
            && !action.toLowerCase().includes("unavailable");

        const icon = isAvailable ? "↑" : "↓";

        return `
            <div class="activity-item">

                <div class="activity-icon">
                    ${icon}
                </div>

                <div class="activity-content">

                    <strong>${escapeHTML(activity.member_name)}</strong>

                    <p>${escapeHTML(action)}</p>

                </div>

                <span class="activity-time">
                    ${formatDate(activity.timestamp)}
                </span>

            </div>
        `;

    }).join("");
}


// ==========================================
// ADD MEMBER
// ==========================================

function openAddModal() {

    memberForm.reset();

    memberId.value = "";

    modalTitle.textContent = "Add Team Member";

    modalDescription.textContent =
        "Add a new member to your workspace.";

    saveMemberBtn.textContent = "Add Member";

    memberModal.classList.remove("hidden");
}


function closeMemberModal() {
    memberModal.classList.add("hidden");
}


async function saveMember(event) {

    event.preventDefault();

    const id = memberId.value;

    const memberData = {
        name: document.getElementById("memberName").value.trim(),
        role: document.getElementById("memberRole").value.trim(),
        email: document.getElementById("memberEmail").value.trim(),
        department: document.getElementById("memberDepartment").value
    };

    if (!memberData.name || !memberData.role ||
        !memberData.email || !memberData.department) {

        showToast("Please complete all fields", "error");
        return;
    }

    const isEditing = Boolean(id);

    const url = isEditing
        ? `${API}/api/members/${id}`
        : `${API}/api/members`;

    const method = isEditing ? "PUT" : "POST";

    saveMemberBtn.disabled = true;
    saveMemberBtn.textContent = "Saving...";

    try {

        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(memberData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to save member");
        }

        closeMemberModal();

        showToast(
            isEditing
                ? "Team member updated successfully"
                : "New team member added successfully"
        );

        await loadDashboard();

    } catch (error) {
        console.error(error);
        showToast(error.message || "Something went wrong", "error");

    } finally {
        saveMemberBtn.disabled = false;
        saveMemberBtn.textContent = isEditing ? "Save Changes" : "Add Member";
    }
}


// ==========================================
// EDIT MEMBER
// ==========================================

function editMember(id) {

    const member = members.find(
        item => Number(item.id) === Number(id)
    );

    if (!member) return;

    memberId.value = member.id;

    document.getElementById("memberName").value = member.name;
    document.getElementById("memberRole").value = member.role;
    document.getElementById("memberEmail").value = member.email;
    document.getElementById("memberDepartment").value = member.department;

    modalTitle.textContent = "Edit Team Member";

    modalDescription.textContent =
        "Update this member's information.";

    saveMemberBtn.textContent = "Save Changes";

    memberModal.classList.remove("hidden");
}


// ==========================================
// DELETE MEMBER
// ==========================================

function openDeleteModal(id) {

    const member = members.find(
        item => Number(item.id) === Number(id)
    );

    if (!member) return;

    deleteTargetId = id;

    deleteMemberName.textContent = member.name;

    deleteModal.classList.remove("hidden");
}


function closeDeleteModal() {
    deleteModal.classList.add("hidden");
    deleteTargetId = null;
}


async function deleteMember() {

    if (!deleteTargetId) return;

    const button = document.getElementById("confirmDelete");

    button.disabled = true;
    button.textContent = "Deleting...";

    try {

        const response = await fetch(
            `${API}/api/members/${deleteTargetId}`,
            {
                method: "DELETE"
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Delete failed");
        }

        closeDeleteModal();

        showToast("Team member deleted successfully");

        await loadDashboard();

    } catch (error) {
        console.error(error);
        showToast(error.message || "Unable to delete member", "error");

    } finally {
        button.disabled = false;
        button.textContent = "Delete Member";
    }
}


// ==========================================
// MEMBER CARD ACTION HANDLER
// ==========================================

function handleMemberActions(event) {

    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (action === "toggle") {
        toggleAvailability(id, button);
    }

    if (action === "edit") {
        editMember(id);
    }

    if (action === "delete") {
        openDeleteModal(id);
    }
}


// ==========================================
// TOAST NOTIFICATIONS
// ==========================================

function showToast(message, type = "success") {

    const toast = document.getElementById("toast");
    const toastIcon = document.getElementById("toastIcon");
    const toastMessage = document.getElementById("toastMessage");

    toastMessage.textContent = message;

    toastIcon.textContent = type === "error" ? "✕" : "✓";
    toastIcon.style.color = type === "error"
        ? "#ff8585"
        : "#76d6a7";

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}


// ==========================================
// UTILITY FUNCTIONS
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


function formatDate(value) {

    if (!value) return "Recently";

    const date = new Date(value.replace(" ", "T"));

    if (isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
    });
}