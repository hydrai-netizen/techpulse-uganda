document.addEventListener("DOMContentLoaded", function () {
    const header = document.querySelector("body > header");
    if (!header) return;

    const navigation = header.querySelector("nav");
    if (!navigation) return;

    navigation.classList.add("tp-mobile-drawer");
    navigation.id = navigation.id || "navigation";

    let menuToggle = header.querySelector(".menu-toggle");

    if (!menuToggle) {
        menuToggle = document.createElement("button");
        menuToggle.className = "menu-toggle";
        menuToggle.type = "button";
        menuToggle.textContent = "☰";
        menuToggle.setAttribute("aria-label", "Open navigation");
        navigation.parentNode.insertBefore(menuToggle, navigation);
    }

    menuToggle.setAttribute("aria-expanded", "false");

    const overlay = document.createElement("div");
    overlay.className = "tp-menu-overlay";
    document.body.appendChild(overlay);

    function openMenu() {
        navigation.classList.add("active");
        overlay.classList.add("active");
        menuToggle.textContent = "✕";
        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute("aria-label", "Close navigation");
        document.body.classList.add("tp-menu-open");
    }

    function closeMenu() {
        navigation.classList.remove("active");
        overlay.classList.remove("active");
        menuToggle.textContent = "☰";
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
        document.body.classList.remove("tp-menu-open");
    }

    menuToggle.addEventListener("click", function () {
        navigation.classList.contains("active") ? closeMenu() : openMenu();
    });

    overlay.addEventListener("click", closeMenu);

    navigation.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function (event) {
            console.log("TECHPULSE MENU CLICK:", link.href);
            closeMenu();
        });
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closeMenu();
    });
});
