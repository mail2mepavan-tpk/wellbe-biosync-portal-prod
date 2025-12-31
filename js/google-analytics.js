/**
 * Google Analytics 4 Implementation for Be Well Website
 * Version: 1.0.0
 * 
 * This script handles all GA4 tracking including:
 * - Page views
 * - Form submissions
 * - Custom events
 * - E-commerce tracking
 */

(function() {
    'use strict';

    // GA4 Measurement ID - REPLACE WITH YOUR ACTUAL ID
    const GA_MEASUREMENT_ID = 'G-XXXXXXXXXX'; // TODO: Replace with your GA4 Measurement ID

    // Check if gtag is already loaded
    if (typeof gtag === 'undefined') {
        console.warn('GA4: gtag not found. Make sure the Global Site Tag is loaded.');
        return;
    }

    // Initialize GA4
    gtag('config', GA_MEASUREMENT_ID, {
        page_title: document.title,
        page_location: window.location.href,
        page_path: window.location.pathname
    });

    // Custom GA4 tracking functions
    window.BeWellGA4 = {
        // Track custom events
        trackEvent: function(eventName, parameters) {
            gtag('event', eventName, parameters);
            console.log('GA4 Event:', eventName, parameters);
        },

        // Track form submissions
        trackFormSubmission: function(formName, formType) {
            gtag('event', 'form_submit', {
                form_name: formName,
                form_type: formType,
                form_destination: window.location.pathname
            });
        },

        // Track appointment bookings
        trackAppointmentBooking: function(service, location, value) {
            gtag('event', 'appointment_booked', {
                service_type: service,
                location: location,
                value: value,
                currency: 'USD'
            });
        },

        // Track gift card purchases
        trackGiftCardPurchase: function(amount) {
            gtag('event', 'purchase', {
                transaction_id: 'GC_' + Date.now(),
                value: amount,
                currency: 'USD',
                items: [{
                    item_id: 'GIFT_CARD',
                    item_name: 'Be Well Gift Card',
                    price: amount,
                    quantity: 1
                }]
            });
        },

        // Track membership purchases
        trackMembershipPurchase: function(membershipType, price) {
            gtag('event', 'purchase', {
                transaction_id: 'MEM_' + Date.now(),
                value: price,
                currency: 'USD',
                items: [{
                    item_id: membershipType,
                    item_name: membershipType + ' Membership',
                    item_category: 'Membership',
                    price: price,
                    quantity: 1
                }]
            });
        },

        // Track service page views
        trackServiceView: function(serviceName) {
            gtag('event', 'view_item', {
                currency: 'USD',
                value: 0,
                items: [{
                    item_id: serviceName,
                    item_name: serviceName,
                    item_category: 'Service'
                }]
            });
        },

        // Track Total Transformation interactions
        trackTTInteraction: function(action, weekNumber) {
            gtag('event', 'tt_interaction', {
                action_type: action,
                week_number: weekNumber,
                program: 'Total Transformation'
            });
        },

        // Track BioSync interactions
        trackBioSyncInteraction: function(action, step) {
            gtag('event', 'biosync_interaction', {
                action_type: action,
                step: step,
                assessment_type: 'BioSync'
            });
        }
    };

    // Auto-track common elements
    document.addEventListener('DOMContentLoaded', function() {
        // Track all form submissions
        const forms = document.querySelectorAll('form');
        forms.forEach(form => {
            form.addEventListener('submit', function(e) {
                const formName = this.id || this.name || 'unknown_form';
                const formType = this.dataset.formType || 'general';
                BeWellGA4.trackFormSubmission(formName, formType);
            });
        });

        // Track phone number clicks
        const phoneLinks = document.querySelectorAll('a[href^="tel:"]');
        phoneLinks.forEach(link => {
            link.addEventListener('click', function() {
                BeWellGA4.trackEvent('phone_click', {
                    phone_number: this.href.replace('tel:', ''),
                    click_location: window.location.pathname
                });
            });
        });

        // Track email clicks
        const emailLinks = document.querySelectorAll('a[href^="mailto:"]');
        emailLinks.forEach(link => {
            link.addEventListener('click', function() {
                BeWellGA4.trackEvent('email_click', {
                    email_address: this.href.replace('mailto:', ''),
                    click_location: window.location.pathname
                });
            });
        });

        // Track outbound links
        const externalLinks = document.querySelectorAll('a[href^="http"]:not([href*="' + window.location.hostname + '"])');
        externalLinks.forEach(link => {
            link.addEventListener('click', function() {
                BeWellGA4.trackEvent('click', {
                    link_url: this.href,
                    link_domain: new URL(this.href).hostname,
                    link_text: this.textContent,
                    outbound: true
                });
            });
        });

        // Track scroll depth
        let maxScroll = 0;
        const trackScrollDepth = function() {
            const scrollPercent = Math.round((window.scrollY + window.innerHeight) / document.body.scrollHeight * 100);
            if (scrollPercent > maxScroll) {
                maxScroll = scrollPercent;
                if (scrollPercent === 25 || scrollPercent === 50 || scrollPercent === 75 || scrollPercent === 100) {
                    BeWellGA4.trackEvent('scroll', {
                        percent_scrolled: scrollPercent,
                        page_title: document.title
                    });
                }
            }
        };
        window.addEventListener('scroll', trackScrollDepth);

        // Track time on page
        let startTime = Date.now();
        window.addEventListener('beforeunload', function() {
            const timeSpent = Math.round((Date.now() - startTime) / 1000);
            if (timeSpent > 10) { // Only track if more than 10 seconds
                BeWellGA4.trackEvent('timing_complete', {
                    name: 'time_on_page',
                    value: timeSpent,
                    page_title: document.title
                });
            }
        });

        // Track video engagement if any videos exist
        const videos = document.querySelectorAll('video');
        videos.forEach((video, index) => {
            video.addEventListener('play', function() {
                BeWellGA4.trackEvent('video_start', {
                    video_title: this.title || 'Video ' + (index + 1),
                    video_url: this.src
                });
            });

            video.addEventListener('ended', function() {
                BeWellGA4.trackEvent('video_complete', {
                    video_title: this.title || 'Video ' + (index + 1),
                    video_url: this.src
                });
            });
        });
    });

    // Log successful initialization
    console.log('GA4 initialized for Be Well Website');

})();