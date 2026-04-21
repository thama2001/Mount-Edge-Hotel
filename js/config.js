// Mount Edge Hotel - Configuration
// Replace these values with your actual credentials

const CONFIG = {
    // Hotel Info
    hotel: {
        name: 'Mount Edge Hotel',
        tagline: 'Your Peaceful Retreat in the Hills of Nuwara Eliya',
        address: 'No.73, Dharmapalapura, Blackpool, Nuwara Eliya, Sri Lanka',
        phone: '+94 77 765 9300',
        email: 'mountedgehotel.lk@gmail.com',
        whatsapp: '+94777659300',
        checkIn: '2:00 PM',
        checkOut: '11:00 AM',
        currency: 'LKR',
        currencySymbol: 'Rs.',
        totalRooms: 20
    },

    // Supabase Configuration
    // Sign up at https://supabase.com and create a project
    supabase: {
        url: 'YOUR_SUPABASE_URL',
        anonKey: 'YOUR_SUPABASE_ANON_KEY',
        // Set to true once you've configured Supabase
        enabled: false
    },

    // Firebase Configuration (alternative to Supabase)
    firebase: {
        apiKey: 'YOUR_FIREBASE_API_KEY',
        authDomain: 'YOUR_PROJECT.firebaseapp.com',
        projectId: 'YOUR_PROJECT_ID',
        storageBucket: 'YOUR_PROJECT.appspot.com',
        messagingSenderId: 'YOUR_SENDER_ID',
        appId: 'YOUR_APP_ID',
        enabled: false
    },

    // Payment Configuration
    payment: {
        // Stripe (recommended for international)
        stripe: {
            publishableKey: 'YOUR_STRIPE_PUBLISHABLE_KEY',
            // NEVER put secret key here - use serverless function
            backendUrl: 'YOUR_SERVERLESS_FUNCTION_URL',
            enabled: false
        },
        // PayHere (recommended for Sri Lanka)
        payhere: {
            merchantId: 'YOUR_PAYHERE_MERCHANT_ID',
            sandbox: true,
            // Use sandbox for testing
            enabled: false
        }
    },

    // Admin credentials (for demo only - use proper auth in production)
    admin: {
        username: 'admin',
        // In production, use Supabase Auth or Firebase Auth
        password: 'mountedge2024'
    },

    // Google Maps
    maps: {
        embedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3957.5!2d80.7667!3d6.9497!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNsKwNTYnNTkuMCJOIDgwwrA0NicwMC4wIkU!5e0!3m2!1sen!2slk!4v1'
    }
};

// Storage Keys
const STORAGE_KEYS = {
    bookings: 'mountedge_bookings',
    adminAuth: 'mountedge_admin_auth',
    cart: 'mountedge_cart'
};
