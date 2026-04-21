// ============================================================
// Mount Edge Hotel - Main JavaScript
// Loaded on every page
// ============================================================

// ----------------------------------------------------------
// 1. Navigation
// ----------------------------------------------------------

const initNavigation = () => {
    const nav = document.querySelector('nav, .navbar, header');
    const hamburger = document.querySelector('.hamburger, .menu-toggle, .nav-toggle');
    const mobileMenu = document.querySelector('.nav-links, .nav-menu, .mobile-menu');

    // Sticky nav - add .nav-scrolled when scrolled past 50px
    if (nav) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                nav.classList.add('nav-scrolled');
            } else {
                nav.classList.remove('nav-scrolled');
            }
        });
    }

    // Mobile hamburger toggle
    if (hamburger && mobileMenu) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            mobileMenu.classList.toggle('active');
            document.body.classList.toggle('menu-open');
        });

        // Close mobile menu when clicking a link
        mobileMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                mobileMenu.classList.remove('active');
                document.body.classList.remove('menu-open');
            });
        });
    }

    // Active page highlighting based on current URL
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-links a, .nav-menu a').forEach(link => {
        const linkPath = link.getAttribute('href')?.split('/').pop();
        if (linkPath === currentPath) {
            link.classList.add('active');
        }
    });
};

// ----------------------------------------------------------
// 2. Smooth Scrolling for Anchor Links
// ----------------------------------------------------------

const initSmoothScrolling = () => {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', (e) => {
            const targetId = anchor.getAttribute('href');
            if (targetId === '#') return;

            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
};

// ----------------------------------------------------------
// 3. Scroll Animations (IntersectionObserver)
// ----------------------------------------------------------

const initScrollAnimations = () => {
    const animatedElements = document.querySelectorAll('.animate-on-scroll');
    if (animatedElements.length === 0) return;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-visible');
                    observer.unobserve(entry.target);
                }
            });
        },
        {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        }
    );

    animatedElements.forEach(el => observer.observe(el));
};

// ----------------------------------------------------------
// 4. Seasonal / Promo Banner
// ----------------------------------------------------------

const initPromoBanner = () => {
    const BANNER_KEY = 'mountedge_promo_dismissed';

    // Don't show if already dismissed this session
    if (sessionStorage.getItem(BANNER_KEY)) return;

    const banner = document.createElement('div');
    banner.className = 'promo-banner';
    banner.innerHTML = `
        <div class="promo-banner-content">
            <span class="promo-text">
                <strong>Special Offer:</strong> 15% off for bookings in April & May! Use code: <strong>HILLSIDE15</strong>
            </span>
            <button class="promo-dismiss" aria-label="Dismiss banner">&times;</button>
        </div>
    `;

    // Styles
    Object.assign(banner.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        right: '0',
        zIndex: '10000',
        background: 'linear-gradient(90deg, #2d6a4f, #40916c)',
        color: '#fff',
        padding: '10px 20px',
        textAlign: 'center',
        fontSize: '14px',
        fontFamily: 'inherit',
        transition: 'transform 0.4s ease',
        transform: 'translateY(0)'
    });

    const contentDiv = banner.querySelector('.promo-banner-content');
    Object.assign(contentDiv.style, {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '15px',
        maxWidth: '1200px',
        margin: '0 auto'
    });

    const dismissBtn = banner.querySelector('.promo-dismiss');
    Object.assign(dismissBtn.style, {
        background: 'none',
        border: 'none',
        color: '#fff',
        fontSize: '20px',
        cursor: 'pointer',
        padding: '0 5px',
        lineHeight: '1'
    });

    dismissBtn.addEventListener('click', () => {
        banner.style.transform = 'translateY(-100%)';
        sessionStorage.setItem(BANNER_KEY, 'true');
        setTimeout(() => banner.remove(), 400);
        // Restore body padding
        document.body.style.paddingTop = '0';
    });

    document.body.prepend(banner);
    // Push body content down
    document.body.style.paddingTop = `${banner.offsetHeight}px`;
};

// ----------------------------------------------------------
// 5. WhatsApp Floating Button
// ----------------------------------------------------------

const initWhatsAppButton = () => {
    const whatsappNumber = CONFIG.hotel.whatsapp.replace(/\+/g, '');

    const btn = document.createElement('a');
    btn.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent('Hello! I\'d like to know more about Mount Edge Hotel.')}`;
    btn.target = '_blank';
    btn.rel = 'noopener noreferrer';
    btn.className = 'whatsapp-float';
    btn.setAttribute('aria-label', 'Chat on WhatsApp');
    btn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="#fff">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
        <span class="whatsapp-tooltip">Chat with us</span>
    `;

    Object.assign(btn.style, {
        position: 'fixed',
        bottom: '25px',
        right: '25px',
        zIndex: '9999',
        width: '56px',
        height: '56px',
        borderRadius: '50%',
        backgroundColor: '#25D366',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
        cursor: 'pointer',
        transition: 'transform 0.3s ease, box-shadow 0.3s ease',
        textDecoration: 'none'
    });

    const tooltip = document.createElement('style');
    tooltip.textContent = `
        .whatsapp-float:hover { transform: scale(1.1); box-shadow: 0 6px 16px rgba(0,0,0,0.3); }
        .whatsapp-tooltip {
            position: absolute;
            right: 65px;
            background: #333;
            color: #fff;
            padding: 6px 12px;
            border-radius: 6px;
            font-size: 13px;
            white-space: nowrap;
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.3s ease;
        }
        .whatsapp-float:hover .whatsapp-tooltip { opacity: 1; }
    `;
    document.head.appendChild(tooltip);
    document.body.appendChild(btn);
};

// ----------------------------------------------------------
// 6. Availability Quick Search (Homepage)
// ----------------------------------------------------------

const initAvailabilitySearch = () => {
    const form = document.querySelector('#availability-form, .availability-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const checkIn = form.querySelector('[name="checkin"], #checkin')?.value;
        const checkOut = form.querySelector('[name="checkout"], #checkout')?.value;
        const guests = form.querySelector('[name="guests"], #guests')?.value || 1;
        const roomType = form.querySelector('[name="room-type"], #room-type')?.value || '';

        // Validate dates
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const checkInDate = new Date(checkIn);
        const checkOutDate = new Date(checkOut);

        if (!checkIn || !checkOut) {
            showToast('Please select both check-in and check-out dates.', 'error');
            return;
        }

        if (checkInDate < today) {
            showToast('Check-in date cannot be in the past.', 'error');
            return;
        }

        if (checkOutDate <= checkInDate) {
            showToast('Check-out date must be after check-in date.', 'error');
            return;
        }

        const nights = calculateNights(checkInDate, checkOutDate);
        if (nights > 30) {
            showToast('Maximum stay is 30 nights. Please contact us for longer stays.', 'info');
            return;
        }

        // Redirect to rooms page with query params
        const params = new URLSearchParams({
            checkin: checkIn,
            checkout: checkOut,
            guests: guests,
            ...(roomType && { type: roomType })
        });

        window.location.href = `rooms.html?${params.toString()}`;
    });
};

// ----------------------------------------------------------
// 7. Testimonials Data & Renderer
// ----------------------------------------------------------

const testimonials = [
    {
        name: 'Sarah Thompson',
        country: 'United Kingdom',
        rating: 5,
        text: 'Mount Edge Hotel was the highlight of our Sri Lanka trip. The misty views of Nuwara Eliya from our room were breathtaking. Staff went above and beyond to make our anniversary special.'
    },
    {
        name: 'Rajesh Kumar',
        country: 'India',
        rating: 5,
        text: 'Peaceful and serene - exactly what we needed. The tea plantation tours arranged by the hotel were fantastic. The rooms were spotlessly clean and the food was delicious.'
    },
    {
        name: 'Emma Schneider',
        country: 'Germany',
        rating: 4,
        text: 'A charming hillside retreat with authentic Sri Lankan hospitality. Loved waking up to the cool mountain air. The fireplace in the lounge made chilly evenings very cozy.'
    },
    {
        name: 'Akira Tanaka',
        country: 'Japan',
        rating: 5,
        text: 'The tranquility of Nuwara Eliya combined with the warmth of Mount Edge Hotel created an unforgettable experience. The garden is beautiful and the surrounding nature walks are stunning.'
    },
    {
        name: 'Olivia Martin',
        country: 'Australia',
        rating: 4,
        text: 'Great value for money in a prime Nuwara Eliya location. The hotel arranged a wonderful trip to Horton Plains for us. Breakfast spread with local dishes was a real treat.'
    },
    {
        name: 'David Perera',
        country: 'Sri Lanka',
        rating: 5,
        text: 'We chose Mount Edge for a family getaway and it was perfect. The kids loved the garden, and the staff treated us like family. The best accommodation we have found in the hill country.'
    }
];

const initTestimonialsCarousel = () => {
    const container = document.querySelector('#testimonials-carousel, .testimonials-carousel');
    if (!container) return;

    let currentIndex = 0;
    let autoRotateInterval = null;

    const renderTestimonial = (index) => {
        const t = testimonials[index];
        const stars = Array.from({ length: 5 }, (_, i) =>
            `<span class="star ${i < t.rating ? 'filled' : ''}">${i < t.rating ? '\u2605' : '\u2606'}</span>`
        ).join('');

        container.innerHTML = `
            <div class="testimonial-card animate-visible">
                <div class="testimonial-rating">${stars}</div>
                <p class="testimonial-text">"${t.text}"</p>
                <div class="testimonial-author">
                    <strong>${t.name}</strong>
                    <span class="testimonial-country">${t.country}</span>
                </div>
            </div>
            <div class="testimonial-dots">
                ${testimonials.map((_, i) =>
                    `<button class="dot ${i === index ? 'active' : ''}" data-index="${i}" aria-label="Testimonial ${i + 1}"></button>`
                ).join('')}
            </div>
        `;

        // Dot click handlers
        container.querySelectorAll('.dot').forEach(dot => {
            dot.addEventListener('click', () => {
                currentIndex = parseInt(dot.dataset.index, 10);
                renderTestimonial(currentIndex);
                resetAutoRotate();
            });
        });
    };

    const nextTestimonial = () => {
        currentIndex = (currentIndex + 1) % testimonials.length;
        renderTestimonial(currentIndex);
    };

    const resetAutoRotate = () => {
        clearInterval(autoRotateInterval);
        autoRotateInterval = setInterval(nextTestimonial, 5000);
    };

    // Initial render
    renderTestimonial(0);
    autoRotateInterval = setInterval(nextTestimonial, 5000);

    // Pause on hover
    container.addEventListener('mouseenter', () => clearInterval(autoRotateInterval));
    container.addEventListener('mouseleave', () => {
        autoRotateInterval = setInterval(nextTestimonial, 5000);
    });
};

// ----------------------------------------------------------
// 8. FAQ Accordion
// ----------------------------------------------------------

const initFaqAccordion = () => {
    const faqQuestions = document.querySelectorAll('.faq-question');
    if (faqQuestions.length === 0) return;

    faqQuestions.forEach(question => {
        question.addEventListener('click', () => {
            const faqItem = question.closest('.faq-item');
            const answer = faqItem.querySelector('.faq-answer');
            const isActive = faqItem.classList.contains('active');

            // Close all other items
            document.querySelectorAll('.faq-item.active').forEach(item => {
                if (item !== faqItem) {
                    item.classList.remove('active');
                    const otherAnswer = item.querySelector('.faq-answer');
                    if (otherAnswer) {
                        otherAnswer.style.maxHeight = '0';
                        otherAnswer.style.opacity = '0';
                    }
                }
            });

            // Toggle current item
            if (isActive) {
                faqItem.classList.remove('active');
                if (answer) {
                    answer.style.maxHeight = '0';
                    answer.style.opacity = '0';
                }
            } else {
                faqItem.classList.add('active');
                if (answer) {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                    answer.style.opacity = '1';
                }
            }
        });
    });

    // Initialize all answers as collapsed
    document.querySelectorAll('.faq-answer').forEach(answer => {
        answer.style.overflow = 'hidden';
        answer.style.maxHeight = '0';
        answer.style.opacity = '0';
        answer.style.transition = 'max-height 0.4s ease, opacity 0.3s ease';
    });
};

// ----------------------------------------------------------
// 9. Newsletter / Contact Form Handler
// ----------------------------------------------------------

const initNewsletterForm = () => {
    const form = document.querySelector('#newsletter-form, .newsletter-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const emailInput = form.querySelector('input[type="email"], [name="email"]');
        const email = emailInput?.value?.trim();

        if (!email || !isValidEmail(email)) {
            showToast('Please enter a valid email address.', 'error');
            return;
        }

        try {
            if (CONFIG.supabase.enabled) {
                await supabaseInsert('newsletter_subscribers', {
                    email,
                    subscribed_at: new Date().toISOString()
                });
            } else {
                // Save to localStorage
                const subscribers = JSON.parse(localStorage.getItem('mountedge_newsletter') || '[]');
                if (subscribers.some(s => s.email === email)) {
                    showToast('This email is already subscribed!', 'info');
                    return;
                }
                subscribers.push({ email, subscribed_at: new Date().toISOString() });
                localStorage.setItem('mountedge_newsletter', JSON.stringify(subscribers));
            }

            showToast('Thank you for subscribing! You\'ll receive our latest offers.', 'success');
            emailInput.value = '';
        } catch (error) {
            console.error('Newsletter subscription error:', error);
            showToast('Something went wrong. Please try again later.', 'error');
        }
    });
};

const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// ----------------------------------------------------------
// 10. Toast Notification System
// ----------------------------------------------------------

const showToast = (message, type = 'info') => {
    // Create container if it doesn't exist
    let toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container';
        Object.assign(toastContainer.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: '100000',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            pointerEvents: 'none'
        });
        document.body.appendChild(toastContainer);
    }

    const icons = {
        success: '\u2713',
        error: '\u2717',
        info: '\u2139'
    };

    const colors = {
        success: { bg: '#d4edda', border: '#28a745', text: '#155724' },
        error: { bg: '#f8d7da', border: '#dc3545', text: '#721c24' },
        info: { bg: '#d1ecf1', border: '#17a2b8', text: '#0c5460' }
    };

    const color = colors[type] || colors.info;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || icons.info}</span>
        <span class="toast-message">${message}</span>
        <button class="toast-close" aria-label="Close">&times;</button>
    `;

    Object.assign(toast.style, {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '12px 16px',
        borderRadius: '8px',
        backgroundColor: color.bg,
        border: `1px solid ${color.border}`,
        color: color.text,
        fontSize: '14px',
        fontFamily: 'inherit',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        pointerEvents: 'auto',
        transform: 'translateX(120%)',
        transition: 'transform 0.4s ease',
        maxWidth: '380px'
    });

    // Close button styling
    const closeBtn = toast.querySelector('.toast-close');
    Object.assign(closeBtn.style, {
        background: 'none',
        border: 'none',
        color: color.text,
        fontSize: '18px',
        cursor: 'pointer',
        marginLeft: 'auto',
        padding: '0 4px',
        lineHeight: '1'
    });

    closeBtn.addEventListener('click', () => removeToast(toast));

    toastContainer.appendChild(toast);

    // Trigger slide-in animation
    requestAnimationFrame(() => {
        toast.style.transform = 'translateX(0)';
    });

    // Auto-remove after 4 seconds
    setTimeout(() => removeToast(toast), 4000);
};

const removeToast = (toast) => {
    if (!toast || !toast.parentNode) return;
    toast.style.transform = 'translateX(120%)';
    setTimeout(() => toast.remove(), 400);
};

// ----------------------------------------------------------
// 11. Utility Functions
// ----------------------------------------------------------

const formatCurrency = (amount) => {
    const num = parseFloat(amount);
    if (isNaN(num)) return `${CONFIG.hotel.currencySymbol} 0.00`;
    return `${CONFIG.hotel.currencySymbol} ${num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
};

const formatDate = (date) => {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                     'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = String(d.getDate()).padStart(2, '0');
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
};

const generateBookingId = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = 'ME-';
    for (let i = 0; i < 8; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
};

const calculateNights = (checkIn, checkOut) => {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const getQueryParams = () => {
    const params = {};
    const searchParams = new URLSearchParams(window.location.search);
    searchParams.forEach((value, key) => {
        params[key] = value;
    });
    return params;
};

const debounce = (func, wait = 300) => {
    let timeout;
    return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(null, args), wait);
    };
};

// ----------------------------------------------------------
// 12. Back to Top Button
// ----------------------------------------------------------

const initBackToTop = () => {
    const btn = document.createElement('button');
    btn.className = 'back-to-top';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="18 15 12 9 6 15"></polyline>
        </svg>
    `;

    Object.assign(btn.style, {
        position: 'fixed',
        bottom: '90px',
        right: '25px',
        zIndex: '9998',
        width: '44px',
        height: '44px',
        borderRadius: '50%',
        border: 'none',
        backgroundColor: '#2d6a4f',
        color: '#fff',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 3px 10px rgba(0,0,0,0.2)',
        opacity: '0',
        visibility: 'hidden',
        transition: 'opacity 0.3s ease, visibility 0.3s ease, transform 0.3s ease',
        transform: 'translateY(10px)'
    });

    btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    btn.addEventListener('mouseenter', () => {
        btn.style.transform = 'translateY(-2px)';
        btn.style.backgroundColor = '#1b4332';
    });

    btn.addEventListener('mouseleave', () => {
        btn.style.transform = window.scrollY > 300 ? 'translateY(0)' : 'translateY(10px)';
        btn.style.backgroundColor = '#2d6a4f';
    });

    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) {
            btn.style.opacity = '1';
            btn.style.visibility = 'visible';
            btn.style.transform = 'translateY(0)';
        } else {
            btn.style.opacity = '0';
            btn.style.visibility = 'hidden';
            btn.style.transform = 'translateY(10px)';
        }
    });

    document.body.appendChild(btn);
};

// ----------------------------------------------------------
// 13. Image Lazy Loading
// ----------------------------------------------------------

const initLazyLoading = () => {
    // Add loading="lazy" for browsers that support it
    document.querySelectorAll('img:not([loading])').forEach(img => {
        img.setAttribute('loading', 'lazy');
    });

    // Fallback placeholder for broken images
    document.querySelectorAll('img').forEach(img => {
        img.addEventListener('error', function () {
            if (this.dataset.errorHandled) return;
            this.dataset.errorHandled = 'true';
            this.src = 'data:image/svg+xml,' + encodeURIComponent(
                `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
                    <rect fill="#e9ecef" width="400" height="300"/>
                    <text fill="#6c757d" font-family="sans-serif" font-size="16" x="50%" y="50%"
                          dominant-baseline="middle" text-anchor="middle">Image Unavailable</text>
                </svg>`
            );
            this.alt = 'Image unavailable';
        });
    });
};

// ----------------------------------------------------------
// 14. Gallery Lightbox
// ----------------------------------------------------------

let lightboxImages = [];
let lightboxCurrentIndex = 0;

const openLightbox = (src, alt) => {
    // Gather all gallery images for navigation
    const galleryImgs = document.querySelectorAll('.gallery img, .gallery-grid img, [data-lightbox] img');
    lightboxImages = Array.from(galleryImgs).map(img => ({
        src: img.dataset.full || img.src,
        alt: img.alt || ''
    }));

    // Find current index
    lightboxCurrentIndex = lightboxImages.findIndex(img => img.src === src);
    if (lightboxCurrentIndex === -1) {
        lightboxImages = [{ src, alt }];
        lightboxCurrentIndex = 0;
    }

    renderLightbox();
};

const renderLightbox = () => {
    // Remove existing lightbox
    closeLightbox();

    const img = lightboxImages[lightboxCurrentIndex];
    const overlay = document.createElement('div');
    overlay.className = 'lightbox-overlay';
    overlay.innerHTML = `
        <div class="lightbox-content">
            <button class="lightbox-close" aria-label="Close">&times;</button>
            ${lightboxImages.length > 1 ? '<button class="lightbox-prev" aria-label="Previous">\u2039</button>' : ''}
            <img src="${img.src}" alt="${img.alt}" class="lightbox-image" />
            ${lightboxImages.length > 1 ? '<button class="lightbox-next" aria-label="Next">\u203a</button>' : ''}
            <p class="lightbox-caption">${img.alt}</p>
            ${lightboxImages.length > 1 ? `<span class="lightbox-counter">${lightboxCurrentIndex + 1} / ${lightboxImages.length}</span>` : ''}
        </div>
    `;

    Object.assign(overlay.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100%',
        height: '100%',
        backgroundColor: 'rgba(0,0,0,0.9)',
        zIndex: '100001',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        opacity: '0',
        transition: 'opacity 0.3s ease'
    });

    // Style children
    const content = overlay.querySelector('.lightbox-content');
    Object.assign(content.style, {
        position: 'relative',
        maxWidth: '90vw',
        maxHeight: '90vh',
        cursor: 'default',
        textAlign: 'center'
    });

    const lightboxImg = overlay.querySelector('.lightbox-image');
    Object.assign(lightboxImg.style, {
        maxWidth: '90vw',
        maxHeight: '80vh',
        objectFit: 'contain',
        borderRadius: '4px'
    });

    const closeBtn = overlay.querySelector('.lightbox-close');
    Object.assign(closeBtn.style, {
        position: 'absolute',
        top: '-40px',
        right: '0',
        background: 'none',
        border: 'none',
        color: '#fff',
        fontSize: '36px',
        cursor: 'pointer',
        zIndex: '2'
    });

    const navBtnStyle = {
        position: 'absolute',
        top: '50%',
        transform: 'translateY(-50%)',
        background: 'rgba(255,255,255,0.15)',
        border: 'none',
        color: '#fff',
        fontSize: '40px',
        cursor: 'pointer',
        padding: '10px 16px',
        borderRadius: '4px',
        transition: 'background 0.2s ease'
    };

    const prevBtn = overlay.querySelector('.lightbox-prev');
    const nextBtn = overlay.querySelector('.lightbox-next');

    if (prevBtn) Object.assign(prevBtn.style, { ...navBtnStyle, left: '-60px' });
    if (nextBtn) Object.assign(nextBtn.style, { ...navBtnStyle, right: '-60px' });

    const caption = overlay.querySelector('.lightbox-caption');
    if (caption) Object.assign(caption.style, { color: '#ccc', marginTop: '10px', fontSize: '14px' });

    const counter = overlay.querySelector('.lightbox-counter');
    if (counter) Object.assign(counter.style, { color: '#999', fontSize: '12px' });

    // Event listeners
    closeBtn.addEventListener('click', (e) => { e.stopPropagation(); closeLightbox(); });
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeLightbox(); });

    if (prevBtn) {
        prevBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            lightboxCurrentIndex = (lightboxCurrentIndex - 1 + lightboxImages.length) % lightboxImages.length;
            renderLightbox();
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            lightboxCurrentIndex = (lightboxCurrentIndex + 1) % lightboxImages.length;
            renderLightbox();
        });
    }

    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    // Fade in
    requestAnimationFrame(() => {
        overlay.style.opacity = '1';
    });
};

const closeLightbox = () => {
    const existing = document.querySelector('.lightbox-overlay');
    if (existing) {
        existing.style.opacity = '0';
        setTimeout(() => existing.remove(), 300);
        document.body.style.overflow = '';
    }
};

// Keyboard navigation for lightbox
const handleLightboxKeyboard = (e) => {
    const overlay = document.querySelector('.lightbox-overlay');
    if (!overlay) return;

    switch (e.key) {
        case 'Escape':
            closeLightbox();
            break;
        case 'ArrowLeft':
            lightboxCurrentIndex = (lightboxCurrentIndex - 1 + lightboxImages.length) % lightboxImages.length;
            renderLightbox();
            break;
        case 'ArrowRight':
            lightboxCurrentIndex = (lightboxCurrentIndex + 1) % lightboxImages.length;
            renderLightbox();
            break;
    }
};

const initGalleryLightbox = () => {
    document.querySelectorAll('.gallery img, .gallery-grid img, [data-lightbox] img').forEach(img => {
        img.style.cursor = 'pointer';
        img.addEventListener('click', () => {
            openLightbox(img.dataset.full || img.src, img.alt);
        });
    });

    document.addEventListener('keydown', handleLightboxKeyboard);
};

// ----------------------------------------------------------
// 15. Modal System
// ----------------------------------------------------------

const openModal = (modalId) => {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.classList.add('active');
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    // Fade in
    requestAnimationFrame(() => {
        modal.style.opacity = '1';
    });

    // Close on overlay click
    modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.classList.contains('modal-overlay')) {
            closeModal(modalId);
        }
    });
};

const closeModal = (modalId) => {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.style.opacity = '0';
    setTimeout(() => {
        modal.classList.remove('active');
        modal.style.display = 'none';
        document.body.style.overflow = '';
    }, 300);
};

// Close modals on Escape key
const initModalKeyboard = () => {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal.active, [data-modal].active').forEach(modal => {
                closeModal(modal.id);
            });
        }
    });

    // Close button handlers
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = btn.closest('.modal, [data-modal]');
            if (modal) closeModal(modal.id);
        });
    });
};

// ----------------------------------------------------------
// 16. DOMContentLoaded - Master Initialization
// ----------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
    // Core initializations
    initNavigation();
    initSmoothScrolling();
    initScrollAnimations();
    initPromoBanner();
    initWhatsAppButton();
    initBackToTop();
    initLazyLoading();
    initFaqAccordion();
    initNewsletterForm();
    initModalKeyboard();
    initGalleryLightbox();

    // Set min date on all date inputs to today
    const today = new Date().toISOString().split('T')[0];
    document.querySelectorAll('input[type="date"]').forEach(input => {
        if (!input.min) {
            input.min = today;
        }
    });

    // Page-specific initializations based on current page
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';

    switch (true) {
        case currentPage.includes('index') || currentPage === '' || currentPage === '/':
            initAvailabilitySearch();
            initTestimonialsCarousel();
            break;

        case currentPage.includes('rooms'):
            // Apply query params from availability search
            const params = getQueryParams();
            if (params.checkin) {
                const checkinInput = document.querySelector('[name="checkin"], #checkin');
                if (checkinInput) checkinInput.value = params.checkin;
            }
            if (params.checkout) {
                const checkoutInput = document.querySelector('[name="checkout"], #checkout');
                if (checkoutInput) checkoutInput.value = params.checkout;
            }
            if (params.guests) {
                const guestsInput = document.querySelector('[name="guests"], #guests');
                if (guestsInput) guestsInput.value = params.guests;
            }
            break;

        case currentPage.includes('gallery'):
            // Gallery page already handled by initGalleryLightbox
            break;

        case currentPage.includes('contact'):
            initContactForm();
            break;
    }

    // Initialize Supabase if enabled
    if (CONFIG.supabase.enabled) {
        initSupabase();
    }

    console.log(`%c${CONFIG.hotel.name}`, 'color: #2d6a4f; font-size: 18px; font-weight: bold;');
    console.log(`%c${CONFIG.hotel.tagline}`, 'color: #40916c; font-size: 12px;');
});

// Contact form handler (page-specific)
const initContactForm = () => {
    const form = document.querySelector('#contact-form, .contact-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        // Basic validation
        if (!data.name || !data.email || !data.message) {
            showToast('Please fill in all required fields.', 'error');
            return;
        }

        if (!isValidEmail(data.email)) {
            showToast('Please enter a valid email address.', 'error');
            return;
        }

        try {
            if (CONFIG.supabase.enabled) {
                await supabaseInsert('contact_messages', {
                    ...data,
                    created_at: new Date().toISOString()
                });
            } else {
                const messages = JSON.parse(localStorage.getItem('mountedge_contacts') || '[]');
                messages.push({ ...data, created_at: new Date().toISOString() });
                localStorage.setItem('mountedge_contacts', JSON.stringify(messages));
            }

            showToast('Message sent successfully! We\'ll get back to you soon.', 'success');
            form.reset();
        } catch (error) {
            console.error('Contact form error:', error);
            showToast('Failed to send message. Please try again or call us directly.', 'error');
        }
    });
};

// ----------------------------------------------------------
// 17. Supabase Helper (Conditional)
// ----------------------------------------------------------

let supabaseClient = null;

const initSupabase = () => {
    if (!CONFIG.supabase.enabled) return;

    try {
        // Assumes Supabase CDN script is loaded: @supabase/supabase-js
        if (typeof window.supabase !== 'undefined' && window.supabase.createClient) {
            supabaseClient = window.supabase.createClient(
                CONFIG.supabase.url,
                CONFIG.supabase.anonKey
            );
            console.log('Supabase initialized successfully.');
        } else {
            console.warn('Supabase library not found. Falling back to localStorage.');
            CONFIG.supabase.enabled = false;
        }
    } catch (error) {
        console.error('Supabase initialization failed:', error);
        CONFIG.supabase.enabled = false;
    }
};

const supabaseInsert = async (table, data) => {
    if (!supabaseClient) {
        // Fallback to localStorage
        const key = `mountedge_${table}`;
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        existing.push({ ...data, id: generateBookingId(), created_at: new Date().toISOString() });
        localStorage.setItem(key, JSON.stringify(existing));
        return { data: existing[existing.length - 1], error: null };
    }

    try {
        const { data: result, error } = await supabaseClient
            .from(table)
            .insert([data])
            .select();

        if (error) throw error;
        return { data: result, error: null };
    } catch (error) {
        console.error(`Supabase insert error (${table}):`, error);
        // Fallback to localStorage on error
        const key = `mountedge_${table}`;
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        existing.push({ ...data, id: generateBookingId(), created_at: new Date().toISOString() });
        localStorage.setItem(key, JSON.stringify(existing));
        return { data: existing[existing.length - 1], error };
    }
};

const supabaseSelect = async (table, filters = {}) => {
    if (!supabaseClient) {
        // Fallback to localStorage
        const key = `mountedge_${table}`;
        let items = JSON.parse(localStorage.getItem(key) || '[]');

        // Apply simple filters
        Object.entries(filters).forEach(([field, value]) => {
            items = items.filter(item => item[field] === value);
        });

        return { data: items, error: null };
    }

    try {
        let query = supabaseClient.from(table).select('*');

        // Apply filters
        Object.entries(filters).forEach(([field, value]) => {
            query = query.eq(field, value);
        });

        const { data, error } = await query;
        if (error) throw error;
        return { data, error: null };
    } catch (error) {
        console.error(`Supabase select error (${table}):`, error);
        // Fallback to localStorage on error
        const key = `mountedge_${table}`;
        let items = JSON.parse(localStorage.getItem(key) || '[]');
        Object.entries(filters).forEach(([field, value]) => {
            items = items.filter(item => item[field] === value);
        });
        return { data: items, error };
    }
};
