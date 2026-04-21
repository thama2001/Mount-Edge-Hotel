/**
 * booking.js - Mount Edge Hotel
 * Handles the Booking page (booking.html) and Confirmation page (confirmation.html)
 * Dependencies: config.js, main.js
 */

// ============================================================
// Price data
// ============================================================
const PRICE_DATA = {
    Single: { roomOnly: 12000, halfBoard: 15000, fullBoard: 18000 },
    Double: { roomOnly: 15500, halfBoard: 18500, fullBoard: 24500 },
    Triple: { roomOnly: 18000, halfBoard: 22500, fullBoard: 24500 }
};

const MEAL_PLAN_LABELS = {
    roomOnly: 'Room Only',
    halfBoard: 'Half Board (B&D)',
    fullBoard: 'Full Board (B/L/D)'
};

// ============================================================
// Initialization
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    const bookingForm = document.getElementById('bookingForm');
    const confirmationContent = document.getElementById('confirmationContent');

    if (bookingForm) {
        initBookingPage();
    }

    if (confirmationContent) {
        initConfirmationPage();
    }
});

// ============================================================
// BOOKING PAGE
// ============================================================
async function initBookingPage() {
    setMinDates();
    prefillFromURL();
    attachBookingListeners();
    await loadAvailableRooms();
}

/**
 * Set minimum dates for check-in (today) and check-out (tomorrow)
 */
function setMinDates() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const checkInEl = document.getElementById('checkIn');
    const checkOutEl = document.getElementById('checkOut');

    if (checkInEl) checkInEl.min = formatDateInput(today);
    if (checkOutEl) checkOutEl.min = formatDateInput(tomorrow);
}

function formatDateInput(date) {
    return date.toISOString().split('T')[0];
}

/**
 * Pre-fill form from URL query parameters
 */
function prefillFromURL() {
    const params = getQueryParams();

    if (params.type) {
        const roomTypeEl = document.getElementById('roomType');
        if (roomTypeEl) roomTypeEl.value = params.type;
    }
    if (params.mealPlan) {
        const mealEl = document.getElementById('mealPlan');
        if (mealEl) mealEl.value = params.mealPlan;
    }
    if (params.checkIn) {
        const el = document.getElementById('checkIn');
        if (el) el.value = params.checkIn;
    }
    if (params.checkOut) {
        const el = document.getElementById('checkOut');
        if (el) el.value = params.checkOut;
    }
    if (params.adults) {
        const el = document.getElementById('adults');
        if (el) el.value = params.adults;
    }
    if (params.children) {
        const el = document.getElementById('children');
        if (el) el.value = params.children;
    }
    if (params.roomId) {
        // Store for room preference pre-selection
        window._prefillRoomId = params.roomId;
    }

    // Trigger summary update after prefill
    setTimeout(updateBookingSummary, 100);
}

/**
 * Load available rooms to populate room preference dropdown
 */
async function loadAvailableRooms() {
    try {
        const response = await fetch('data/rooms.json');
        const rooms = await response.json();
        window._allRooms = rooms;
        updateRoomPreferences();
    } catch (e) {
        console.log('Could not load rooms data:', e.message);
    }
}

/**
 * Update room preference dropdown based on selected room type
 */
function updateRoomPreferences() {
    const roomType = document.getElementById('roomType')?.value;
    const prefSelect = document.getElementById('roomPreference');
    if (!prefSelect || !window._allRooms) return;

    prefSelect.innerHTML = '<option value="">No preference</option>';

    const filtered = window._allRooms.filter(r =>
        (!roomType || r.type === roomType) && r.available
    );

    filtered.forEach(room => {
        const option = document.createElement('option');
        option.value = room.roomNumber;
        option.textContent = `Room ${room.roomNumber} - ${room.type} (${room.view})`;
        prefSelect.appendChild(option);
    });

    // Pre-select if we have a prefill room ID
    if (window._prefillRoomId) {
        const room = window._allRooms.find(r => r.id === window._prefillRoomId);
        if (room) {
            prefSelect.value = room.roomNumber;
            window._prefillRoomId = null;
        }
    }
}

/**
 * Attach all event listeners for live updates
 */
function attachBookingListeners() {
    const fields = ['roomType', 'mealPlan', 'checkIn', 'checkOut', 'adults', 'children'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', updateBookingSummary);
    });

    // Room type change also updates room preferences
    const roomTypeEl = document.getElementById('roomType');
    if (roomTypeEl) {
        roomTypeEl.addEventListener('change', updateRoomPreferences);
    }

    // Check-in change adjusts check-out min
    const checkInEl = document.getElementById('checkIn');
    if (checkInEl) {
        checkInEl.addEventListener('change', () => {
            const checkOutEl = document.getElementById('checkOut');
            if (checkInEl.value && checkOutEl) {
                const nextDay = new Date(checkInEl.value);
                nextDay.setDate(nextDay.getDate() + 1);
                checkOutEl.min = formatDateInput(nextDay);
                if (checkOutEl.value && checkOutEl.value <= checkInEl.value) {
                    checkOutEl.value = formatDateInput(nextDay);
                }
            }
        });
    }

    // Form submission
    const form = document.getElementById('bookingForm');
    if (form) {
        form.addEventListener('submit', handleBookingSubmit);
    }
}

/**
 * Update booking summary panel in real-time
 */
function updateBookingSummary() {
    const roomType = document.getElementById('roomType')?.value;
    const mealPlan = document.getElementById('mealPlan')?.value;
    const checkIn = document.getElementById('checkIn')?.value;
    const checkOut = document.getElementById('checkOut')?.value;
    const adults = document.getElementById('adults')?.value || '1';
    const children = document.getElementById('children')?.value || '0';

    const summaryDetails = document.getElementById('summaryDetails');
    const summaryPlaceholder = document.querySelector('.summary-placeholder');

    if (!roomType || !mealPlan) {
        if (summaryDetails) summaryDetails.style.display = 'none';
        if (summaryPlaceholder) summaryPlaceholder.style.display = '';
        return;
    }

    if (summaryDetails) summaryDetails.style.display = '';
    if (summaryPlaceholder) summaryPlaceholder.style.display = 'none';

    // Get price
    const pricePerNight = PRICE_DATA[roomType]?.[mealPlan] || 0;
    let nights = 0;
    let total = 0;

    if (checkIn && checkOut) {
        nights = calculateNights(checkIn, checkOut);
        if (nights > 0) {
            total = nights * pricePerNight;
        }
    }

    // Update summary fields
    setTextById('summaryRoomType', `${roomType} Room`);
    setTextById('summaryMealPlan', MEAL_PLAN_LABELS[mealPlan] || mealPlan);
    setTextById('summaryCheckIn', checkIn ? formatDate(checkIn) : '-');
    setTextById('summaryCheckOut', checkOut ? formatDate(checkOut) : '-');
    setTextById('summaryNights', nights > 0 ? `${nights} night${nights > 1 ? 's' : ''}` : '-');
    setTextById('summaryGuests', `${adults} Adult${adults > 1 ? 's' : ''}${children > 0 ? `, ${children} Child${children > 1 ? 'ren' : ''}` : ''}`);
    setTextById('summaryPricePerNight', formatCurrency(pricePerNight));
    setTextById('summaryTotal', nights > 0 ? formatCurrency(total) : 'Rs. 0');
}

function setTextById(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

/**
 * Validate the booking form
 */
function validateBookingForm() {
    let valid = true;
    clearErrors();

    const fullName = document.getElementById('fullName');
    const email = document.getElementById('email');
    const phone = document.getElementById('phone');
    const nationality = document.getElementById('nationality');
    const nicPassport = document.getElementById('nicPassport');
    const checkIn = document.getElementById('checkIn');
    const checkOut = document.getElementById('checkOut');
    const roomType = document.getElementById('roomType');
    const mealPlan = document.getElementById('mealPlan');
    const agreeTerms = document.getElementById('agreeTerms');

    // Full name
    if (!fullName.value.trim()) {
        showFieldError('fullNameError', 'Please enter your full name.');
        valid = false;
    }

    // Email
    if (!email.value.trim()) {
        showFieldError('emailError', 'Please enter your email address.');
        valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        showFieldError('emailError', 'Please enter a valid email address.');
        valid = false;
    }

    // Phone
    if (!phone.value.trim()) {
        showFieldError('phoneError', 'Please enter your phone number.');
        valid = false;
    } else if (!/^[\+]?[\d\s\-()]{7,20}$/.test(phone.value.trim())) {
        showFieldError('phoneError', 'Please enter a valid phone number.');
        valid = false;
    }

    // Nationality
    if (!nationality.value) {
        showFieldError('nationalityError', 'Please select your nationality.');
        valid = false;
    }

    // NIC/Passport
    if (!nicPassport.value.trim()) {
        showFieldError('nicPassportError', 'Please enter your NIC or Passport number.');
        valid = false;
    }

    // Check-in
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (!checkIn.value) {
        showFieldError('checkInError', 'Please select a check-in date.');
        valid = false;
    } else if (new Date(checkIn.value) < today) {
        showFieldError('checkInError', 'Check-in date cannot be in the past.');
        valid = false;
    }

    // Check-out
    if (!checkOut.value) {
        showFieldError('checkOutError', 'Please select a check-out date.');
        valid = false;
    } else if (checkIn.value && checkOut.value <= checkIn.value) {
        showFieldError('checkOutError', 'Check-out must be after check-in.');
        valid = false;
    }

    // Room type
    if (!roomType.value) {
        showFieldError('roomTypeError', 'Please select a room type.');
        valid = false;
    }

    // Meal plan
    if (!mealPlan.value) {
        showFieldError('mealPlanError', 'Please select a meal plan.');
        valid = false;
    }

    // Terms
    if (!agreeTerms.checked) {
        showFieldError('agreeTermsError', 'You must agree to the terms and conditions.');
        valid = false;
    }

    return valid;
}

function showFieldError(errorId, message) {
    const el = document.getElementById(errorId);
    if (el) {
        el.textContent = message;
        el.style.display = 'block';
    }
}

function clearErrors() {
    document.querySelectorAll('.form-error').forEach(el => {
        el.textContent = '';
        el.style.display = 'none';
    });
}

/**
 * Handle booking form submission
 */
async function handleBookingSubmit(e) {
    e.preventDefault();

    if (!validateBookingForm()) {
        showToast('Please fix the errors in the form.', 'error');
        // Scroll to first error
        const firstError = document.querySelector('.form-error[style*="block"]');
        if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
    }

    const submitBtn = document.getElementById('submitBooking');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Processing...';
    submitBtn.disabled = true;

    try {
        const roomType = document.getElementById('roomType').value;
        const mealPlan = document.getElementById('mealPlan').value;
        const checkIn = document.getElementById('checkIn').value;
        const checkOut = document.getElementById('checkOut').value;
        const adults = parseInt(document.getElementById('adults').value);
        const children = parseInt(document.getElementById('children').value);
        const nights = calculateNights(checkIn, checkOut);
        const pricePerNight = PRICE_DATA[roomType]?.[mealPlan] || 0;
        const totalAmount = nights * pricePerNight;

        const booking = {
            bookingId: generateBookingId(),
            fullName: document.getElementById('fullName').value.trim(),
            email: document.getElementById('email').value.trim(),
            phone: document.getElementById('phone').value.trim(),
            nationality: document.getElementById('nationality').value,
            nicPassport: document.getElementById('nicPassport').value.trim(),
            checkIn: checkIn,
            checkOut: checkOut,
            adults: adults,
            children: children,
            roomType: roomType,
            roomPreference: document.getElementById('roomPreference')?.value || '',
            mealPlan: mealPlan,
            mealPlanLabel: MEAL_PLAN_LABELS[mealPlan],
            specialRequests: document.getElementById('specialRequests')?.value.trim() || '',
            nights: nights,
            pricePerNight: pricePerNight,
            totalAmount: totalAmount,
            status: 'pending',
            paymentStatus: 'unpaid',
            createdAt: new Date().toISOString()
        };

        // Save booking
        await saveBooking(booking);

        // Redirect to confirmation page
        window.location.href = `confirmation.html?bookingId=${booking.bookingId}`;
    } catch (error) {
        console.error('Booking error:', error);
        showToast('Something went wrong. Please try again.', 'error');
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

/**
 * Save booking to Supabase or localStorage
 */
async function saveBooking(booking) {
    // Try Supabase first
    if (typeof CONFIG !== 'undefined' && CONFIG.supabase?.enabled) {
        try {
            await supabaseInsert('bookings', booking);
            return;
        } catch (e) {
            console.warn('Supabase save failed, falling back to localStorage:', e);
        }
    }

    // Fallback to localStorage
    const bookings = JSON.parse(localStorage.getItem(STORAGE_KEYS.bookings) || '[]');
    bookings.push(booking);
    localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(bookings));
}

// ============================================================
// CONFIRMATION PAGE
// ============================================================
function initConfirmationPage() {
    const params = getQueryParams();
    const bookingId = params.bookingId;
    const container = document.getElementById('confirmationContent');

    if (!bookingId || !container) {
        if (container) {
            container.innerHTML = `
                <div class="confirmation-error">
                    <h2>Booking Not Found</h2>
                    <p>We could not find a booking with the provided reference. Please check your booking ID or contact us.</p>
                    <a href="booking.html" class="btn btn-primary">Make a New Booking</a>
                    <a href="contact.html" class="btn btn-secondary">Contact Us</a>
                </div>
            `;
        }
        return;
    }

    loadBookingConfirmation(bookingId, container);
}

/**
 * Load and display booking confirmation
 */
async function loadBookingConfirmation(bookingId, container) {
    let booking = null;

    // Try Supabase
    if (typeof CONFIG !== 'undefined' && CONFIG.supabase?.enabled) {
        try {
            const results = await supabaseSelect('bookings', { bookingId });
            if (results?.length) booking = results[0];
        } catch (e) {
            console.warn('Supabase fetch failed:', e);
        }
    }

    // Fallback to localStorage
    if (!booking) {
        const bookings = JSON.parse(localStorage.getItem(STORAGE_KEYS.bookings) || '[]');
        booking = bookings.find(b => b.bookingId === bookingId);
    }

    if (!booking) {
        container.innerHTML = `
            <div class="confirmation-error">
                <h2>Booking Not Found</h2>
                <p>We could not find booking <strong>${bookingId}</strong>. It may have expired or the link may be incorrect.</p>
                <a href="booking.html" class="btn btn-primary">Make a New Booking</a>
                <a href="contact.html" class="btn btn-secondary">Contact Us</a>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="confirmation-success">
            <div class="confirmation-icon">&#10003;</div>
            <h2>Booking Confirmed!</h2>
            <p>Thank you, <strong>${booking.fullName}</strong>. Your reservation has been received.</p>
            <div class="booking-id-display">
                <span>Booking Reference</span>
                <strong>${booking.bookingId}</strong>
            </div>
        </div>

        <div class="confirmation-details">
            <div class="confirmation-card">
                <h3>Guest Information</h3>
                <div class="detail-row"><span>Name</span><strong>${booking.fullName}</strong></div>
                <div class="detail-row"><span>Email</span><strong>${booking.email}</strong></div>
                <div class="detail-row"><span>Phone</span><strong>${booking.phone}</strong></div>
                <div class="detail-row"><span>Nationality</span><strong>${booking.nationality}</strong></div>
                <div class="detail-row"><span>NIC/Passport</span><strong>${booking.nicPassport}</strong></div>
            </div>

            <div class="confirmation-card">
                <h3>Stay Details</h3>
                <div class="detail-row"><span>Room Type</span><strong>${booking.roomType} Room</strong></div>
                ${booking.roomPreference ? `<div class="detail-row"><span>Room #</span><strong>${booking.roomPreference}</strong></div>` : ''}
                <div class="detail-row"><span>Meal Plan</span><strong>${booking.mealPlanLabel || booking.mealPlan}</strong></div>
                <div class="detail-row"><span>Check-in</span><strong>${formatDate(booking.checkIn)}</strong></div>
                <div class="detail-row"><span>Check-out</span><strong>${formatDate(booking.checkOut)}</strong></div>
                <div class="detail-row"><span>Duration</span><strong>${booking.nights} night${booking.nights > 1 ? 's' : ''}</strong></div>
                <div class="detail-row"><span>Guests</span><strong>${booking.adults} Adult${booking.adults > 1 ? 's' : ''}${booking.children > 0 ? `, ${booking.children} Child${booking.children > 1 ? 'ren' : ''}` : ''}</strong></div>
                ${booking.specialRequests ? `<div class="detail-row"><span>Special Requests</span><strong>${booking.specialRequests}</strong></div>` : ''}
            </div>

            <div class="confirmation-card">
                <h3>Payment Summary</h3>
                <div class="detail-row"><span>Price per Night</span><strong>${formatCurrency(booking.pricePerNight)}</strong></div>
                <div class="detail-row"><span>Nights</span><strong>${booking.nights}</strong></div>
                <div class="detail-row detail-total"><span>Total Amount</span><strong>${formatCurrency(booking.totalAmount)}</strong></div>
                <div class="detail-row"><span>Payment Status</span><strong class="status-badge status-${booking.paymentStatus}">${booking.paymentStatus === 'unpaid' ? 'Pay at Check-in' : 'Paid'}</strong></div>
                <div class="detail-row"><span>Booking Status</span><strong class="status-badge status-${booking.status}">${booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}</strong></div>
            </div>
        </div>

        <div class="confirmation-note">
            <p>A confirmation will be sent to <strong>${booking.email}</strong>. Please present your booking reference at check-in.</p>
            <p><strong>Check-in:</strong> 2:00 PM | <strong>Check-out:</strong> 11:00 AM</p>
        </div>

        <div class="confirmation-actions">
            <button class="btn btn-primary" onclick="window.print()">Print Booking</button>
            <a href="index.html" class="btn btn-secondary">Return to Home</a>
            <a href="https://wa.me/94777659300?text=Hi%2C%20I%20have%20a%20booking%20${booking.bookingId}" class="btn btn-whatsapp" target="_blank" rel="noopener noreferrer">Contact via WhatsApp</a>
        </div>

        <!--
        ============================================================
        EMAIL NOTIFICATION INTEGRATION
        ============================================================
        To send confirmation emails, set up one of the following:

        1. Supabase Edge Function:
           - Create a function triggered by new rows in the 'bookings' table
           - Use the Supabase 'pg_net' extension or a third-party email service
           - Example services: SendGrid, Mailgun, Resend

        2. Firebase Cloud Function:
           - Trigger on Firestore document creation in 'bookings' collection
           - Use Firebase Extensions like "Trigger Email"
           - Or use nodemailer with a Cloud Function

        3. Serverless (Netlify/Vercel):
           - Create an API endpoint that accepts booking data
           - Send email using nodemailer or email API
           - Call this endpoint after saving the booking
        ============================================================
        -->
    `;
}

/*
============================================================
PAYMENT INTEGRATION NOTES
============================================================

This booking system is designed to be payment-ready. The booking
is saved first, then payment can be processed. Here's how to
integrate different payment providers:

--- STRIPE ---
1. Create a serverless function (Netlify/Vercel/AWS Lambda)
2. The function creates a Stripe Checkout Session with:
   - line_items: [{ price_data: { currency: 'lkr', unit_amount: totalAmount * 100, product_data: { name: 'Hotel Booking' } }, quantity: 1 }]
   - success_url: 'https://yoursite.com/confirmation.html?bookingId={BOOKING_ID}&payment=success'
   - cancel_url: 'https://yoursite.com/booking.html?payment=cancelled'
3. Frontend calls the serverless function and redirects to session.url
4. On success, update booking paymentStatus to 'paid'

Backend function example (Node.js):
```
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
exports.handler = async (event) => {
    const { bookingId, amount, description } = JSON.parse(event.body);
    const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{ price_data: { currency: 'lkr', unit_amount: amount * 100, product_data: { name: description } }, quantity: 1 }],
        mode: 'payment',
        success_url: `${process.env.SITE_URL}/confirmation.html?bookingId=${bookingId}&payment=success`,
        cancel_url: `${process.env.SITE_URL}/booking.html?payment=cancelled`,
    });
    return { statusCode: 200, body: JSON.stringify({ url: session.url }) };
};
```

--- PAYHERE (Sri Lanka) ---
1. Sign up at payhere.lk and get merchant credentials
2. Include PayHere JS SDK in your HTML:
   <script src="https://www.payhere.lk/lib/payhere.min.js"></script>
3. Configure payment object and call payhere.startPayment(payment)
4. Set up server-side notify_url to verify payment hash
5. IMPORTANT: Payment hash must be generated server-side using merchant_secret

--- PAYPAL ---
1. Create PayPal app at developer.paypal.com
2. Use PayPal JS SDK buttons
3. Create order on server, capture on client
4. Verify payment via PayPal webhook or API

SECURITY NOTE: NEVER place secret keys in frontend code.
Always use serverless functions or a backend server for
payment processing. The frontend should only handle redirects
and display payment status.
============================================================
*/
