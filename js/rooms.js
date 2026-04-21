/**
 * rooms.js - Mount Edge Hotel
 * Handles the Rooms page (rooms.html) and Room Details page (room-details.html)
 * Dependencies: config.js, main.js
 */

// ============================================================
// Global State
// ============================================================
let roomsData = [];
let filteredRooms = [];
let currentFilters = {
    type: 'All',
    availability: 'All',
    sort: 'default',
    checkIn: '',
    checkOut: '',
    guests: ''
};

// ============================================================
// Initialization - detect which page we're on and run setup
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    const isRoomsPage = document.getElementById('roomsGrid');
    const isDetailsPage = document.getElementById('roomDetailContent') || document.querySelector('.room-detail-section');

    if (isRoomsPage) {
        initRoomsPage();
    }

    if (isDetailsPage || new URLSearchParams(window.location.search).has('id')) {
        initRoomDetailsPage();
    }
});

// ============================================================
// ROOMS PAGE
// ============================================================

/**
 * Initialize the Rooms listing page
 */
async function initRoomsPage() {
    await loadRooms();
    readURLFilters();
    bindFilterEvents();
    applyFiltersAndRender();
}

/**
 * Fetch rooms data from JSON
 */
async function loadRooms() {
    try {
        const response = await fetch('data/rooms.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        roomsData = await response.json();
    } catch (error) {
        console.error('Failed to load rooms:', error);
        const grid = document.getElementById('roomsGrid');
        if (grid) {
            grid.innerHTML = `
                <div class="error-message">
                    <h3>Unable to load rooms</h3>
                    <p>Please try refreshing the page. If the problem persists, contact the hotel directly.</p>
                    <a href="contact.html" class="btn btn-primary">Contact Us</a>
                </div>
            `;
        }
        if (typeof showToast === 'function') {
            showToast('Failed to load room data. Please refresh.', 'error');
        }
    }
}

/**
 * Read URL query parameters from homepage search and pre-fill filters
 */
function readURLFilters() {
    const params = new URLSearchParams(window.location.search);

    const checkIn = params.get('checkIn') || params.get('checkin') || '';
    const checkOut = params.get('checkOut') || params.get('checkout') || '';
    const type = params.get('type') || params.get('roomType') || '';
    const guests = params.get('guests') || '';

    // Pre-fill filter controls
    if (type && type !== 'All' && type !== '') {
        currentFilters.type = type;
        // Activate the correct type button
        const typeButtons = document.querySelectorAll('#typeFilter .filter-btn');
        typeButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.type === type);
        });
    }

    if (checkIn) currentFilters.checkIn = checkIn;
    if (checkOut) currentFilters.checkOut = checkOut;
    if (guests) currentFilters.guests = guests;

    // Show filter info bar if search criteria present
    const hasSearchCriteria = checkIn || checkOut || (type && type !== '' && type !== 'All') || guests;
    const filterInfo = document.getElementById('filterInfo');
    if (filterInfo && hasSearchCriteria) {
        filterInfo.style.display = 'block';
        let criteriaText = 'Showing results for: ';
        const parts = [];
        if (type && type !== 'All') parts.push(`<strong>${type}</strong> rooms`);
        if (checkIn) parts.push(`Check-in: <strong>${formatDateDisplay(checkIn)}</strong>`);
        if (checkOut) parts.push(`Check-out: <strong>${formatDateDisplay(checkOut)}</strong>`);
        if (guests) parts.push(`<strong>${guests}</strong> guest${guests > 1 ? 's' : ''}`);
        filterInfo.querySelector('p').innerHTML = criteriaText + parts.join(' | ') +
            ' <button class="btn-link" id="clearFilters">Clear filters</button>';

        // Re-bind clear filters button
        document.getElementById('clearFilters')?.addEventListener('click', clearAllFilters);
    }
}

/**
 * Bind event listeners for filter controls
 */
function bindFilterEvents() {
    // Room type filter buttons
    const typeButtons = document.querySelectorAll('#typeFilter .filter-btn');
    typeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            typeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilters.type = btn.dataset.type;
            applyFiltersAndRender();
        });
    });

    // Availability filter
    const availFilter = document.getElementById('availFilter');
    if (availFilter) {
        availFilter.addEventListener('change', (e) => {
            currentFilters.availability = e.target.value;
            applyFiltersAndRender();
        });
    }

    // Sort filter
    const sortFilter = document.getElementById('sortFilter');
    if (sortFilter) {
        sortFilter.addEventListener('change', (e) => {
            currentFilters.sort = e.target.value;
            applyFiltersAndRender();
        });
    }

    // Clear filters button
    document.getElementById('clearFilters')?.addEventListener('click', clearAllFilters);
}

/**
 * Clear all filters and reset to defaults
 */
function clearAllFilters() {
    currentFilters = {
        type: 'All',
        availability: 'All',
        sort: 'default',
        checkIn: '',
        checkOut: '',
        guests: ''
    };

    // Reset UI controls
    const typeButtons = document.querySelectorAll('#typeFilter .filter-btn');
    typeButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.type === 'All');
    });

    const availFilter = document.getElementById('availFilter');
    if (availFilter) availFilter.value = 'All';

    const sortFilter = document.getElementById('sortFilter');
    if (sortFilter) sortFilter.value = 'default';

    const filterInfo = document.getElementById('filterInfo');
    if (filterInfo) filterInfo.style.display = 'none';

    // Remove query params from URL without reload
    window.history.replaceState({}, '', window.location.pathname);

    applyFiltersAndRender();
}

/**
 * Apply current filters and sorting, then render room cards
 */
function applyFiltersAndRender() {
    // Start with all rooms
    filteredRooms = [...roomsData];

    // Filter by room type
    if (currentFilters.type !== 'All') {
        filteredRooms = filteredRooms.filter(room => room.type === currentFilters.type);
    }

    // Filter by availability
    if (currentFilters.availability !== 'All') {
        const isAvailable = currentFilters.availability === 'Available';
        filteredRooms = filteredRooms.filter(room => room.available === isAvailable);
    }

    // Filter by guest count (if rooms can't accommodate)
    if (currentFilters.guests) {
        const guestCount = parseInt(currentFilters.guests, 10);
        if (!isNaN(guestCount)) {
            filteredRooms = filteredRooms.filter(room => {
                const maxGuests = (room.occupancy?.adults || 1) + (room.occupancy?.children || 0);
                return maxGuests >= guestCount;
            });
        }
    }

    // Apply sorting
    switch (currentFilters.sort) {
        case 'price-low':
            filteredRooms.sort((a, b) => getBasePrice(a) - getBasePrice(b));
            break;
        case 'price-high':
            filteredRooms.sort((a, b) => getBasePrice(b) - getBasePrice(a));
            break;
        case 'room-number':
            filteredRooms.sort((a, b) => {
                const numA = a.roomNumber || a.id || '';
                const numB = b.roomNumber || b.id || '';
                return String(numA).localeCompare(String(numB), undefined, { numeric: true });
            });
            break;
        case 'type':
            filteredRooms.sort((a, b) => a.type.localeCompare(b.type));
            break;
        default:
            // Keep original order
            break;
    }

    renderRoomCards(filteredRooms);
    updateRoomsCount(filteredRooms.length);
}

/**
 * Get the base (room-only) price for sorting
 */
function getBasePrice(room) {
    return room.pricePlans?.roomOnly || room.price || 0;
}

/**
 * Render room cards into the grid
 */
function renderRoomCards(rooms) {
    const grid = document.getElementById('roomsGrid');
    if (!grid) return;

    if (rooms.length === 0) {
        grid.innerHTML = `
            <div class="no-results">
                <h3>No rooms found</h3>
                <p>Try adjusting your filters or <button class="btn-link" onclick="clearAllFilters()">clear all filters</button>.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = rooms.map(room => createRoomCard(room)).join('');
}

/**
 * Create a single room card HTML
 */
function createRoomCard(room) {
    const {
        id,
        type,
        roomNumber,
        available,
        description,
        bedType,
        occupancy,
        pricePlans,
        images
    } = room;

    const mainImage = images?.[0] || 'images/rooms/default.jpg';
    const maxGuests = (occupancy?.adults || 1) + (occupancy?.children || 0);
    const basePrice = pricePlans?.roomOnly || 0;
    const priceFormatted = typeof formatCurrency === 'function'
        ? formatCurrency(basePrice)
        : `Rs. ${basePrice.toLocaleString()}`;
    const shortDesc = description
        ? (description.length > 120 ? description.substring(0, 120) + '...' : description)
        : '';
    const badgeClass = available ? 'badge-available' : 'badge-booked';
    const badgeText = available ? 'Available' : 'Booked';

    return `
        <div class="room-card" data-room-id="${id}" data-type="${type}" data-available="${available}">
            <div class="room-card-image">
                <img src="${mainImage}" alt="${type} Room${roomNumber ? ' ' + roomNumber : ''}" loading="lazy">
                <span class="room-badge ${badgeClass}">${badgeText}</span>
            </div>
            <div class="room-card-body">
                <h3>${type} Room${roomNumber ? ' - ' + roomNumber : ''}</h3>
                <p class="room-card-desc">${shortDesc}</p>
                <div class="room-card-meta">
                    <span>&#128716; ${bedType || 'Standard Bed'}</span>
                    <span>&#128101; Up to ${maxGuests} guest${maxGuests !== 1 ? 's' : ''}</span>
                </div>
                <div class="room-card-price">
                    <span class="price-label">From</span>
                    <span class="price-amount">${priceFormatted}</span>
                    <span class="price-period">/ night</span>
                </div>
                <a href="room-details.html?id=${id}" class="btn btn-primary btn-block">View Details</a>
            </div>
        </div>
    `;
}

/**
 * Update the rooms count display
 */
function updateRoomsCount(count) {
    const countEl = document.getElementById('roomsCount');
    if (countEl) {
        countEl.textContent = `Showing ${count} room${count !== 1 ? 's' : ''}`;
    }
}

// ============================================================
// ROOM DETAILS PAGE
// ============================================================

/**
 * Initialize the Room Details page
 */
async function initRoomDetailsPage() {
    const params = new URLSearchParams(window.location.search);
    const roomId = params.get('id');

    if (!roomId) {
        showRoomNotFound();
        return;
    }

    try {
        // Load rooms data if not already loaded
        if (roomsData.length === 0) {
            const response = await fetch('data/rooms.json');
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            roomsData = await response.json();
        }

        const room = roomsData.find(r => r.id === roomId);
        if (!room) {
            showRoomNotFound();
            return;
        }

        renderRoomDetails(room);
        initImageGallery(room);
        initQuickBookingWidget(room);
        renderSimilarRooms(room);

    } catch (error) {
        console.error('Failed to load room details:', error);
        showRoomNotFound();
    }
}

/**
 * Show error when room is not found
 */
function showRoomNotFound() {
    const container = document.getElementById('roomDetailContent') || document.querySelector('.room-detail-section');
    if (container) {
        container.innerHTML = `
            <div class="error-message text-center">
                <div class="error-icon">&#9888;</div>
                <h2>Room Not Found</h2>
                <p>Sorry, we couldn't find the room you're looking for. It may have been removed or the link might be incorrect.</p>
                <a href="rooms.html" class="btn btn-primary">Browse All Rooms</a>
            </div>
        `;
    }
}

/**
 * Render the full room details
 */
function renderRoomDetails(room) {
    const container = document.getElementById('roomDetailContent') || document.querySelector('.room-detail-section');
    if (!container) return;

    const {
        id,
        type,
        roomNumber,
        floor,
        view,
        bedType,
        occupancy,
        description,
        amenities,
        facilities,
        bathroom,
        pricePlans,
        images,
        bathroomImages,
        available,
        checkInTime,
        checkOutTime
    } = room;

    const maxGuests = (occupancy?.adults || 1) + (occupancy?.children || 0);
    const allImages = [...(images || []), ...(bathroomImages || [])];

    // Price formatting helper
    const fmtPrice = (amount) => {
        return typeof formatCurrency === 'function'
            ? formatCurrency(amount)
            : `Rs. ${amount.toLocaleString()}`;
    };

    // Build amenities grid
    const amenityIcons = {
        'Wi-Fi': '&#128246;',
        'wifi': '&#128246;',
        'TV': '&#128250;',
        'tv': '&#128250;',
        'Air Conditioning': '&#10052;',
        'air conditioning': '&#10052;',
        'ac': '&#10052;',
        'Wardrobe': '&#128188;',
        'wardrobe': '&#128188;',
        'Desk': '&#128221;',
        'desk': '&#128221;',
        'Mini Fridge': '&#127867;',
        'mini fridge': '&#127867;',
        'Safe': '&#128274;',
        'safe': '&#128274;',
        'Balcony': '&#127796;',
        'balcony': '&#127796;',
        'Mountain View': '&#9968;',
        'mountain view': '&#9968;',
        'Parking': '&#128663;',
        'parking': '&#128663;',
        'Hot Water': '&#128167;',
        'hot water': '&#128167;',
        'Towels': '&#129531;',
        'towels': '&#129531;',
        'Telephone': '&#128222;',
        'telephone': '&#128222;',
        'Room Service': '&#127860;',
        'room service': '&#127860;'
    };

    const allAmenities = [...(amenities || []), ...(facilities || [])];
    const amenitiesHTML = allAmenities.length > 0
        ? `<div class="amenities-grid">
            ${allAmenities.map(amenity => {
                const icon = amenityIcons[amenity] || amenityIcons[amenity.toLowerCase()] || '&#10003;';
                return `<div class="amenity-item"><span class="amenity-icon">${icon}</span><span>${amenity}</span></div>`;
            }).join('')}
           </div>`
        : '';

    // Bathroom details
    const bathroomHTML = bathroom && bathroom.length > 0
        ? `<div class="room-detail-block">
                <h3>Bathroom</h3>
                <ul class="bathroom-list">
                    ${bathroom.map(item => `<li>&#10003; ${item}</li>`).join('')}
                </ul>
           </div>`
        : '';

    // Price table
    const priceTableHTML = `
        <div class="price-table">
            <div class="price-plan-card">
                <div class="plan-header">
                    <h4>Room Only</h4>
                </div>
                <div class="plan-price">${fmtPrice(pricePlans?.roomOnly || 0)}</div>
                <p class="plan-desc">Accommodation only</p>
            </div>
            <div class="price-plan-card plan-popular">
                <div class="plan-badge">Most Popular</div>
                <div class="plan-header">
                    <h4>Half Board</h4>
                </div>
                <div class="plan-price">${fmtPrice(pricePlans?.halfBoard || 0)}</div>
                <p class="plan-desc">Accommodation + Breakfast + Dinner</p>
            </div>
            <div class="price-plan-card">
                <div class="plan-header">
                    <h4>Full Board</h4>
                </div>
                <div class="plan-price">${fmtPrice(pricePlans?.fullBoard || 0)}</div>
                <p class="plan-desc">Accommodation + Breakfast + Lunch + Dinner</p>
            </div>
        </div>
    `;

    // Main render
    container.innerHTML = `
        <div class="room-detail-grid">
            <!-- Image Gallery -->
            <div class="room-gallery">
                <div class="gallery-main">
                    <img id="galleryMainImg" src="${allImages[0] || 'images/rooms/default.jpg'}" alt="${type} Room" class="gallery-main-img" role="button" tabindex="0">
                </div>
                <div class="gallery-thumbnails" id="galleryThumbnails">
                    ${allImages.map((img, i) => `
                        <div class="gallery-thumb ${i === 0 ? 'active' : ''}" data-index="${i}">
                            <img src="${img}" alt="${type} Room view ${i + 1}" loading="lazy">
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- Room Info -->
            <div class="room-info">
                <div class="room-info-header">
                    <h1>${type} Room${roomNumber ? ' - ' + roomNumber : ''}</h1>
                    <span class="room-badge ${available ? 'badge-available' : 'badge-booked'}">
                        ${available ? 'Available' : 'Booked'}
                    </span>
                </div>

                <div class="room-meta-grid">
                    ${roomNumber ? `<div class="meta-item"><strong>Room Number:</strong> ${roomNumber}</div>` : ''}
                    <div class="meta-item"><strong>Type:</strong> ${type}</div>
                    ${floor ? `<div class="meta-item"><strong>Floor:</strong> ${floor}</div>` : ''}
                    ${view ? `<div class="meta-item"><strong>View:</strong> ${view}</div>` : ''}
                    <div class="meta-item"><strong>Bed:</strong> ${bedType || 'Standard'}</div>
                    <div class="meta-item"><strong>Max Occupancy:</strong> ${occupancy?.adults || 1} Adult${(occupancy?.adults || 1) > 1 ? 's' : ''}${occupancy?.children ? ' + ' + occupancy.children + ' Child' + (occupancy.children > 1 ? 'ren' : '') : ''}</div>
                    <div class="meta-item"><strong>Check-in:</strong> ${checkInTime || '2:00 PM'}</div>
                    <div class="meta-item"><strong>Check-out:</strong> ${checkOutTime || '11:00 AM'}</div>
                </div>

                <div class="room-detail-block">
                    <h3>Description</h3>
                    <p>${description || 'A comfortable room at Mount Edge Hotel with beautiful views of the Nuwara Eliya hills.'}</p>
                </div>

                ${amenitiesHTML ? `<div class="room-detail-block"><h3>Amenities & Facilities</h3>${amenitiesHTML}</div>` : ''}

                ${bathroomHTML}

                <div class="room-detail-block">
                    <h3>Meal Plans & Pricing</h3>
                    <p class="price-note">All prices are per night</p>
                    ${priceTableHTML}
                </div>

                <!-- Quick Booking Widget -->
                <div class="quick-booking-widget" id="quickBookingWidget">
                    <h3>Book This Room</h3>
                    <form id="quickBookingForm" class="quick-booking-form">
                        <input type="hidden" id="qbRoomId" value="${id}">
                        <input type="hidden" id="qbRoomType" value="${type}">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="qbMealPlan">Meal Plan</label>
                                <select id="qbMealPlan" required>
                                    <option value="roomOnly">Room Only - ${fmtPrice(pricePlans?.roomOnly || 0)}</option>
                                    <option value="halfBoard" selected>Half Board - ${fmtPrice(pricePlans?.halfBoard || 0)}</option>
                                    <option value="fullBoard">Full Board - ${fmtPrice(pricePlans?.fullBoard || 0)}</option>
                                </select>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="qbCheckIn">Check-in</label>
                                <input type="date" id="qbCheckIn" required min="${getTodayDate()}">
                            </div>
                            <div class="form-group">
                                <label for="qbCheckOut">Check-out</label>
                                <input type="date" id="qbCheckOut" required min="${getTomorrowDate()}">
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="qbAdults">Adults</label>
                                <select id="qbAdults">
                                    ${Array.from({ length: occupancy?.adults || 2 }, (_, i) => `
                                        <option value="${i + 1}" ${i === 0 ? 'selected' : ''}>${i + 1}</option>
                                    `).join('')}
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="qbChildren">Children</label>
                                <select id="qbChildren">
                                    ${Array.from({ length: (occupancy?.children || 0) + 1 }, (_, i) => `
                                        <option value="${i}">${i}</option>
                                    `).join('')}
                                </select>
                            </div>
                        </div>
                        <div class="booking-summary-mini" id="qbSummary">
                            <div class="summary-row">
                                <span>Price per night:</span>
                                <span id="qbPricePerNight">${fmtPrice(pricePlans?.halfBoard || 0)}</span>
                            </div>
                            <div class="summary-row">
                                <span>Number of nights:</span>
                                <span id="qbNights">0</span>
                            </div>
                            <div class="summary-row summary-total">
                                <span>Total:</span>
                                <span id="qbTotal">Rs. 0</span>
                            </div>
                        </div>
                        <button type="submit" class="btn btn-accent btn-block btn-lg">Book This Room</button>
                    </form>
                </div>
            </div>
        </div>

        <!-- Similar Rooms Section -->
        <div class="similar-rooms-section" id="similarRoomsSection">
            <div class="section-header">
                <h2 class="section-title">Similar Rooms</h2>
                <div class="title-underline"></div>
            </div>
            <div class="rooms-grid similar-rooms-grid" id="similarRoomsGrid">
                <!-- Populated by JS -->
            </div>
        </div>
    `;
}

// ============================================================
// IMAGE GALLERY
// ============================================================

/**
 * Initialize the image gallery with thumbnails and lightbox
 */
function initImageGallery(room) {
    const allImages = [...(room.images || []), ...(room.bathroomImages || [])];
    if (allImages.length === 0) return;

    let currentImageIndex = 0;

    const mainImg = document.getElementById('galleryMainImg');
    const thumbnails = document.querySelectorAll('.gallery-thumb');

    // Click thumbnail to change main image
    thumbnails.forEach(thumb => {
        thumb.addEventListener('click', () => {
            const index = parseInt(thumb.dataset.index, 10);
            currentImageIndex = index;
            updateMainImage(allImages[index], thumbnails, index);
        });
    });

    // Click main image to open lightbox
    if (mainImg) {
        mainImg.addEventListener('click', () => {
            openLightbox(allImages, currentImageIndex);
        });
        mainImg.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openLightbox(allImages, currentImageIndex);
            }
        });
    }
}

/**
 * Update the main gallery image
 */
function updateMainImage(src, thumbnails, activeIndex) {
    const mainImg = document.getElementById('galleryMainImg');
    if (mainImg) {
        mainImg.style.opacity = '0';
        setTimeout(() => {
            mainImg.src = src;
            mainImg.style.opacity = '1';
        }, 200);
    }

    thumbnails.forEach((thumb, i) => {
        thumb.classList.toggle('active', i === activeIndex);
    });
}

/**
 * Open lightbox overlay for image viewing
 */
function openLightbox(images, startIndex) {
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    if (!lightbox || !lightboxImg) return;

    let currentIndex = startIndex;

    const showImage = (index) => {
        currentIndex = index;
        lightboxImg.src = images[index];
        lightboxImg.alt = `Room image ${index + 1} of ${images.length}`;
    };

    showImage(currentIndex);
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Lightbox controls
    const closeBtn = lightbox.querySelector('.lightbox-close');
    const prevBtn = lightbox.querySelector('.lightbox-prev');
    const nextBtn = lightbox.querySelector('.lightbox-next');

    const closeLightbox = () => {
        lightbox.classList.remove('active');
        document.body.style.overflow = '';
        // Remove event listeners to prevent stacking
        closeBtn?.removeEventListener('click', closeLightbox);
        prevBtn?.removeEventListener('click', showPrev);
        nextBtn?.removeEventListener('click', showNext);
        document.removeEventListener('keydown', handleKeys);
    };

    const showPrev = () => {
        const newIndex = currentIndex > 0 ? currentIndex - 1 : images.length - 1;
        showImage(newIndex);
    };

    const showNext = () => {
        const newIndex = currentIndex < images.length - 1 ? currentIndex + 1 : 0;
        showImage(newIndex);
    };

    const handleKeys = (e) => {
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') showPrev();
        if (e.key === 'ArrowRight') showNext();
    };

    closeBtn?.addEventListener('click', closeLightbox);
    prevBtn?.addEventListener('click', showPrev);
    nextBtn?.addEventListener('click', showNext);
    document.addEventListener('keydown', handleKeys);

    // Close on backdrop click
    lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeLightbox();
    });
}

// ============================================================
// QUICK BOOKING WIDGET
// ============================================================

/**
 * Initialize the quick booking widget on the room details page
 */
function initQuickBookingWidget(room) {
    const form = document.getElementById('quickBookingForm');
    if (!form) return;

    const mealPlanSelect = document.getElementById('qbMealPlan');
    const checkInInput = document.getElementById('qbCheckIn');
    const checkOutInput = document.getElementById('qbCheckOut');
    const adultsSelect = document.getElementById('qbAdults');
    const childrenSelect = document.getElementById('qbChildren');

    // Update calculation when inputs change
    const recalculate = () => {
        updateQuickBookingSummary(room);
    };

    mealPlanSelect?.addEventListener('change', recalculate);
    checkInInput?.addEventListener('change', () => {
        // Update check-out minimum date
        if (checkInInput.value) {
            const nextDay = new Date(checkInInput.value);
            nextDay.setDate(nextDay.getDate() + 1);
            const minCheckOut = nextDay.toISOString().split('T')[0];
            if (checkOutInput) {
                checkOutInput.min = minCheckOut;
                if (checkOutInput.value && checkOutInput.value <= checkInInput.value) {
                    checkOutInput.value = minCheckOut;
                }
            }
        }
        recalculate();
    });
    checkOutInput?.addEventListener('change', recalculate);
    adultsSelect?.addEventListener('change', recalculate);
    childrenSelect?.addEventListener('change', recalculate);

    // Pre-fill from URL params if available
    const params = new URLSearchParams(window.location.search);
    if (params.get('checkIn') && checkInInput) checkInInput.value = params.get('checkIn');
    if (params.get('checkOut') && checkOutInput) checkOutInput.value = params.get('checkOut');
    if (params.get('mealPlan') && mealPlanSelect) mealPlanSelect.value = params.get('mealPlan');
    if (params.get('adults') && adultsSelect) adultsSelect.value = params.get('adults');
    if (params.get('children') && childrenSelect) childrenSelect.value = params.get('children');

    // Initial calculation
    recalculate();

    // Form submission - redirect to booking page with params
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const roomId = document.getElementById('qbRoomId')?.value || room.id;
        const roomType = document.getElementById('qbRoomType')?.value || room.type;
        const mealPlan = mealPlanSelect?.value || 'halfBoard';
        const checkIn = checkInInput?.value || '';
        const checkOut = checkOutInput?.value || '';
        const adults = adultsSelect?.value || '1';
        const children = childrenSelect?.value || '0';

        // Validation
        if (!checkIn || !checkOut) {
            if (typeof showToast === 'function') {
                showToast('Please select check-in and check-out dates.', 'warning');
            } else {
                alert('Please select check-in and check-out dates.');
            }
            return;
        }

        if (new Date(checkOut) <= new Date(checkIn)) {
            if (typeof showToast === 'function') {
                showToast('Check-out date must be after check-in date.', 'warning');
            } else {
                alert('Check-out date must be after check-in date.');
            }
            return;
        }

        // Build booking page URL with params
        const bookingParams = new URLSearchParams({
            roomId,
            roomType,
            mealPlan,
            checkIn,
            checkOut,
            adults,
            children
        });

        window.location.href = `booking.html?${bookingParams.toString()}`;
    });
}

/**
 * Update the quick booking summary with calculated totals
 */
function updateQuickBookingSummary(room) {
    const mealPlan = document.getElementById('qbMealPlan')?.value || 'halfBoard';
    const checkIn = document.getElementById('qbCheckIn')?.value;
    const checkOut = document.getElementById('qbCheckOut')?.value;

    // Get price per night based on meal plan
    let pricePerNight = 0;
    switch (mealPlan) {
        case 'roomOnly':
            pricePerNight = room.pricePlans?.roomOnly || 0;
            break;
        case 'halfBoard':
            pricePerNight = room.pricePlans?.halfBoard || 0;
            break;
        case 'fullBoard':
            pricePerNight = room.pricePlans?.fullBoard || 0;
            break;
    }

    // Calculate nights
    let nights = 0;
    if (checkIn && checkOut) {
        nights = typeof calculateNights === 'function'
            ? calculateNights(checkIn, checkOut)
            : Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24));
        if (nights < 0) nights = 0;
    }

    const total = nights * pricePerNight;

    // Format prices
    const fmtPrice = (amount) => {
        return typeof formatCurrency === 'function'
            ? formatCurrency(amount)
            : `Rs. ${amount.toLocaleString()}`;
    };

    // Update display
    const priceEl = document.getElementById('qbPricePerNight');
    const nightsEl = document.getElementById('qbNights');
    const totalEl = document.getElementById('qbTotal');

    if (priceEl) priceEl.textContent = fmtPrice(pricePerNight);
    if (nightsEl) nightsEl.textContent = nights;
    if (totalEl) totalEl.textContent = fmtPrice(total);
}

// ============================================================
// SIMILAR ROOMS
// ============================================================

/**
 * Render 3 similar rooms at the bottom of room details page
 */
function renderSimilarRooms(currentRoom) {
    const grid = document.getElementById('similarRoomsGrid');
    if (!grid) return;

    // Find rooms of the same type, exclude current room
    let similar = roomsData.filter(r => r.type === currentRoom.type && r.id !== currentRoom.id);

    // If not enough of same type, include other types
    if (similar.length < 3) {
        const others = roomsData.filter(r => r.id !== currentRoom.id && r.type !== currentRoom.type);
        similar = [...similar, ...others];
    }

    // Take first 3
    const displayRooms = similar.slice(0, 3);

    if (displayRooms.length === 0) {
        const section = document.getElementById('similarRoomsSection');
        if (section) section.style.display = 'none';
        return;
    }

    grid.innerHTML = displayRooms.map(room => createRoomCard(room)).join('');
}

// ============================================================
// UTILITY FUNCTIONS
// ============================================================

/**
 * Get today's date as YYYY-MM-DD string
 */
function getTodayDate() {
    return new Date().toISOString().split('T')[0];
}

/**
 * Get tomorrow's date as YYYY-MM-DD string
 */
function getTomorrowDate() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
}

/**
 * Format a date string for display (e.g., "2026-04-21" -> "Apr 21, 2026")
 */
function formatDateDisplay(dateStr) {
    if (!dateStr) return '';
    try {
        const date = new Date(dateStr + 'T00:00:00');
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    } catch {
        return dateStr;
    }
}
