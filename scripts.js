/* scripts.js — GreenLeaf Tutors
   ------------------------------------------------------------
   Small, dependency-free frontend script to power interactions.

   Features:
   - Accessible mobile navigation toggle (adds/removes `body.nav-open`).
   - Smooth scrolling for internal anchors (respects prefers-reduced-motion).
   - IntersectionObserver-driven reveal: elements with `data-animate` are
     revealed when they enter the viewport (works offline-friendly with
     a reduced-motion / IntersectionObserver fallback).
   - Close mobile nav on outside click or Escape key; close on resize to
     desktop breakpoint.
   - Auto-updates the footer year.

   Usage: include <script src="/path/to/scripts.js" defer></script> just
   before </body> in your index.html.
*/

(function () {
  'use strict';

  /* ---------- Configuration ---------- */
  const DESKTOP_BREAKPOINT = 820; // matches CSS media query
  const REVEAL_THRESHOLD = 0.12; // how much of an element must be visible
  const REVEAL_ROOT_MARGIN = '0px 0px -8% 0px';

  /* ---------- Cached DOM refs ---------- */
  const doc = document;
  const body = doc.body;
  const navToggle = doc.querySelector('.nav-toggle');
  const primaryNav = doc.querySelector('.primary-nav');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Helpers ---------- */
  function safeEl(el, fallback = null) { return el || fallback; }

  function debounce(fn, wait = 150) {
    let t;
    return function () {
      const args = arguments;
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  /* ---------- Mobile nav toggle (accessible) ---------- */
  function setNavOpen(isOpen) {
    const open = Boolean(isOpen);
    body.classList.toggle('nav-open', open);
    if (navToggle) navToggle.setAttribute('aria-expanded', String(open));

    // Prevent background scroll when menu is open on small screens
    document.documentElement.style.overflow = open ? 'hidden' : '';

    // Update visual affordance (simple, keeps it keyboard-friendly)
    if (navToggle) navToggle.textContent = open ? '✕' : '☰';

    // When opening, move focus to the first nav link for better keyboard UX
    if (open && primaryNav) {
      const firstLink = primaryNav.querySelector('a');
      firstLink && firstLink.focus();
    }
  }

  function toggleNav() { setNavOpen(!body.classList.contains('nav-open')); }

  function initNavToggle() {
    if (!navToggle) return;

    navToggle.addEventListener('click', function (e) {
      e.preventDefault();
      toggleNav();
    });

    // Close nav on ESC
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && body.classList.contains('nav-open')) {
        setNavOpen(false);
      }
    });

    // Clicking outside the open nav should close it (capture phase to catch everything)
    doc.addEventListener('click', function (e) {
      if (!body.classList.contains('nav-open')) return;
      const target = e.target;
      if (primaryNav && primaryNav.contains(target)) return;
      if (navToggle && navToggle.contains(target)) return;
      setNavOpen(false);
    }, true);

    // If the viewport grows to desktop size, ensure nav is closed
    window.addEventListener('resize', debounce(() => {
      if (window.innerWidth >= DESKTOP_BREAKPOINT && body.classList.contains('nav-open')) {
        setNavOpen(false);
      }
    }, 120));
  }

  /* ---------- Smooth scrolling (internal anchors) ---------- */
  function initSmoothScroll() {
    // Delegate clicks on anchor links to avoid binding many listeners
    doc.addEventListener('click', function (e) {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;

      const href = a.getAttribute('href');
      if (!href || href === '#') return; // ignore empty anchors

      const target = doc.querySelector(href);
      if (!target) return; // external or invalid

      e.preventDefault();

      // If mobile nav is open, close it before scrolling
      if (body.classList.contains('nav-open')) setNavOpen(false);

      // Respect reduced motion preferences
      if (prefersReducedMotion) {
        target.scrollIntoView();
      } else {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      // Move keyboard focus to the target for accessibility (briefly make it focusable)
      const prevTab = target.getAttribute('tabindex');
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      if (prevTab === null) target.removeAttribute('tabindex');
      else target.setAttribute('tabindex', prevTab);
    });
  }

  /* ---------- Reveal on scroll using IntersectionObserver ---------- */
  function initRevealOnScroll() {
    const nodes = Array.from(doc.querySelectorAll('[data-animate]'));
    if (!nodes.length) return;

    // stash original value and remove attribute so CSS doesn't animate until we're ready
    nodes.forEach((el) => {
      el.dataset.__animate = el.getAttribute('data-animate');
      el.removeAttribute('data-animate');
    });

    // If user prefers reduced motion or IntersectionObserver not available, reveal all but stagger them
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      nodes.forEach((el, i) => {
        setTimeout(() => {
          el.setAttribute('data-animate', el.dataset.__animate);
        }, i * 80);
      });
      return;
    }

    const io = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        // restore attribute to trigger CSS animation
        if (el.dataset && el.dataset.__animate) {
          el.setAttribute('data-animate', el.dataset.__animate);
        }
        observer.unobserve(el);
      });
    }, { threshold: REVEAL_THRESHOLD, rootMargin: REVEAL_ROOT_MARGIN });

    nodes.forEach(el => io.observe(el));
  }

  /* ---------- Utility: update footer year ---------- */
  function updateFooterYear() {
    try {
      const footer = doc.querySelector('.site-footer');
      if (!footer) return;
      const firstP = footer.querySelector('p');
      if (!firstP) return;
      const year = new Date().getFullYear();
      firstP.textContent = `© ${year} GreenLeaf Tutors. All rights reserved.`;
    } catch (err) {
      // silent fail — non-critical
      console.error('Could not update footer year:', err);
    }
  }

  /* ---------- Init ---------- */
  function init() {
    initNavToggle();
    initSmoothScroll();
    initRevealOnScroll();
    updateFooterYear();
  }

  // Start when DOM is ready
  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
