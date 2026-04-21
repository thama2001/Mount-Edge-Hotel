# Mount Edge Hotel - Website & Booking System

A modern, responsive hotel booking website for **Mount Edge Hotel**, Nuwara Eliya, Sri Lanka. Built with HTML5, CSS3, and vanilla JavaScript — designed for deployment on **GitHub Pages**.

## Hotel Details

- **Name:** Mount Edge Hotel
- **Address:** No.73, Dharmapalapura, Blackpool, Nuwara Eliya, Sri Lanka
- **Phone:** +94 77 765 9300
- **Email:** mountedgehotel.lk@gmail.com

## Features

- 11 complete pages (Home, Rooms, Room Details, Booking, Facilities, Gallery, About, Contact, Admin, Confirmation, Terms)
- 20 rooms across 3 types (Single, Double, Triple) with 3 meal plans each
- Live booking price calculator with automatic night counting
- Room availability display and filtering
- Admin dashboard with booking management, room management, guest directory, and revenue analytics
- Responsive design for mobile, tablet, and desktop
- Gallery with lightbox and category filtering
- FAQ accordion, testimonials carousel, and newsletter signup
- WhatsApp integration and Google Maps embed
- Payment-ready architecture (Stripe, PayHere, PayPal integration guides included)
- localStorage fallback when backend is not connected

## Project Structure

```
/
├── index.html              # Home page
├── rooms.html              # All rooms listing
├── room-details.html       # Individual room details
├── booking.html            # Booking form
├── confirmation.html       # Booking confirmation
├── facilities.html         # Hotel facilities
├── gallery.html            # Photo gallery
├── about.html              # About the hotel
├── contact.html            # Contact form & info
├── admin.html              # Admin dashboard
├── terms.html              # Terms, cancellation, privacy
├── css/
│   ├── style.css           # Main stylesheet (3300+ lines)
│   └── responsive.css      # Responsive breakpoints
├── js/
│   ├── config.js           # Configuration (Supabase, Firebase, payment keys)
│   ├── main.js             # Core functionality (nav, toast, lightbox, utils)
│   ├── rooms.js            # Room listing & detail page logic
│   ├── booking.js          # Booking form, validation, summary, confirmation
│   └── admin.js            # Admin dashboard (login, CRUD, analytics)
├── data/
│   └── rooms.json          # 20 rooms with full details
├── images/
│   ├── hotel/              # Hotel exterior & interior
│   ├── rooms/              # Room photos
│   ├── bathrooms/          # Bathroom photos
│   └── gallery/            # General gallery images
└── README.md
```

## Room Pricing (LKR per night)

| Room Type | Room Only | Half Board | Full Board |
|-----------|-----------|------------|------------|
| Single    | Rs. 12,000 | Rs. 15,000 | Rs. 18,000 |
| Double    | Rs. 15,500 | Rs. 18,500 | Rs. 24,500 |
| Triple    | Rs. 18,000 | Rs. 22,500 | Rs. 24,500 |

## Deployment to GitHub Pages

### Step 1: Create GitHub Repository

```bash
cd hotel
git init
git add .
git commit -m "Initial commit: Mount Edge Hotel website"
git branch -M main
git remote add origin https://github.com/thama2001/Mount-Edge-Hotel.git
git push -u origin main
```

### Step 2: Enable GitHub Pages

1. Go to your repository on GitHub
2. Click **Settings** > **Pages**
3. Under "Source", select **Deploy from a branch**
4. Select `main` branch and `/ (root)` folder
5. Click **Save**
6. Your site will be live at `https://thama2001.github.io/Mount-Edge-Hotel/`

### Step 3: Verify

- All pages should load correctly
- Images should display
- Navigation links should work
- Booking form should save to localStorage (until backend is connected)

## Connecting Supabase Backend

### Step 1: Create Supabase Project

1. Sign up at [supabase.com](https://supabase.com)
2. Create a new project
3. Note your **Project URL** and **anon/public key**

### Step 2: Create Database Tables

Run this SQL in the Supabase SQL Editor:

```sql
-- Bookings table
CREATE TABLE bookings (
    id BIGSERIAL PRIMARY KEY,
    booking_id TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    nationality TEXT,
    nic_passport TEXT,
    check_in DATE NOT NULL,
    check_out DATE NOT NULL,
    adults INTEGER DEFAULT 1,
    children INTEGER DEFAULT 0,
    room_type TEXT NOT NULL,
    room_preference TEXT,
    meal_plan TEXT NOT NULL,
    meal_plan_label TEXT,
    special_requests TEXT,
    nights INTEGER,
    price_per_night NUMERIC,
    total_amount NUMERIC,
    status TEXT DEFAULT 'pending',
    payment_status TEXT DEFAULT 'unpaid',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contact inquiries table
CREATE TABLE inquiries (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    subject TEXT,
    message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Newsletter subscribers
CREATE TABLE subscribers (
    id BIGSERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    subscribed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscribers ENABLE ROW LEVEL SECURITY;

-- Policies (allow inserts from anonymous users, reads require auth)
CREATE POLICY "Allow anonymous inserts" ON bookings FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow anonymous inserts" ON inquiries FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow anonymous inserts" ON subscribers FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow authenticated reads" ON bookings FOR SELECT USING (auth.role() = 'authenticated');
```

### Step 3: Update Configuration

Edit `js/config.js`:

```javascript
supabase: {
    url: 'https://your-project.supabase.co',
    anonKey: 'your-anon-key-here',
    enabled: true  // Change to true
}
```

### Step 4: Add Supabase CDN Script

Add this to your HTML files before `config.js`:

```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
```

## Firebase Alternative

If you prefer Firebase over Supabase:

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable Firestore Database
3. Update `js/config.js` with your Firebase config and set `firebase.enabled: true`
4. Add Firebase CDN scripts to HTML files
5. The `main.js` helper functions will automatically use Firebase when enabled

## Payment Integration

The booking system is **payment-ready** but does not include payment processing in the frontend (for security). To add payments:

### Option A: Stripe (International)

1. Create a Stripe account at [stripe.com](https://stripe.com)
2. Deploy a serverless function (Netlify Functions / Vercel API Routes) that:
   - Receives booking details from the frontend
   - Creates a Stripe Checkout Session using your **secret key**
   - Returns the checkout URL
3. Update `js/config.js` with your Stripe publishable key and serverless function URL
4. The frontend will redirect to Stripe for secure payment

### Option B: PayHere (Sri Lanka)

1. Create a PayHere merchant account at [payhere.lk](https://www.payhere.lk)
2. Set up server-side hash generation (required for security)
3. Include PayHere JS SDK and configure the payment object
4. Update `js/config.js` with your merchant ID

### Option C: PayPal

1. Create a PayPal developer account
2. Use PayPal JS SDK buttons
3. Set up server-side order creation and verification

**Security Reminder:** Never place secret/private keys in frontend JavaScript files. Always use serverless functions or a backend server for payment processing.

## Admin Dashboard

Access the admin dashboard at `/admin.html`:

- **Demo credentials:** admin / mountedge2024
- **Features:** View/filter/export bookings, manage rooms, guest directory, revenue analytics
- Click "Load Sample Data" to populate demo bookings for testing

**Production:** Replace the demo login with Supabase Auth or Firebase Auth for secure authentication.

## Customization

- **Hotel details:** Edit `js/config.js`
- **Room data:** Edit `data/rooms.json`
- **Room pricing:** Edit both `data/rooms.json` and `js/booking.js` (PRICE_DATA object)
- **Colors/fonts:** Edit CSS custom properties at the top of `css/style.css`
- **Images:** Replace files in the `images/` folders
- **Content:** Edit the HTML files directly

## Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+
- Mobile browsers (iOS Safari, Chrome for Android)

## License

This project is built for Mount Edge Hotel. All rights reserved.
