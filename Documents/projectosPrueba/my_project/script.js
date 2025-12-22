// /C:/Users/Josue Villegas/Documents/projectosPrueba/my_project/script.js

// Toggle navigation visibility. Adjust selectors to match your HTML (.hamburger, .nav)
function toggleMenu() {
    const hamburger = document.querySelector('.hamburger');
    const nav = document.querySelector('.nav');
    if (!hamburger || !nav) return;

    const isOpen = nav.classList.toggle('is-open'); // toggles a CSS class that shows/hides the menu
    hamburger.setAttribute('aria-expanded', String(isOpen));
    nav.setAttribute('aria-hidden', String(!isOpen));
}

// Wire up the click handler when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const hamburger = document.querySelector('.hamburger');
    if (hamburger) hamburger.addEventListener('click', toggleMenu);
});
// Projects filtering and lightbox functionality

// Filter visible projects by category. Expects project elements with class "project"
// and a data-category attribute (space-separated categories). Use "all" to show all.
function filterProjects(category) {
    const projects = Array.from(document.querySelectorAll('.project'));
    projects.forEach(project => {
        const cats = (project.dataset.category || '').split(/\s+/).filter(Boolean);
        const match = category === 'all' || cats.includes(category);
        project.classList.toggle('hidden', !match);
        project.setAttribute('aria-hidden', String(!match));
    });

    // Update filter button states if buttons use data-filter attributes
    const buttons = document.querySelectorAll('[data-filter]');
    buttons.forEach(btn => {
        const btnFilter = btn.getAttribute('data-filter');
        const pressed = String(btnFilter === category);
        btn.setAttribute('aria-pressed', pressed);
        btn.classList.toggle('is-active', btnFilter === category);
    });
}

/* LIGHTBOX
   - Expects project images to have class "project-image".
   - Clicking an image opens a modal. Supports Escape, ArrowLeft, ArrowRight.
*/
(function setupLightbox() {
    let images = [];
    let currentIndex = -1;
    let previouslyFocused = null;
    let lightboxEl = null;
    let imgEl = null;
    let closeBtn = null;
    let prevBtn = null;
    let nextBtn = null;

    function createLightboxIfNeeded() {
        if (lightboxEl) return;

        lightboxEl = document.createElement('div');
        lightboxEl.className = 'lightbox';
        lightboxEl.id = 'project-lightbox';
        lightboxEl.setAttribute('role', 'dialog');
        lightboxEl.setAttribute('aria-modal', 'true');
        lightboxEl.setAttribute('aria-hidden', 'true');
        lightboxEl.style.display = 'none';
        lightboxEl.innerHTML = `
            <div class="lightbox-backdrop" data-lightbox-area>
                <div class="lightbox-frame" role="document" tabindex="-1">
                    <button class="lightbox-close" aria-label="Close (Esc)">×</button>
                    <button class="lightbox-prev" aria-label="Previous (Arrow Left)">&larr;</button>
                    <img class="lightbox-image" alt="" />
                    <button class="lightbox-next" aria-label="Next (Arrow Right)">&rarr;</button>
                </div>
            </div>
        `;
        document.body.appendChild(lightboxEl);

        imgEl = lightboxEl.querySelector('.lightbox-image');
        closeBtn = lightboxEl.querySelector('.lightbox-close');
        prevBtn = lightboxEl.querySelector('.lightbox-prev');
        nextBtn = lightboxEl.querySelector('.lightbox-next');

        // Event bindings
        closeBtn.addEventListener('click', closeLightbox);
        prevBtn.addEventListener('click', showPrev);
        nextBtn.addEventListener('click', showNext);

        // Click outside image/frame closes
        lightboxEl.addEventListener('click', (ev) => {
            if (ev.target === lightboxEl || ev.target.hasAttribute('data-lightbox-area')) {
                closeLightbox();
            }
        });

        // Keyboard navigation
        document.addEventListener('keydown', (ev) => {
            if (!lightboxEl || lightboxEl.getAttribute('aria-hidden') === 'true') return;
            if (ev.key === 'Escape') {
                ev.preventDefault();
                closeLightbox();
            } else if (ev.key === 'ArrowLeft') {
                ev.preventDefault();
                showPrev();
            } else if (ev.key === 'ArrowRight') {
                ev.preventDefault();
                showNext();
            }
        });
    }

    function openLightbox(index) {
        if (!images.length) return;
        createLightboxIfNeeded();
        previouslyFocused = document.activeElement;
        currentIndex = (index + images.length) % images.length;
        showImage(currentIndex);
        lightboxEl.setAttribute('aria-hidden', 'false');
        lightboxEl.style.display = '';
        // focus the frame for better a11y
        const frame = lightboxEl.querySelector('.lightbox-frame');
        if (frame) frame.focus();
    }

    function closeLightbox() {
        if (!lightboxEl) return;
        lightboxEl.setAttribute('aria-hidden', 'true');
        lightboxEl.style.display = 'none';
        imgEl.src = '';
        currentIndex = -1;
        if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
    }

    function showImage(index) {
        const item = images[(index + images.length) % images.length];
        if (!item) return;
        imgEl.src = item.src;
        imgEl.alt = item.alt || '';
        currentIndex = (index + images.length) % images.length;
        // Update next/prev button visibility for single image
        if (images.length <= 1) {
            prevBtn.style.display = 'none';
            nextBtn.style.display = 'none';
        } else {
            prevBtn.style.display = '';
            nextBtn.style.display = '';
        }
    }

    function showNext() { showImage(currentIndex + 1); }
    function showPrev() { showImage(currentIndex - 1); }

    // Initialize image list and click handlers
    function wireImages() {
        const nodeList = document.querySelectorAll('.project-image');
        images = Array.from(nodeList).map(img => ({ src: img.src, alt: img.alt || '' }));

        nodeList.forEach((img, idx) => {
            img.style.cursor = 'zoom-in';
            img.addEventListener('click', (ev) => {
                ev.preventDefault();
                openLightbox(idx);
            });
            // also allow Enter/Space on focused image
            img.setAttribute('tabindex', img.getAttribute('tabindex') || '0');
            img.addEventListener('keydown', (ev) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    openLightbox(idx);
                }
            });
        });
    }

    // Public: re-scan images (useful if projects are filtered/updated dynamically)
    window.refreshProjectLightbox = function () {
        wireImages();
    };

    // Run on DOM ready and after dynamic changes
    document.addEventListener('DOMContentLoaded', () => {
        wireImages();

        // Example: wire filter buttons (buttons with data-filter attribute)
        document.querySelectorAll('[data-filter]').forEach(btn => {
            btn.addEventListener('click', (ev) => {
                const c = btn.getAttribute('data-filter') || 'all';
                filterProjects(c);
            });
        });
    });
})();
// Contact form: realtime validation, accessible feedback, and submission handling
(function setupContactForm() {
    const FORM_ID = 'contact-form';
    const LIVE_ID = 'contact-form-live';

    // Simple email regex (not exhaustive but practical)
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Create form markup if not present in DOM
    function ensureFormExists() {
        let form = document.getElementById(FORM_ID);
        if (form) return form;

        const container = document.createElement('section');
        container.className = 'contact-section';

        form = document.createElement('form');
        form.id = FORM_ID;
        form.className = 'contact-form';
        form.noValidate = true;
        form.innerHTML = `
            <h2>Contact</h2>
            <div class="field">
                <label for="contact-name">Name<span aria-hidden="true">*</span></label>
                <input id="contact-name" name="name" type="text" required aria-required="true" />
                <div class="field-error" aria-live="polite"></div>
            </div>
            <div class="field">
                <label for="contact-email">Email<span aria-hidden="true">*</span></label>
                <input id="contact-email" name="email" type="email" required aria-required="true" />
                <div class="field-error" aria-live="polite"></div>
            </div>
            <div class="field">
                <label for="contact-message">Message<span aria-hidden="true">*</span></label>
                <textarea id="contact-message" name="message" rows="6" required aria-required="true"></textarea>
                <div class="field-error" aria-live="polite"></div>
            </div>
            <!-- Honeypot for basic bot prevention -->
            <input type="text" name="website" style="display:none" tabindex="-1" autocomplete="nope" />
            <button type="submit" class="btn-submit">Send</button>
            <div id="${LIVE_ID}" class="contact-live" aria-live="polite" aria-atomic="true"></div>
        `;

        container.appendChild(form);
        document.body.appendChild(container);
        return form;
    }

    // Utility to find field elements and error container
    function getFieldElements(form) {
        return {
            name: {
                input: form.querySelector('[name="name"]'),
                error: form.querySelector('[name="name"]').closest('.field').querySelector('.field-error')
            },
            email: {
                input: form.querySelector('[name="email"]'),
                error: form.querySelector('[name="email"]').closest('.field').querySelector('.field-error')
            },
            message: {
                input: form.querySelector('[name="message"]'),
                error: form.querySelector('[name="message"]').closest('.field').querySelector('.field-error')
            },
            honeypot: form.querySelector('[name="website"]'),
            submit: form.querySelector('[type="submit"]'),
            live: document.getElementById(LIVE_ID)
        };
    }

    function setError(el, msg) {
        el.input.classList.add('invalid');
        el.input.setAttribute('aria-invalid', 'true');
        el.error.textContent = msg;
    }

    function clearError(el) {
        el.input.classList.remove('invalid');
        el.input.removeAttribute('aria-invalid');
        el.error.textContent = '';
    }

    function validateName(el) {
        const v = (el.input.value || '').trim();
        if (!v) return 'Please enter your name.';
        if (v.length < 2) return 'Name is too short.';
        return '';
    }

    function validateEmail(el) {
        const v = (el.input.value || '').trim();
        if (!v) return 'Please enter your email address.';
        if (!EMAIL_RE.test(v)) return 'Please enter a valid email.';
        return '';
    }

    function validateMessage(el) {
        const v = (el.input.value || '').trim();
        if (!v) return 'Please enter a message.';
        if (v.length < 10) return 'Message should be at least 10 characters.';
        return '';
    }

    function validateField(fieldKey, els) {
        const el = els[fieldKey];
        let err = '';
        if (fieldKey === 'name') err = validateName(el);
        if (fieldKey === 'email') err = validateEmail(el);
        if (fieldKey === 'message') err = validateMessage(el);

        if (err) setError(el, err);
        else clearError(el);

        return !err;
    }

    function validateAll(els) {
        const okName = validateField('name', els);
        const okEmail = validateField('email', els);
        const okMessage = validateField('message', els);
        // Honeypot must be empty
        const okHoneypot = !els.honeypot || (els.honeypot.value || '').trim() === '';
        return okName && okEmail && okMessage && okHoneypot;
    }

    // Show short success/failure message in aria-live region
    function showLiveMessage(els, text, success = true) {
        if (!els.live) return;
        els.live.textContent = text;
        els.live.className = 'contact-live ' + (success ? 'success' : 'error');
    }

    // Hook up realtime validation (input and blur)
    function wireRealtime(els) {
        ['name', 'email', 'message'].forEach(key => {
            const el = els[key].input;
            el.addEventListener('input', () => validateField(key, els));
            el.addEventListener('blur', () => validateField(key, els));
        });
    }

    // Simulate async submit; replace with real AJAX/fetch if needed
    function submitFormData(form, els) {
        // Gather a payload
        const payload = {
            name: els.name.input.value.trim(),
            email: els.email.input.value.trim(),
            message: els.message.input.value.trim()
        };

        // Disable submit control
        els.submit.disabled = true;
        showLiveMessage(els, 'Sending…', true);

        // Simulated network delay
        return new Promise((resolve) => {
            setTimeout(() => resolve({ ok: true }), 900);
        }).then(res => {
            els.submit.disabled = false;
            if (res && res.ok) {
                showLiveMessage(els, 'Thanks! Your message was sent.', true);
                form.reset();
                // Clear visual errors after reset
                ['name','email','message'].forEach(k => clearError(els[k]));
            } else {
                showLiveMessage(els, 'There was an error sending your message. Try again.', false);
            }
        }).catch(() => {
            els.submit.disabled = false;
            showLiveMessage(els, 'There was an error sending your message. Try again.', false);
        });
    }

    // Main wiring
    document.addEventListener('DOMContentLoaded', () => {
        const form = ensureFormExists();
        const els = getFieldElements(form);

        // Basic styling hooks (optional): add visually-hidden for honeypot if necessary
        if (els.honeypot) {
            els.honeypot.style.display = 'none';
            els.honeypot.tabIndex = -1;
            els.honeypot.setAttribute('aria-hidden', 'true');
            els.honeypot.autocomplete = 'off';
        }

        wireRealtime(els);

        form.addEventListener('submit', (ev) => {
            ev.preventDefault();
            // Validate everything
            const ok = validateAll(els);
            if (!ok) {
                showLiveMessage(els, 'Please fix the highlighted fields and try again.', false);
                // Focus first invalid field
                const firstInvalid = form.querySelector('.invalid');
                if (firstInvalid && typeof firstInvalid.focus === 'function') firstInvalid.focus();
                return;
            }

            // Proceed to submit (simulate async)
            submitFormData(form, els);
        });

        // Optional: allow programmatic refresh of validation (exposed globally)
        window.refreshContactValidation = function () {
            validateAll(els);
        };
    });
})();