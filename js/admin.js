/**
 * =============================================================================
 * Mount Edge Hotel - Admin Dashboard
 * =============================================================================
 *
 * Handles all admin dashboard functionality including:
 *   - Login / Logout with session management
 *   - Overview statistics
 *   - Booking management (CRUD, filter, export)
 *   - Room management (status toggle, edit)
 *   - Guest management (extracted from bookings)
 *   - Revenue analytics
 *
 * Dependencies:
 *   - config.js  (CONFIG, STORAGE_KEYS)
 *   - main.js    (formatCurrency, formatDate, showToast, utility helpers)
 *
 * PRODUCTION NOTE:
 *   The simple username/password login used here is for demonstration only.
 *   In production, replace with Supabase Auth, Firebase Auth, or another
 *   secure identity provider that supports hashed passwords, OAuth, MFA, and
 *   proper session tokens.
 * =============================================================================
 */

// ---------------------------------------------------------------------------
// 1. STATE
// ---------------------------------------------------------------------------

/** Currently active sidebar section */
let activeSection = 'overview';

/** Cached data loaded once and refreshed on demand */
let allBookings = [];
let allRooms = [];

/** Current filter state for the bookings table */
let bookingFilters = {
    dateFrom: '',
    dateTo: '',
    status: 'all',
    roomType: 'all',
    search: ''
};

// ---------------------------------------------------------------------------
// 2. AUTHENTICATION
// ---------------------------------------------------------------------------

/**
 * Check whether the admin is already authenticated (page load).
 * If yes  -> show dashboard.
 * If no   -> show login form.
 */
function checkAuth() {
    const isAuthenticated = sessionStorage.getItem(STORAGE_KEYS.adminAuth);
    if (isAuthenticated === 'true') {
        showDashboard();
    } else {
        showLoginForm();
    }
}

/**
 * Handle the login form submission.
 * Validates credentials against CONFIG.admin.
 */
function handleLogin(e) {
    if (e) e.preventDefault();

    const usernameInput = document.getElementById('admin-username');
    const passwordInput = document.getElementById('admin-password');
    const errorEl = document.getElementById('login-error');

    if (!usernameInput || !passwordInput) return;

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    // Clear previous error
    if (errorEl) errorEl.textContent = '';

    // Validate against config credentials
    if (
        username === CONFIG.admin.username &&
        password === CONFIG.admin.password
    ) {
        // Store auth state in session
        sessionStorage.setItem(STORAGE_KEYS.adminAuth, 'true');
        showDashboard();
    } else {
        if (errorEl) {
            errorEl.textContent = 'Invalid username or password.';
        }
        // Clear password field
        passwordInput.value = '';
        passwordInput.focus();
    }
}

/**
 * Log the admin out, clear session, and return to login form.
 */
function handleLogout() {
    sessionStorage.removeItem(STORAGE_KEYS.adminAuth);
    showLoginForm();
}

/**
 * Show the login form and hide the dashboard.
 */
function showLoginForm() {
    const loginSection = document.getElementById('admin-login');
    const dashboardSection = document.getElementById('admin-dashboard');

    if (loginSection) loginSection.style.display = 'flex';
    if (dashboardSection) dashboardSection.style.display = 'none';
}

/**
 * Show the dashboard and hide the login form, then load data.
 */
function showDashboard() {
    const loginSection = document.getElementById('admin-login');
    const dashboardSection = document.getElementById('admin-dashboard');

    if (loginSection) loginSection.style.display = 'none';
    if (dashboardSection) dashboardSection.style.display = 'block';

    // Load data and render default section
    refreshData();
}

// ---------------------------------------------------------------------------
// 3. DATA LOADING
// ---------------------------------------------------------------------------

/**
 * Load all bookings. Tries Supabase first, falls back to localStorage.
 * @returns {Array} Array of booking objects.
 */
async function loadBookings() {
    // Try Supabase first
    if (typeof CONFIG !== 'undefined' && CONFIG.supabase && CONFIG.supabase.enabled && window.supabaseClient) {
        try {
            const { data, error } = await window.supabaseClient
                .from('bookings')
                .select('*')
                .order('created_at', { ascending: false });

            if (!error && data) {
                return data;
            }
        } catch (err) {
            console.warn('Supabase fetch failed, falling back to localStorage:', err);
        }
    }

    // Fallback: localStorage
    const stored = localStorage.getItem(STORAGE_KEYS.bookings);
    if (stored) {
        try {
            return JSON.parse(stored);
        } catch {
            console.warn('Failed to parse bookings from localStorage.');
            return [];
        }
    }
    return [];
}

/**
 * Load rooms data. Tries Supabase first, then localStorage, then fetch from
 * data/rooms.json.
 * @returns {Array} Array of room objects.
 */
async function loadRooms() {
    // Try Supabase first
    if (typeof CONFIG !== 'undefined' && CONFIG.supabase && CONFIG.supabase.enabled && window.supabaseClient) {
        try {
            const { data, error } = await window.supabaseClient
                .from('rooms')
                .select('*')
                .order('number', { ascending: true });

            if (!error && data) {
                return data;
            }
        } catch (err) {
            console.warn('Supabase rooms fetch failed:', err);
        }
    }

    // Try localStorage
    const storedRooms = localStorage.getItem(STORAGE_KEYS.rooms);
    if (storedRooms) {
        try {
            return JSON.parse(storedRooms);
        } catch {
            console.warn('Failed to parse rooms from localStorage.');
        }
    }

    // Fallback: fetch from static JSON
    try {
        const response = await fetch('data/rooms.json');
        if (response.ok) {
            const rooms = await response.json();
            // Cache in localStorage for future use
            localStorage.setItem(STORAGE_KEYS.rooms, JSON.stringify(rooms));
            return rooms;
        }
    } catch (err) {
        console.warn('Failed to fetch rooms.json:', err);
    }

    return [];
}

/**
 * Save bookings back to storage (Supabase or localStorage).
 */
async function saveBookings(bookings) {
    // Always persist to localStorage as a fallback / cache
    localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(bookings));

    // If Supabase is enabled we would upsert there too
    if (typeof CONFIG !== 'undefined' && CONFIG.supabase && CONFIG.supabase.enabled && window.supabaseClient) {
        try {
            const { error } = await window.supabaseClient
                .from('bookings')
                .upsert(bookings);
            if (error) console.warn('Supabase save error:', error);
        } catch (err) {
            console.warn('Supabase save failed:', err);
        }
    }
}

/**
 * Save rooms back to storage.
 */
async function saveRooms(rooms) {
    localStorage.setItem(STORAGE_KEYS.rooms, JSON.stringify(rooms));

    if (typeof CONFIG !== 'undefined' && CONFIG.supabase && CONFIG.supabase.enabled && window.supabaseClient) {
        try {
            const { error } = await window.supabaseClient
                .from('rooms')
                .upsert(rooms);
            if (error) console.warn('Supabase rooms save error:', error);
        } catch (err) {
            console.warn('Supabase rooms save failed:', err);
        }
    }
}

/**
 * Reload all data from storage and re-render the current section.
 */
async function refreshData() {
    allBookings = await loadBookings();
    allRooms = await loadRooms();
    renderDashboard();
}

// ---------------------------------------------------------------------------
// 4. STATISTICS / CALCULATIONS
// ---------------------------------------------------------------------------

/**
 * Compute all dashboard statistics from the bookings array.
 * @param {Array} bookings
 * @returns {Object} Stats object.
 */
function calculateStats(bookings) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const totalBookings = bookings.length;

    // Active bookings: status is confirmed AND checkout date >= today
    const activeBookings = bookings.filter(b => {
        const status = (b.status || '').toLowerCase();
        const checkout = new Date(b.checkOut || b.checkout || b.checkOutDate);
        return (status === 'confirmed' || status === 'checked-in') && checkout >= today;
    });

    // Confirmed bookings for revenue
    const confirmedBookings = bookings.filter(b => {
        const status = (b.status || '').toLowerCase();
        return status === 'confirmed' || status === 'checked-in' || status === 'checked-out';
    });

    // Total revenue from confirmed bookings
    const totalRevenue = confirmedBookings.reduce((sum, b) => {
        return sum + (parseFloat(b.totalAmount || b.total || 0));
    }, 0);

    // Available rooms
    const availableRooms = allRooms.filter(r => r.available !== false).length;
    const totalRooms = allRooms.length || 20; // default 20

    // Occupancy rate: rooms currently booked / total rooms
    const bookedRoomCount = totalRooms - availableRooms;
    const occupancyRate = totalRooms > 0 ? ((bookedRoomCount / totalRooms) * 100).toFixed(1) : 0;

    // Average booking value
    const avgBookingValue = confirmedBookings.length > 0
        ? totalRevenue / confirmedBookings.length
        : 0;

    // Average stay duration (nights)
    const durations = bookings
        .filter(b => b.checkIn && (b.checkOut || b.checkout || b.checkOutDate))
        .map(b => {
            const cin = new Date(b.checkIn || b.checkin || b.checkInDate);
            const cout = new Date(b.checkOut || b.checkout || b.checkOutDate);
            const diff = (cout - cin) / (1000 * 60 * 60 * 24);
            return diff > 0 ? diff : 0;
        });
    const avgStayDuration = durations.length > 0
        ? (durations.reduce((a, b) => a + b, 0) / durations.length).toFixed(1)
        : 0;

    // This month's revenue
    const thisMonth = today.getMonth();
    const thisYear = today.getFullYear();
    const thisMonthRevenue = confirmedBookings
        .filter(b => {
            const d = new Date(b.checkIn || b.checkin || b.checkInDate || b.createdAt);
            return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
        })
        .reduce((sum, b) => sum + parseFloat(b.totalAmount || b.total || 0), 0);

    // Revenue by room type
    const revenueByRoomType = { Single: 0, Double: 0, Triple: 0 };
    confirmedBookings.forEach(b => {
        const type = capitalizeFirst(b.roomType || 'single');
        if (revenueByRoomType.hasOwnProperty(type)) {
            revenueByRoomType[type] += parseFloat(b.totalAmount || b.total || 0);
        }
    });

    // Revenue by meal plan
    const revenueByMealPlan = { 'Room Only': 0, 'Half Board': 0, 'Full Board': 0 };
    confirmedBookings.forEach(b => {
        const plan = b.mealPlan || b.meal_plan || 'Room Only';
        // Normalise the key
        let key = 'Room Only';
        if (plan.toLowerCase().includes('half')) key = 'Half Board';
        else if (plan.toLowerCase().includes('full')) key = 'Full Board';
        revenueByMealPlan[key] += parseFloat(b.totalAmount || b.total || 0);
    });

    // Monthly revenue breakdown
    const monthlyRevenue = {};
    confirmedBookings.forEach(b => {
        const d = new Date(b.checkIn || b.checkin || b.checkInDate || b.createdAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        monthlyRevenue[key] = (monthlyRevenue[key] || 0) + parseFloat(b.totalAmount || b.total || 0);
    });

    return {
        totalBookings,
        activeBookings: activeBookings.length,
        availableRooms,
        totalRooms,
        totalRevenue,
        occupancyRate,
        avgBookingValue,
        avgStayDuration,
        thisMonthRevenue,
        revenueByRoomType,
        revenueByMealPlan,
        monthlyRevenue
    };
}

/**
 * Capitalise first letter of a string.
 */
function capitalizeFirst(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

// ---------------------------------------------------------------------------
// 5. RENDERING - MAIN DISPATCHER
// ---------------------------------------------------------------------------

/**
 * Main render function. Renders the content area based on the active section.
 */
function renderDashboard() {
    const content = document.getElementById('dashboard-content');
    if (!content) return;

    switch (activeSection) {
        case 'overview':
            renderOverview(content);
            break;
        case 'bookings':
            renderBookings(content);
            break;
        case 'rooms':
            renderRooms(content);
            break;
        case 'guests':
            renderGuests(content);
            break;
        case 'revenue':
            renderRevenue(content);
            break;
        default:
            renderOverview(content);
    }
}

/**
 * Switch the active sidebar section.
 * Updates the sidebar active state and re-renders the dashboard content.
 * @param {string} sectionName
 */
function switchSection(sectionName) {
    activeSection = sectionName;

    // Update sidebar active class
    const links = document.querySelectorAll('.sidebar-nav a, .sidebar-nav li');
    links.forEach(link => {
        link.classList.remove('active');
        if (link.dataset.section === sectionName) {
            link.classList.add('active');
        }
    });

    renderDashboard();
}

// ---------------------------------------------------------------------------
// 6. RENDERING - OVERVIEW
// ---------------------------------------------------------------------------

function renderOverview(container) {
    const stats = calculateStats(allBookings);
    const recentBookings = allBookings.slice(0, 10);

    container.innerHTML = `
        <div class="admin-section overview-section">
            <h2>Dashboard Overview</h2>

            <!-- Stats Cards -->
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-calendar-check"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${stats.totalBookings}</span>
                        <span class="stat-label">Total Bookings</span>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-clock"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${stats.activeBookings}</span>
                        <span class="stat-label">Active Bookings</span>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-door-open"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${stats.availableRooms} / ${stats.totalRooms}</span>
                        <span class="stat-label">Available Rooms</span>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-dollar-sign"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${formatAdminCurrency(stats.totalRevenue)}</span>
                        <span class="stat-label">Total Revenue</span>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-chart-pie"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${stats.occupancyRate}%</span>
                        <span class="stat-label">Occupancy Rate</span>
                    </div>
                </div>
            </div>

            <!-- Quick Actions -->
            <div class="quick-actions">
                <h3>Quick Actions</h3>
                <div class="action-buttons">
                    <button class="btn btn-primary" onclick="switchSection('bookings')">
                        <i class="fas fa-plus"></i> View / Add Bookings
                    </button>
                    <button class="btn btn-secondary" onclick="switchSection('rooms')">
                        <i class="fas fa-bed"></i> View All Rooms
                    </button>
                    <button class="btn btn-outline" onclick="refreshData()">
                        <i class="fas fa-sync-alt"></i> Refresh Data
                    </button>
                    <button class="btn btn-accent" onclick="populateSampleData()">
                        <i class="fas fa-database"></i> Populate Sample Data
                    </button>
                </div>
            </div>

            <!-- Recent Bookings Table -->
            <div class="recent-bookings">
                <h3>Recent Bookings</h3>
                ${recentBookings.length === 0
                    ? '<p class="empty-state">No bookings yet. Click "Populate Sample Data" to add demo bookings.</p>'
                    : `
                <div class="table-responsive">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Booking ID</th>
                                <th>Guest Name</th>
                                <th>Room</th>
                                <th>Check-in</th>
                                <th>Check-out</th>
                                <th>Amount</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${recentBookings.map(b => `
                                <tr>
                                    <td>${b.id || b.bookingId || '-'}</td>
                                    <td>${b.guestName || b.name || '-'}</td>
                                    <td>${capitalizeFirst(b.roomType || '')} ${b.roomNumber ? '#' + b.roomNumber : ''}</td>
                                    <td>${formatTableDate(b.checkIn || b.checkin || b.checkInDate)}</td>
                                    <td>${formatTableDate(b.checkOut || b.checkout || b.checkOutDate)}</td>
                                    <td>${formatAdminCurrency(b.totalAmount || b.total || 0)}</td>
                                    <td>${createStatusBadge(b.status)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>`
                }
            </div>
        </div>
    `;
}

// ---------------------------------------------------------------------------
// 7. RENDERING - BOOKINGS
// ---------------------------------------------------------------------------

function renderBookings(container) {
    const filtered = getFilteredBookings();

    container.innerHTML = `
        <div class="admin-section bookings-section">
            <div class="section-header">
                <h2>Bookings Management</h2>
                <div class="section-actions">
                    <button class="btn btn-primary btn-sm" onclick="exportBookingsCSV()">
                        <i class="fas fa-file-csv"></i> Export CSV
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="refreshData()">
                        <i class="fas fa-sync-alt"></i> Refresh
                    </button>
                </div>
            </div>

            <!-- Filters -->
            <div class="filters-bar">
                <div class="filter-group">
                    <label for="filter-date-from">From</label>
                    <input type="date" id="filter-date-from" value="${bookingFilters.dateFrom}" onchange="updateBookingFilter('dateFrom', this.value)">
                </div>
                <div class="filter-group">
                    <label for="filter-date-to">To</label>
                    <input type="date" id="filter-date-to" value="${bookingFilters.dateTo}" onchange="updateBookingFilter('dateTo', this.value)">
                </div>
                <div class="filter-group">
                    <label for="filter-status">Status</label>
                    <select id="filter-status" onchange="updateBookingFilter('status', this.value)">
                        <option value="all" ${bookingFilters.status === 'all' ? 'selected' : ''}>All</option>
                        <option value="confirmed" ${bookingFilters.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                        <option value="pending" ${bookingFilters.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="cancelled" ${bookingFilters.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                        <option value="checked-in" ${bookingFilters.status === 'checked-in' ? 'selected' : ''}>Checked-In</option>
                        <option value="checked-out" ${bookingFilters.status === 'checked-out' ? 'selected' : ''}>Checked-Out</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label for="filter-room-type">Room Type</label>
                    <select id="filter-room-type" onchange="updateBookingFilter('roomType', this.value)">
                        <option value="all" ${bookingFilters.roomType === 'all' ? 'selected' : ''}>All</option>
                        <option value="single" ${bookingFilters.roomType === 'single' ? 'selected' : ''}>Single</option>
                        <option value="double" ${bookingFilters.roomType === 'double' ? 'selected' : ''}>Double</option>
                        <option value="triple" ${bookingFilters.roomType === 'triple' ? 'selected' : ''}>Triple</option>
                    </select>
                </div>
                <div class="filter-group filter-search">
                    <label for="filter-search">Search</label>
                    <input type="text" id="filter-search" placeholder="Guest name or Booking ID"
                           value="${bookingFilters.search}"
                           oninput="updateBookingFilter('search', this.value)">
                </div>
                <div class="filter-group">
                    <button class="btn btn-outline btn-sm" onclick="resetBookingFilters()">Clear</button>
                </div>
            </div>

            <!-- Bookings Table -->
            ${filtered.length === 0
                ? '<p class="empty-state">No bookings match the current filters.</p>'
                : `
            <div class="table-responsive">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>Booking ID</th>
                            <th>Guest Name</th>
                            <th>Room Type / #</th>
                            <th>Check-in</th>
                            <th>Check-out</th>
                            <th>Meal Plan</th>
                            <th>Total Amount</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filtered.map(b => `
                        <tr>
                            <td>${b.id || b.bookingId || '-'}</td>
                            <td>${b.guestName || b.name || '-'}</td>
                            <td>${capitalizeFirst(b.roomType || '')} ${b.roomNumber ? '#' + b.roomNumber : ''}</td>
                            <td>${formatTableDate(b.checkIn || b.checkin || b.checkInDate)}</td>
                            <td>${formatTableDate(b.checkOut || b.checkout || b.checkOutDate)}</td>
                            <td>${b.mealPlan || b.meal_plan || 'Room Only'}</td>
                            <td>${formatAdminCurrency(b.totalAmount || b.total || 0)}</td>
                            <td>
                                <select class="status-select status-${(b.status || 'pending').toLowerCase()}"
                                        onchange="updateBookingStatus('${b.id || b.bookingId}', this.value)">
                                    <option value="confirmed" ${(b.status || '').toLowerCase() === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                                    <option value="pending" ${(b.status || '').toLowerCase() === 'pending' ? 'selected' : ''}>Pending</option>
                                    <option value="cancelled" ${(b.status || '').toLowerCase() === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                                    <option value="checked-in" ${(b.status || '').toLowerCase() === 'checked-in' ? 'selected' : ''}>Checked-In</option>
                                    <option value="checked-out" ${(b.status || '').toLowerCase() === 'checked-out' ? 'selected' : ''}>Checked-Out</option>
                                </select>
                            </td>
                            <td class="action-cell">
                                <button class="btn-icon" title="View Details" onclick="viewBookingDetails('${b.id || b.bookingId}')">
                                    <i class="fas fa-eye"></i>
                                </button>
                                <button class="btn-icon btn-icon-danger" title="Delete Booking" onclick="deleteBooking('${b.id || b.bookingId}')">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>`
            }
            <p class="result-count">${filtered.length} booking(s) found</p>
        </div>
    `;
}

/**
 * Apply current filters to allBookings and return the matching subset.
 */
function getFilteredBookings() {
    return allBookings.filter(b => {
        // Date range filter
        if (bookingFilters.dateFrom) {
            const checkin = new Date(b.checkIn || b.checkin || b.checkInDate);
            if (checkin < new Date(bookingFilters.dateFrom)) return false;
        }
        if (bookingFilters.dateTo) {
            const checkout = new Date(b.checkOut || b.checkout || b.checkOutDate);
            if (checkout > new Date(bookingFilters.dateTo + 'T23:59:59')) return false;
        }

        // Status filter
        if (bookingFilters.status !== 'all') {
            if ((b.status || '').toLowerCase() !== bookingFilters.status) return false;
        }

        // Room type filter
        if (bookingFilters.roomType !== 'all') {
            if ((b.roomType || '').toLowerCase() !== bookingFilters.roomType) return false;
        }

        // Search (guest name or booking ID)
        if (bookingFilters.search) {
            const term = bookingFilters.search.toLowerCase();
            const name = (b.guestName || b.name || '').toLowerCase();
            const id = (b.id || b.bookingId || '').toString().toLowerCase();
            if (!name.includes(term) && !id.includes(term)) return false;
        }

        return true;
    });
}

/**
 * Update a single booking filter and re-render bookings.
 */
function updateBookingFilter(key, value) {
    bookingFilters[key] = value;
    renderDashboard();
}

/**
 * Reset all booking filters.
 */
function resetBookingFilters() {
    bookingFilters = {
        dateFrom: '',
        dateTo: '',
        status: 'all',
        roomType: 'all',
        search: ''
    };
    renderDashboard();
}

/**
 * Update the status of a booking.
 * @param {string} bookingId
 * @param {string} newStatus
 */
async function updateBookingStatus(bookingId, newStatus) {
    const booking = allBookings.find(b => (b.id || b.bookingId) === bookingId);
    if (!booking) return;

    booking.status = newStatus;
    await saveBookings(allBookings);

    if (typeof showToast === 'function') {
        showToast(`Booking ${bookingId} status updated to ${capitalizeFirst(newStatus)}`, 'success');
    }

    // Re-render to update badges and stats
    renderDashboard();
}

/**
 * Open a modal with full booking details.
 * @param {string} bookingId
 */
function viewBookingDetails(bookingId) {
    const booking = allBookings.find(b => (b.id || b.bookingId) === bookingId);
    if (!booking) return;

    const checkin = booking.checkIn || booking.checkin || booking.checkInDate || '-';
    const checkout = booking.checkOut || booking.checkout || booking.checkOutDate || '-';
    const nights = (() => {
        const cin = new Date(checkin);
        const cout = new Date(checkout);
        const diff = Math.round((cout - cin) / (1000 * 60 * 60 * 24));
        return diff > 0 ? diff : '-';
    })();

    const modalHTML = `
        <div class="admin-modal-overlay" id="booking-detail-modal" onclick="closeModal(event)">
            <div class="admin-modal" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>Booking Details</h3>
                    <button class="btn-icon" onclick="closeModalById('booking-detail-modal')">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="detail-grid">
                        <div class="detail-item">
                            <span class="detail-label">Booking ID</span>
                            <span class="detail-value">${booking.id || booking.bookingId || '-'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Guest Name</span>
                            <span class="detail-value">${booking.guestName || booking.name || '-'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Email</span>
                            <span class="detail-value">${booking.email || '-'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Phone</span>
                            <span class="detail-value">${booking.phone || '-'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Nationality</span>
                            <span class="detail-value">${booking.nationality || '-'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Room Type</span>
                            <span class="detail-value">${capitalizeFirst(booking.roomType || '')}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Room Number</span>
                            <span class="detail-value">${booking.roomNumber || '-'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Check-in</span>
                            <span class="detail-value">${formatTableDate(checkin)}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Check-out</span>
                            <span class="detail-value">${formatTableDate(checkout)}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Nights</span>
                            <span class="detail-value">${nights}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Guests</span>
                            <span class="detail-value">${booking.guests || booking.numberOfGuests || '-'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Meal Plan</span>
                            <span class="detail-value">${booking.mealPlan || booking.meal_plan || 'Room Only'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Total Amount</span>
                            <span class="detail-value">${formatAdminCurrency(booking.totalAmount || booking.total || 0)}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Status</span>
                            <span class="detail-value">${createStatusBadge(booking.status)}</span>
                        </div>
                        ${booking.specialRequests ? `
                        <div class="detail-item detail-full-width">
                            <span class="detail-label">Special Requests</span>
                            <span class="detail-value">${booking.specialRequests}</span>
                        </div>` : ''}
                        ${booking.createdAt ? `
                        <div class="detail-item">
                            <span class="detail-label">Booked On</span>
                            <span class="detail-value">${formatTableDate(booking.createdAt)}</span>
                        </div>` : ''}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeModalById('booking-detail-modal')">Close</button>
                </div>
            </div>
        </div>
    `;

    // Append modal to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

/**
 * Delete a booking after confirmation.
 * @param {string} bookingId
 */
async function deleteBooking(bookingId) {
    if (!confirm(`Are you sure you want to delete booking ${bookingId}? This action cannot be undone.`)) {
        return;
    }

    allBookings = allBookings.filter(b => (b.id || b.bookingId) !== bookingId);
    await saveBookings(allBookings);

    if (typeof showToast === 'function') {
        showToast(`Booking ${bookingId} has been deleted.`, 'success');
    }

    renderDashboard();
}

/**
 * Export all (filtered) bookings as a CSV download.
 */
function exportBookingsCSV() {
    const filtered = getFilteredBookings();
    if (filtered.length === 0) {
        if (typeof showToast === 'function') {
            showToast('No bookings to export.', 'warning');
        }
        return;
    }

    const exportData = filtered.map(b => ({
        'Booking ID': b.id || b.bookingId || '',
        'Guest Name': b.guestName || b.name || '',
        'Email': b.email || '',
        'Phone': b.phone || '',
        'Nationality': b.nationality || '',
        'Room Type': capitalizeFirst(b.roomType || ''),
        'Room Number': b.roomNumber || '',
        'Check-in': b.checkIn || b.checkin || b.checkInDate || '',
        'Check-out': b.checkOut || b.checkout || b.checkOutDate || '',
        'Meal Plan': b.mealPlan || b.meal_plan || 'Room Only',
        'Total Amount': b.totalAmount || b.total || 0,
        'Status': capitalizeFirst(b.status || ''),
        'Special Requests': b.specialRequests || ''
    }));

    exportToCSV(exportData, 'mount-edge-bookings.csv');
}

// ---------------------------------------------------------------------------
// 8. RENDERING - ROOMS
// ---------------------------------------------------------------------------

function renderRooms(container) {
    container.innerHTML = `
        <div class="admin-section rooms-section">
            <div class="section-header">
                <h2>Room Management</h2>
                <div class="section-actions">
                    <button class="btn btn-outline btn-sm" onclick="refreshData()">
                        <i class="fas fa-sync-alt"></i> Refresh
                    </button>
                </div>
            </div>

            <!-- Room Status Overview Grid -->
            <div class="room-status-overview">
                <h3>Room Status Overview</h3>
                <div class="room-grid">
                    ${allRooms.length === 0
                        ? '<p class="empty-state">No rooms loaded. Make sure data/rooms.json exists or populate room data.</p>'
                        : allRooms.map(room => `
                        <div class="room-cell ${room.available !== false ? 'room-available' : 'room-booked'}"
                             onclick="toggleRoomAvailability('${room.number || room.roomNumber || room.id}')"
                             title="Room #${room.number || room.roomNumber || room.id} - ${capitalizeFirst(room.type || room.roomType || '')} - Click to toggle">
                            <span class="room-cell-number">${room.number || room.roomNumber || room.id}</span>
                            <span class="room-cell-type">${capitalizeFirst(room.type || room.roomType || '')}</span>
                            <span class="room-cell-status">${room.available !== false ? 'Available' : 'Booked'}</span>
                        </div>
                    `).join('')}
                </div>
                <div class="room-legend">
                    <span class="legend-item"><span class="legend-color room-available"></span> Available</span>
                    <span class="legend-item"><span class="legend-color room-booked"></span> Booked</span>
                </div>
            </div>

            <!-- Rooms Table -->
            ${allRooms.length === 0
                ? ''
                : `
            <div class="table-responsive">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>Room #</th>
                            <th>Type</th>
                            <th>Floor</th>
                            <th>View</th>
                            <th>Status</th>
                            <th>Price (Room Only)</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${allRooms.map(room => `
                        <tr>
                            <td>${room.number || room.roomNumber || room.id}</td>
                            <td>${capitalizeFirst(room.type || room.roomType || '')}</td>
                            <td>${room.floor || '-'}</td>
                            <td>${room.view || '-'}</td>
                            <td>${room.available !== false
                                ? '<span class="badge badge-success">Available</span>'
                                : '<span class="badge badge-danger">Booked</span>'}</td>
                            <td>${formatAdminCurrency(room.priceRoomOnly || room.price || (room.prices && room.prices.roomOnly) || 0)}</td>
                            <td class="action-cell">
                                <button class="btn-icon" title="Toggle Availability"
                                        onclick="toggleRoomAvailability('${room.number || room.roomNumber || room.id}')">
                                    <i class="fas fa-exchange-alt"></i>
                                </button>
                                <button class="btn-icon" title="Edit Room"
                                        onclick="editRoom('${room.number || room.roomNumber || room.id}')">
                                    <i class="fas fa-edit"></i>
                                </button>
                            </td>
                        </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>`
            }
        </div>
    `;
}

/**
 * Toggle a room's availability status.
 * @param {string|number} roomIdentifier - Room number or ID.
 */
async function toggleRoomAvailability(roomIdentifier) {
    const room = allRooms.find(r =>
        (r.number || r.roomNumber || r.id).toString() === roomIdentifier.toString()
    );
    if (!room) return;

    room.available = room.available === false ? true : false;
    await saveRooms(allRooms);

    if (typeof showToast === 'function') {
        const status = room.available ? 'Available' : 'Booked';
        showToast(`Room #${roomIdentifier} is now ${status}.`, 'success');
    }

    renderDashboard();
}

/**
 * Open a modal to edit room details (description, prices, availability).
 * @param {string|number} roomIdentifier
 */
function editRoom(roomIdentifier) {
    const room = allRooms.find(r =>
        (r.number || r.roomNumber || r.id).toString() === roomIdentifier.toString()
    );
    if (!room) return;

    const roomNum = room.number || room.roomNumber || room.id;
    const priceRoomOnly = room.priceRoomOnly || room.price || (room.prices && room.prices.roomOnly) || 0;
    const priceHalfBoard = room.priceHalfBoard || (room.prices && room.prices.halfBoard) || 0;
    const priceFullBoard = room.priceFullBoard || (room.prices && room.prices.fullBoard) || 0;

    const modalHTML = `
        <div class="admin-modal-overlay" id="edit-room-modal" onclick="closeModal(event)">
            <div class="admin-modal" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>Edit Room #${roomNum}</h3>
                    <button class="btn-icon" onclick="closeModalById('edit-room-modal')">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="edit-room-form">
                        <div class="form-group">
                            <label for="edit-room-description">Description</label>
                            <textarea id="edit-room-description" rows="3">${room.description || ''}</textarea>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="edit-room-price-ro">Price - Room Only (USD)</label>
                                <input type="number" id="edit-room-price-ro" value="${priceRoomOnly}" min="0" step="0.01">
                            </div>
                            <div class="form-group">
                                <label for="edit-room-price-hb">Price - Half Board (USD)</label>
                                <input type="number" id="edit-room-price-hb" value="${priceHalfBoard}" min="0" step="0.01">
                            </div>
                            <div class="form-group">
                                <label for="edit-room-price-fb">Price - Full Board (USD)</label>
                                <input type="number" id="edit-room-price-fb" value="${priceFullBoard}" min="0" step="0.01">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="edit-room-available">Availability</label>
                            <select id="edit-room-available">
                                <option value="true" ${room.available !== false ? 'selected' : ''}>Available</option>
                                <option value="false" ${room.available === false ? 'selected' : ''}>Booked</option>
                            </select>
                        </div>
                    </form>
                    <p class="form-note">
                        <em>Note: Changes are saved to browser storage (and Supabase if enabled).
                        To permanently update room data in data/rooms.json, edit the file directly.</em>
                    </p>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeModalById('edit-room-modal')">Cancel</button>
                    <button class="btn btn-primary" onclick="saveRoomEdit('${roomNum}')">Save Changes</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

/**
 * Save room edits from the edit room modal.
 * @param {string|number} roomIdentifier
 */
async function saveRoomEdit(roomIdentifier) {
    const room = allRooms.find(r =>
        (r.number || r.roomNumber || r.id).toString() === roomIdentifier.toString()
    );
    if (!room) return;

    const description = document.getElementById('edit-room-description').value;
    const priceRO = parseFloat(document.getElementById('edit-room-price-ro').value) || 0;
    const priceHB = parseFloat(document.getElementById('edit-room-price-hb').value) || 0;
    const priceFB = parseFloat(document.getElementById('edit-room-price-fb').value) || 0;
    const available = document.getElementById('edit-room-available').value === 'true';

    // Update room object - handle both flat and nested price structures
    room.description = description;
    room.available = available;

    if (room.prices) {
        room.prices.roomOnly = priceRO;
        room.prices.halfBoard = priceHB;
        room.prices.fullBoard = priceFB;
    } else {
        room.priceRoomOnly = priceRO;
        room.priceHalfBoard = priceHB;
        room.priceFullBoard = priceFB;
    }

    await saveRooms(allRooms);

    closeModalById('edit-room-modal');

    if (typeof showToast === 'function') {
        showToast(`Room #${roomIdentifier} updated successfully.`, 'success');
    }

    renderDashboard();
}

// ---------------------------------------------------------------------------
// 9. RENDERING - GUESTS
// ---------------------------------------------------------------------------

function renderGuests(container) {
    const guestMap = extractGuests(allBookings);
    const guests = Object.values(guestMap);

    container.innerHTML = `
        <div class="admin-section guests-section">
            <div class="section-header">
                <h2>Guest Management</h2>
                <div class="section-actions">
                    <button class="btn btn-outline btn-sm" onclick="refreshData()">
                        <i class="fas fa-sync-alt"></i> Refresh
                    </button>
                </div>
            </div>

            ${guests.length === 0
                ? '<p class="empty-state">No guest records found. Guests are extracted from bookings.</p>'
                : `
            <div class="table-responsive">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Phone</th>
                            <th>Nationality</th>
                            <th>Bookings</th>
                            <th>Total Spent</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${guests.map(g => `
                        <tr>
                            <td>${g.name}</td>
                            <td>${g.email || '-'}</td>
                            <td>${g.phone || '-'}</td>
                            <td>${g.nationality || '-'}</td>
                            <td>${g.bookingCount}</td>
                            <td>${formatAdminCurrency(g.totalSpent)}</td>
                            <td class="action-cell">
                                <button class="btn-icon" title="View Booking History"
                                        onclick="viewGuestHistory('${escapeHtml(g.name)}')">
                                    <i class="fas fa-history"></i>
                                </button>
                            </td>
                        </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>`
            }
        </div>
    `;
}

/**
 * Extract unique guests from bookings, aggregating booking count and total spent.
 * @param {Array} bookings
 * @returns {Object} Map of guest name -> guest info.
 */
function extractGuests(bookings) {
    const guestMap = {};

    bookings.forEach(b => {
        const name = b.guestName || b.name;
        if (!name) return;

        if (!guestMap[name]) {
            guestMap[name] = {
                name,
                email: b.email || '',
                phone: b.phone || '',
                nationality: b.nationality || '',
                bookingCount: 0,
                totalSpent: 0
            };
        }

        guestMap[name].bookingCount += 1;
        guestMap[name].totalSpent += parseFloat(b.totalAmount || b.total || 0);

        // Keep the latest contact info
        if (b.email) guestMap[name].email = b.email;
        if (b.phone) guestMap[name].phone = b.phone;
        if (b.nationality) guestMap[name].nationality = b.nationality;
    });

    return guestMap;
}

/**
 * Show a modal with a guest's booking history.
 * @param {string} guestName
 */
function viewGuestHistory(guestName) {
    const guestBookings = allBookings.filter(b =>
        (b.guestName || b.name) === guestName
    );

    const modalHTML = `
        <div class="admin-modal-overlay" id="guest-history-modal" onclick="closeModal(event)">
            <div class="admin-modal admin-modal-wide" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>Booking History - ${escapeHtml(guestName)}</h3>
                    <button class="btn-icon" onclick="closeModalById('guest-history-modal')">&times;</button>
                </div>
                <div class="modal-body">
                    ${guestBookings.length === 0
                        ? '<p class="empty-state">No bookings found for this guest.</p>'
                        : `
                    <div class="table-responsive">
                        <table class="admin-table">
                            <thead>
                                <tr>
                                    <th>Booking ID</th>
                                    <th>Room</th>
                                    <th>Check-in</th>
                                    <th>Check-out</th>
                                    <th>Meal Plan</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${guestBookings.map(b => `
                                <tr>
                                    <td>${b.id || b.bookingId || '-'}</td>
                                    <td>${capitalizeFirst(b.roomType || '')} ${b.roomNumber ? '#' + b.roomNumber : ''}</td>
                                    <td>${formatTableDate(b.checkIn || b.checkin || b.checkInDate)}</td>
                                    <td>${formatTableDate(b.checkOut || b.checkout || b.checkOutDate)}</td>
                                    <td>${b.mealPlan || b.meal_plan || 'Room Only'}</td>
                                    <td>${formatAdminCurrency(b.totalAmount || b.total || 0)}</td>
                                    <td>${createStatusBadge(b.status)}</td>
                                </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>`
                    }
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeModalById('guest-history-modal')">Close</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

// ---------------------------------------------------------------------------
// 10. RENDERING - REVENUE
// ---------------------------------------------------------------------------

function renderRevenue(container) {
    const stats = calculateStats(allBookings);

    // Build monthly revenue rows sorted by month descending
    const monthlyEntries = Object.entries(stats.monthlyRevenue).sort((a, b) => b[0].localeCompare(a[0]));

    container.innerHTML = `
        <div class="admin-section revenue-section">
            <div class="section-header">
                <h2>Revenue Analytics</h2>
                <div class="section-actions">
                    <button class="btn btn-outline btn-sm" onclick="refreshData()">
                        <i class="fas fa-sync-alt"></i> Refresh
                    </button>
                </div>
            </div>
            <p class="section-note">Revenue is calculated from stored booking data (confirmed, checked-in, and checked-out bookings).</p>

            <!-- Summary Cards -->
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-coins"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${formatAdminCurrency(stats.totalRevenue)}</span>
                        <span class="stat-label">Total Revenue (All Time)</span>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-calendar-alt"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${formatAdminCurrency(stats.thisMonthRevenue)}</span>
                        <span class="stat-label">This Month's Revenue</span>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-receipt"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${formatAdminCurrency(stats.avgBookingValue)}</span>
                        <span class="stat-label">Average Booking Value</span>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-moon"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${stats.avgStayDuration} nights</span>
                        <span class="stat-label">Average Stay Duration</span>
                    </div>
                </div>
            </div>

            <!-- Revenue by Room Type -->
            <div class="revenue-breakdown">
                <h3>Revenue by Room Type</h3>
                <div class="table-responsive">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Room Type</th>
                                <th>Revenue</th>
                                <th>Share</th>
                                <th>Bar</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${Object.entries(stats.revenueByRoomType).map(([type, amount]) => {
                                const pct = stats.totalRevenue > 0
                                    ? ((amount / stats.totalRevenue) * 100).toFixed(1)
                                    : 0;
                                return `
                                <tr>
                                    <td>${type}</td>
                                    <td>${formatAdminCurrency(amount)}</td>
                                    <td>${pct}%</td>
                                    <td>
                                        <div class="bar-container">
                                            <div class="bar-fill" style="width: ${pct}%"></div>
                                        </div>
                                    </td>
                                </tr>`;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Revenue by Meal Plan -->
            <div class="revenue-breakdown">
                <h3>Revenue by Meal Plan</h3>
                <div class="table-responsive">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Meal Plan</th>
                                <th>Revenue</th>
                                <th>Share</th>
                                <th>Bar</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${Object.entries(stats.revenueByMealPlan).map(([plan, amount]) => {
                                const pct = stats.totalRevenue > 0
                                    ? ((amount / stats.totalRevenue) * 100).toFixed(1)
                                    : 0;
                                return `
                                <tr>
                                    <td>${plan}</td>
                                    <td>${formatAdminCurrency(amount)}</td>
                                    <td>${pct}%</td>
                                    <td>
                                        <div class="bar-container">
                                            <div class="bar-fill" style="width: ${pct}%"></div>
                                        </div>
                                    </td>
                                </tr>`;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Monthly Revenue Table -->
            <div class="revenue-breakdown">
                <h3>Monthly Revenue</h3>
                ${monthlyEntries.length === 0
                    ? '<p class="empty-state">No revenue data available.</p>'
                    : `
                <div class="table-responsive">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Month</th>
                                <th>Revenue</th>
                                <th>Bar</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${(() => {
                                const maxMonthly = Math.max(...monthlyEntries.map(([, v]) => v), 1);
                                return monthlyEntries.map(([month, amount]) => {
                                    const pct = ((amount / maxMonthly) * 100).toFixed(1);
                                    return `
                                    <tr>
                                        <td>${formatMonth(month)}</td>
                                        <td>${formatAdminCurrency(amount)}</td>
                                        <td>
                                            <div class="bar-container">
                                                <div class="bar-fill" style="width: ${pct}%"></div>
                                            </div>
                                        </td>
                                    </tr>`;
                                }).join('');
                            })()}
                        </tbody>
                    </table>
                </div>`
                }
            </div>
        </div>
    `;
}

// ---------------------------------------------------------------------------
// 11. UTILITY FUNCTIONS
// ---------------------------------------------------------------------------

/**
 * Format a date string for table display (DD MMM YYYY).
 * @param {string} dateString
 * @returns {string}
 */
function formatTableDate(dateString) {
    if (!dateString || dateString === '-') return '-';

    // Delegate to main.js if available
    if (typeof formatDate === 'function') {
        return formatDate(dateString);
    }

    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;

        const options = { day: '2-digit', month: 'short', year: 'numeric' };
        return date.toLocaleDateString('en-GB', options);
    } catch {
        return dateString;
    }
}

/**
 * Format a currency value. Uses main.js formatCurrency if available, otherwise
 * falls back to a basic USD formatter.
 * @param {number} amount
 * @returns {string}
 */
function formatAdminCurrency(amount) {
    const num = parseFloat(amount) || 0;

    if (typeof formatCurrency === 'function') {
        return formatCurrency(num);
    }

    return '$' + num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

/**
 * Format a YYYY-MM string into a readable month name (e.g. "April 2026").
 * @param {string} monthStr - e.g. "2026-04"
 * @returns {string}
 */
function formatMonth(monthStr) {
    if (!monthStr) return '-';
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/**
 * Create an HTML status badge with colour coding.
 * @param {string} status
 * @returns {string} HTML string.
 */
function createStatusBadge(status) {
    const s = (status || 'pending').toLowerCase();

    const badgeMap = {
        'confirmed': 'badge-success',
        'checked-in': 'badge-success',
        'pending': 'badge-warning',
        'cancelled': 'badge-danger',
        'checked-out': 'badge-info'
    };

    const badgeClass = badgeMap[s] || 'badge-secondary';
    return `<span class="badge ${badgeClass}">${capitalizeFirst(s)}</span>`;
}

/**
 * Escape HTML entities to prevent XSS in dynamic content.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

/**
 * Convert an array of objects to CSV and trigger a file download.
 * @param {Array<Object>} data - Array of flat objects.
 * @param {string} filename - Download filename.
 */
function exportToCSV(data, filename) {
    if (!data || data.length === 0) return;

    const headers = Object.keys(data[0]);

    const csvRows = [];
    // Header row
    csvRows.push(headers.map(h => `"${h}"`).join(','));
    // Data rows
    data.forEach(row => {
        const values = headers.map(h => {
            const val = (row[h] !== undefined && row[h] !== null) ? String(row[h]) : '';
            // Escape double quotes
            return `"${val.replace(/"/g, '""')}"`;
        });
        csvRows.push(values.join(','));
    });

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    if (typeof showToast === 'function') {
        showToast(`Exported ${data.length} records to ${filename}`, 'success');
    }
}

// ---------------------------------------------------------------------------
// 12. MODAL HELPERS
// ---------------------------------------------------------------------------

/**
 * Close modal when clicking on the overlay background.
 */
function closeModal(event) {
    if (event.target.classList.contains('admin-modal-overlay')) {
        event.target.remove();
    }
}

/**
 * Close a specific modal by its ID.
 * @param {string} modalId
 */
function closeModalById(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.remove();
}

// ---------------------------------------------------------------------------
// 13. SAMPLE DATA GENERATOR
// ---------------------------------------------------------------------------

/**
 * Populate 12-15 sample bookings with realistic data for Mount Edge Hotel.
 * Includes Sri Lankan and international guest names, various room types,
 * meal plans, and dates in the current month.
 */
function populateSampleData() {
    if (allBookings.length > 0) {
        if (!confirm('This will add sample bookings alongside your existing data. Continue?')) {
            return;
        }
    }

    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();

    // Helper: date in current month
    const makeDate = (day) => {
        const d = new Date(year, month, day);
        return d.toISOString().split('T')[0]; // YYYY-MM-DD
    };

    // Generate a simple unique ID
    const makeId = (i) => `BK-${year}${String(month + 1).padStart(2, '0')}-${String(i).padStart(3, '0')}`;

    const sampleBookings = [
        {
            id: makeId(1),
            guestName: 'Kasun Perera',
            email: 'kasun.perera@gmail.com',
            phone: '+94 71 234 5678',
            nationality: 'Sri Lankan',
            roomType: 'double',
            roomNumber: '201',
            checkIn: makeDate(1),
            checkOut: makeDate(4),
            guests: 2,
            mealPlan: 'Half Board',
            totalAmount: 450,
            status: 'checked-out',
            specialRequests: 'Late check-in requested',
            createdAt: makeDate(1)
        },
        {
            id: makeId(2),
            guestName: 'Emma Thompson',
            email: 'emma.t@outlook.com',
            phone: '+44 7700 900123',
            nationality: 'British',
            roomType: 'triple',
            roomNumber: '301',
            checkIn: makeDate(3),
            checkOut: makeDate(8),
            guests: 3,
            mealPlan: 'Full Board',
            totalAmount: 1250,
            status: 'confirmed',
            specialRequests: 'Extra pillows please',
            createdAt: makeDate(2)
        },
        {
            id: makeId(3),
            guestName: 'Nimal Silva',
            email: 'nimal.silva@yahoo.com',
            phone: '+94 77 890 1234',
            nationality: 'Sri Lankan',
            roomType: 'single',
            roomNumber: '101',
            checkIn: makeDate(5),
            checkOut: makeDate(7),
            guests: 1,
            mealPlan: 'Room Only',
            totalAmount: 180,
            status: 'confirmed',
            specialRequests: '',
            createdAt: makeDate(3)
        },
        {
            id: makeId(4),
            guestName: 'Hans Mueller',
            email: 'hans.m@web.de',
            phone: '+49 170 1234567',
            nationality: 'German',
            roomType: 'double',
            roomNumber: '205',
            checkIn: makeDate(6),
            checkOut: makeDate(12),
            guests: 2,
            mealPlan: 'Full Board',
            totalAmount: 1560,
            status: 'confirmed',
            specialRequests: 'Mountain view preferred',
            createdAt: makeDate(4)
        },
        {
            id: makeId(5),
            guestName: 'Amaya Fernando',
            email: 'amaya.f@gmail.com',
            phone: '+94 76 543 2100',
            nationality: 'Sri Lankan',
            roomType: 'single',
            roomNumber: '103',
            checkIn: makeDate(8),
            checkOut: makeDate(10),
            guests: 1,
            mealPlan: 'Half Board',
            totalAmount: 260,
            status: 'pending',
            specialRequests: '',
            createdAt: makeDate(5)
        },
        {
            id: makeId(6),
            guestName: 'Yuki Tanaka',
            email: 'yuki.tanaka@mail.jp',
            phone: '+81 90 1234 5678',
            nationality: 'Japanese',
            roomType: 'triple',
            roomNumber: '305',
            checkIn: makeDate(10),
            checkOut: makeDate(15),
            guests: 3,
            mealPlan: 'Full Board',
            totalAmount: 1375,
            status: 'confirmed',
            specialRequests: 'Vegetarian meals',
            createdAt: makeDate(6)
        },
        {
            id: makeId(7),
            guestName: 'Priya Jayawardena',
            email: 'priya.j@hotmail.com',
            phone: '+94 75 678 9012',
            nationality: 'Sri Lankan',
            roomType: 'double',
            roomNumber: '208',
            checkIn: makeDate(11),
            checkOut: makeDate(14),
            guests: 2,
            mealPlan: 'Half Board',
            totalAmount: 510,
            status: 'confirmed',
            specialRequests: 'Anniversary celebration - cake',
            createdAt: makeDate(7)
        },
        {
            id: makeId(8),
            guestName: 'Michael O\'Brien',
            email: 'michael.ob@gmail.com',
            phone: '+1 555 012 3456',
            nationality: 'American',
            roomType: 'single',
            roomNumber: '107',
            checkIn: makeDate(12),
            checkOut: makeDate(16),
            guests: 1,
            mealPlan: 'Room Only',
            totalAmount: 360,
            status: 'pending',
            specialRequests: 'Early check-in if possible',
            createdAt: makeDate(8)
        },
        {
            id: makeId(9),
            guestName: 'Chamari Ratnayake',
            email: 'chamari.r@gmail.com',
            phone: '+94 70 111 2233',
            nationality: 'Sri Lankan',
            roomType: 'double',
            roomNumber: '210',
            checkIn: makeDate(14),
            checkOut: makeDate(17),
            guests: 2,
            mealPlan: 'Full Board',
            totalAmount: 690,
            status: 'confirmed',
            specialRequests: '',
            createdAt: makeDate(9)
        },
        {
            id: makeId(10),
            guestName: 'Sophie Laurent',
            email: 'sophie.l@orange.fr',
            phone: '+33 6 12 34 56 78',
            nationality: 'French',
            roomType: 'triple',
            roomNumber: '302',
            checkIn: makeDate(15),
            checkOut: makeDate(22),
            guests: 3,
            mealPlan: 'Half Board',
            totalAmount: 1680,
            status: 'confirmed',
            specialRequests: 'Baby cot needed',
            createdAt: makeDate(10)
        },
        {
            id: makeId(11),
            guestName: 'Rajesh Gupta',
            email: 'rajesh.g@rediffmail.com',
            phone: '+91 98765 43210',
            nationality: 'Indian',
            roomType: 'double',
            roomNumber: '203',
            checkIn: makeDate(17),
            checkOut: makeDate(20),
            guests: 2,
            mealPlan: 'Full Board',
            totalAmount: 720,
            status: 'pending',
            specialRequests: 'Airport transfer',
            createdAt: makeDate(11)
        },
        {
            id: makeId(12),
            guestName: 'Kasun Perera',
            email: 'kasun.perera@gmail.com',
            phone: '+94 71 234 5678',
            nationality: 'Sri Lankan',
            roomType: 'single',
            roomNumber: '105',
            checkIn: makeDate(20),
            checkOut: makeDate(22),
            guests: 1,
            mealPlan: 'Room Only',
            totalAmount: 180,
            status: 'confirmed',
            specialRequests: '',
            createdAt: makeDate(12)
        },
        {
            id: makeId(13),
            guestName: 'Olivia van Dijk',
            email: 'olivia.vd@gmail.com',
            phone: '+31 6 1234 5678',
            nationality: 'Dutch',
            roomType: 'triple',
            roomNumber: '308',
            checkIn: makeDate(22),
            checkOut: makeDate(28),
            guests: 3,
            mealPlan: 'Full Board',
            totalAmount: 1650,
            status: 'confirmed',
            specialRequests: 'Gluten-free meals',
            createdAt: makeDate(13)
        },
        {
            id: makeId(14),
            guestName: 'Lakshan de Alwis',
            email: 'lakshan.da@gmail.com',
            phone: '+94 72 345 6789',
            nationality: 'Sri Lankan',
            roomType: 'double',
            roomNumber: '206',
            checkIn: makeDate(18),
            checkOut: makeDate(21),
            guests: 2,
            mealPlan: 'Half Board',
            totalAmount: 510,
            status: 'cancelled',
            specialRequests: 'Cancelled due to travel change',
            createdAt: makeDate(14)
        },
        {
            id: makeId(15),
            guestName: 'Chen Wei',
            email: 'chen.w@qq.com',
            phone: '+86 138 0013 8000',
            nationality: 'Chinese',
            roomType: 'single',
            roomNumber: '109',
            checkIn: makeDate(25),
            checkOut: makeDate(28),
            guests: 1,
            mealPlan: 'Half Board',
            totalAmount: 390,
            status: 'pending',
            specialRequests: 'Mandarin-speaking staff if available',
            createdAt: makeDate(15)
        }
    ];

    // Append sample bookings to existing data
    allBookings = [...allBookings, ...sampleBookings];
    saveBookings(allBookings);

    if (typeof showToast === 'function') {
        showToast(`Added ${sampleBookings.length} sample bookings successfully!`, 'success');
    }

    renderDashboard();
}

// ---------------------------------------------------------------------------
// 14. EVENT BINDING & INITIALIZATION
// ---------------------------------------------------------------------------

/**
 * Bind all event handlers when the DOM is ready.
 */
function initAdminDashboard() {
    // Login form submission
    const loginForm = document.getElementById('admin-login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Login button (in case form is not used)
    const loginBtn = document.getElementById('admin-login-btn');
    if (loginBtn) {
        loginBtn.addEventListener('click', handleLogin);
    }

    // Logout button
    const logoutBtn = document.getElementById('admin-logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    // Sidebar navigation
    const sidebarLinks = document.querySelectorAll('[data-section]');
    sidebarLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.dataset.section;
            if (section) {
                switchSection(section);
            }
        });
    });

    // Refresh data button (if in sidebar or header)
    const refreshBtn = document.getElementById('admin-refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', refreshData);
    }

    // Populate sample data button (if in sidebar or header)
    const sampleDataBtn = document.getElementById('admin-sample-data-btn');
    if (sampleDataBtn) {
        sampleDataBtn.addEventListener('click', populateSampleData);
    }

    // Close modals on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modals = document.querySelectorAll('.admin-modal-overlay');
            modals.forEach(modal => modal.remove());
        }
    });

    // Check authentication state
    checkAuth();
}

// ---------------------------------------------------------------------------
// 15. AUTO-INIT ON DOM READY
// ---------------------------------------------------------------------------

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdminDashboard);
} else {
    // DOM already loaded (script loaded with defer or at bottom of body)
    initAdminDashboard();
}
