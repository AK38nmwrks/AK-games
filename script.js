
/* =================================
   AK GAMES — INTERACTIVE EXPERIENCE
================================= */

document.addEventListener("DOMContentLoaded", () => {

    // SMOOTH NAVIGATION

    document.querySelectorAll('a[href^="#"]').forEach(link => {

        link.addEventListener("click", event => {

            const href = link.getAttribute("href");

            if (!href || href === "#") return;

            const target = document.querySelector(href);

            if (target) {
                event.preventDefault();

                target.scrollIntoView({
                    behavior: window.matchMedia(
                        "(prefers-reduced-motion: reduce)"
                    ).matches ? "auto" : "smooth"
                });
            }

        });

    });


    // SCROLL REVEAL

    const revealElements = document.querySelectorAll(
        ".game-card, .about-content, .about-visual, .final-section"
    );

    if ("IntersectionObserver" in window) {

        const revealObserver = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("visible");

                    revealObserver.unobserve(entry.target);

                }

            });

        }, {
            threshold: 0.12
        });

        revealElements.forEach(element => {
            revealObserver.observe(element);
        });

    } else {

        revealElements.forEach(element => {
            element.classList.add("visible");
        });

    }


    // NAVBAR SCROLL EFFECT

    const navbar = document.querySelector(".navbar");

    window.addEventListener("scroll", () => {

        if (!navbar) return;

        if (window.scrollY > 40) {
            navbar.classList.add("scrolled");
        } else {
            navbar.classList.remove("scrolled");
        }

    }, { passive: true });


    // HERO PARALLAX

    const hero = document.querySelector(".hero");
    const visual = document.querySelector(".hero-visual");

    if (
        hero &&
        visual &&
        window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {

        hero.addEventListener("mousemove", event => {

            const rect = hero.getBoundingClientRect();

            const x = (event.clientX - rect.left) / rect.width - 0.5;
            const y = (event.clientY - rect.top) / rect.height - 0.5;

            visual.style.translate =
                `${x * 12}px ${y * 12}px`;

        });

        hero.addEventListener("mouseleave", () => {

            visual.style.translate = "0 0";

        });

    }


    // GAME CARD HOVER

    document.querySelectorAll(".game-card").forEach(card => {

        card.addEventListener("mouseenter", () => {
            card.classList.add("active");
        });

        card.addEventListener("mouseleave", () => {
            card.classList.remove("active");
        });

    });


    // FOOTER YEAR

    const yearElements = document.querySelectorAll(
        ".footer-bottom span:first-child, footer > span:first-child"
    );

    yearElements.forEach(element => {

        element.textContent = element.textContent.replace(
            /2026/g,
            new Date().getFullYear()
        );

    });


    // CONSOLE

    console.log(
        "%c AK GAMES ",
        "background:#9147ff;color:white;font-size:18px;font-weight:900;padding:8px 15px;"
    );

    console.log("Independent gaming experience initialized.");

});
