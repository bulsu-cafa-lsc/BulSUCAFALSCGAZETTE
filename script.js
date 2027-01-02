/* ==========================================
   BULSU CAFA LSC WEBSITE - MAIN SCRIPT
=========================================== */
const THEME_STORAGE_KEY = "cafa_theme_mode";

function getPreferredTheme() {
    try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === "light" || saved === "dark") return saved;
    } catch (_) {}
    return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function applyTheme(theme, { persist = true } = {}) {
    const normalized = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", normalized);

    if (persist) {
        try {
            localStorage.setItem(THEME_STORAGE_KEY, normalized);
        } catch (_) {}
    }

    const btn = document.getElementById("themeToggle");
    if (btn) {
        const isLight = normalized === "light";
        btn.setAttribute("aria-pressed", String(isLight));
        btn.setAttribute("aria-label", isLight ? "Switch to dark mode" : "Switch to light mode");
        const icon = btn.querySelector(".theme-icon");
        const label = btn.querySelector(".theme-label");
        if (icon) icon.textContent = isLight ? "🌙" : "☀";
        if (label) label.textContent = isLight ? "Dark" : "Light";
    }
}

applyTheme(getPreferredTheme(), { persist: false });

document.addEventListener("DOMContentLoaded", () => {
    applyTheme(getPreferredTheme(), { persist: false });
    document.getElementById("themeToggle")?.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme") || "dark";
        applyTheme(current === "light" ? "dark" : "light", { persist: true });
    });
});
document.addEventListener("DOMContentLoaded", () => {
    // 1. Mobile Hamburger Menu
    const hamburger = document.getElementById("hamburger");
    const navMenu = document.getElementById("navMenu");

    if (hamburger && navMenu) {
        hamburger.addEventListener("click", () => {
            const isOpen = navMenu.classList.toggle("open");
            hamburger.classList.toggle("active", isOpen);
            hamburger.setAttribute("aria-expanded", String(isOpen));
        });
    }

    document.querySelectorAll(".nav-link").forEach((link) => {
        link.addEventListener("click", () => {
            navMenu?.classList.remove("open", "active", "show");
            hamburger?.classList.remove("active");
            hamburger?.setAttribute("aria-expanded", "false");
        });
    });

    // 2. Multi-Page Tab Switching (Persist Current Section on Refresh)
    const STORAGE_KEY = "cafa_active_section";
    const allSections = document.querySelectorAll("section[id]");
    const pageLinks = document.querySelectorAll('a[href^="#"]');
    let updateCoverflowFn = null;

    if ("scrollRestoration" in history) {
        history.scrollRestoration = "manual";
    }

    function getValidSectionId(rawId) {
        if (!rawId) return null;
        const cleanId = rawId.replace(/^#/, "").trim();
        const el = document.getElementById(cleanId);
        return el && el.tagName === "SECTION" ? cleanId : null;
    }

    function showPage(pageId, { updateHash = true, scroll = true } = {}) {
        const validId = getValidSectionId(pageId) || "home";
        const target = document.getElementById(validId);
        if (!target) return;

        allSections.forEach((sec) => sec.classList.remove("active-page"));
        target.classList.add("active-page");

        document.querySelectorAll(".nav-link").forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${validId}`);
        });

        try {
            sessionStorage.setItem(STORAGE_KEY, validId);
        } catch (_) {}

        if (updateHash && window.location.hash !== `#${validId}`) {
            history.replaceState(null, "", `#${validId}`);
        }

        if (validId === "events" && typeof updateCoverflowFn === "function") {
            setTimeout(updateCoverflowFn, 50);
        }

        if (scroll) {
            window.scrollTo({ top: 0, behavior: "instant" });
        }
    }

    pageLinks.forEach((link) => {
        link.addEventListener("click", (e) => {
            const href = link.getAttribute("href");
            if (!href || href.length <= 1) return;

            const sectionId = getValidSectionId(href.slice(1));
            if (sectionId) {
                e.preventDefault();
                showPage(sectionId, { updateHash: true, scroll: true });
                navMenu?.classList.remove("open", "active", "show");
                hamburger?.classList.remove("active");
                hamburger?.setAttribute("aria-expanded", "false");
            }
        });
    });

    function restoreCurrentSection() {
        let savedId = null;
        try {
            savedId = sessionStorage.getItem(STORAGE_KEY);
        } catch (_) {}

        const hashId = getValidSectionId(window.location.hash);
        const initialId = hashId || getValidSectionId(savedId) || "home";
        showPage(initialId, { updateHash: false, scroll: true });
    }

    restoreCurrentSection();

    window.addEventListener("hashchange", () => {
        const hashId = getValidSectionId(window.location.hash);
        if (hashId) {
            showPage(hashId, { updateHash: false, scroll: true });
        }
    });

    window.addEventListener("pageshow", (e) => {
        if (e.persisted) {
            restoreCurrentSection();
        }
    });

    // 3. FAQ Accordion (delegated for dynamic/Firestore FAQs)
    const faqList = document.getElementById("faqList");
    if (faqList && faqList.dataset.accordionBound !== "true") {
        faqList.dataset.accordionBound = "true";
        faqList.addEventListener("click", (e) => {
            const question = e.target.closest(".faq-question");
            if (!question) return;
            const item = question.closest(".faq-item");
            if (!item) return;

            const isOpen = item.classList.contains("open") || item.classList.contains("active");
            faqList.querySelectorAll(".faq-item").forEach((other) => {
                other.classList.remove("open", "active");
                const otherIcon = other.querySelector(".faq-icon");
                if (otherIcon) otherIcon.textContent = "+";
            });

            if (!isOpen) {
                item.classList.add("open", "active");
                const icon = question.querySelector(".faq-icon");
                if (icon) icon.textContent = "−";
            }
        });
    }

    // 4. Coverflow Carousel (Student Art Gallery inside #events)
    const track = document.getElementById("coverflowTrack");
    const cfPrevBtn = document.getElementById("cfPrev");
    const cfNextBtn = document.getElementById("cfNext");
    let current = 0;

    function updateCoverflow() {
        const cards = Array.from(document.querySelectorAll("#coverflowTrack .cf-card"));
        const total = cards.length;
        if (!total) return;

        current = ((current % total) + total) % total;
        const spread = window.innerWidth <= 600 ? 135 : 215;

        cards.forEach((card, i) => {
            let offset = i - current;
            if (offset > total / 2) offset -= total;
            if (offset < -total / 2) offset += total;

            const abs = Math.abs(offset);
            card.classList.toggle("active", offset === 0);

            if (abs > 2) {
                card.style.opacity = "0";
                card.style.pointerEvents = "none";
                card.style.transform = `translateX(${offset * spread}px) scale(0.6)`;
                card.style.zIndex = "0";
            } else {
                const translateX = offset * spread;
                const scale = offset === 0 ? 1.05 : abs === 1 ? 0.86 : 0.72;
                const rotateY = offset * -14;
                const opacity = offset === 0 ? 1 : abs === 1 ? 0.82 : 0.45;

                card.style.opacity = String(opacity);
                card.style.pointerEvents = "auto";
                card.style.zIndex = String(10 - abs);
                card.style.transform = `translateX(${translateX}px) scale(${scale}) rotateY(${rotateY}deg)`;
            }
        });
    }

    if (track) {
        const initialCards = track.querySelectorAll(".cf-card");
        current = Math.floor(initialCards.length / 2);
        updateCoverflowFn = updateCoverflow;
        updateCoverflow();
        window.addEventListener("resize", updateCoverflow);

        cfPrevBtn?.addEventListener("click", () => {
            const total = track.querySelectorAll(".cf-card").length;
            if (!total) return;
            current = (current - 1 + total) % total;
            updateCoverflow();
        });

        cfNextBtn?.addEventListener("click", () => {
            const total = track.querySelectorAll(".cf-card").length;
            if (!total) return;
            current = (current + 1) % total;
            updateCoverflow();
        });

        track.addEventListener("click", (e) => {
            const card = e.target.closest(".cf-card");
            if (!card) return;
            const cards = Array.from(track.querySelectorAll(".cf-card"));
            const idx = cards.indexOf(card);
            if (idx !== -1 && idx !== current) {
                current = idx;
                updateCoverflow();
            }
        });

        let startX = 0;
        track.addEventListener("touchstart", (e) => {
            startX = e.touches[0].clientX;
        }, { passive: true });

        track.addEventListener("touchend", (e) => {
            const total = track.querySelectorAll(".cf-card").length;
            if (!total) return;
            const diff = e.changedTouches[0].clientX - startX;
            if (Math.abs(diff) > 45) {
                current = diff < 0 ? (current + 1) % total : (current - 1 + total) % total;
                updateCoverflow();
            }
        });
    }

    // 5. Artwork Lightbox Modal
    const modal = document.getElementById("artModal");
    const modalImg = document.getElementById("modalImg");
    const modalTitle = document.getElementById("modalTitle");
    const modalArtist = document.getElementById("modalArtist");
    const modalMedium = document.getElementById("modalMedium");
    const modalCategory = document.getElementById("modalCategory");
    const modalMeta = document.getElementById("modalMeta");
    const modalFrame = document.getElementById("modalFrame");
    const modalDesc = document.getElementById("modalDesc");
    const closeBtn = document.getElementById("artModalClose") || document.getElementById("modalClose");
    const backdrop = document.getElementById("artModalBackdrop");

    function openArtworkModal(art, frameStyle = "frame-gold") {
        if (!modal) return;
        if (modalFrame) modalFrame.className = `modal-frame ${frameStyle}`;
        if (modalImg) {
            modalImg.src = art.image || "";
            modalImg.alt = art.title || "Artwork";
        }
        if (modalCategory) modalCategory.textContent = art.category || "Artwork";
        if (modalTitle) modalTitle.textContent = art.title || "Untitled";
        if (modalArtist) {
            const prog = art.program || art.section || "";
            modalArtist.textContent = `${art.artist || "Student Artist"}${prog ? ` • ${prog}` : ""}`;
        }
        if (modalMedium) modalMedium.textContent = art.medium || "";
        if (modalDesc) {
            modalDesc.textContent = art.description || art.desc || "Walang nakalagay na artist statement para sa piyesang ito.";
        }
        if (modalMeta) {
            const metaItems = [
                art.medium && `Medium: ${art.medium}`,
                art.year && `Year: ${art.year}`,
                art.dimensions && `Size: ${art.dimensions}`
            ].filter(Boolean);
            modalMeta.innerHTML = metaItems.map((item) => `<span>${item}</span>`).join("");
        }

        modal.classList.add("open", "is-open", "active");
        modal.setAttribute("aria-hidden", "false");
    }

    function closeModal() {
        if (!modal) return;
        modal.classList.remove("open", "is-open", "active");
        modal.setAttribute("aria-hidden", "true");
    }

    document.addEventListener("click", (e) => {
        const btn = e.target.closest(".open-art-modal");
        if (!btn || !modal) return;
        const card = btn.closest("[data-title]");
        if (!card) return;

        const href = btn.getAttribute("href");
        if (href && /^https?:\/\//i.test(href)) return;

        e.preventDefault();
        e.stopPropagation();
        const img = card.querySelector("img");
        const frameStyle = card.classList.contains("frame-dark") ? "frame-dark" : "frame-gold";
        openArtworkModal({
            image: img ? img.currentSrc || img.src : "",
            title: card.dataset.title || "",
            artist: card.dataset.artist || "",
            program: card.dataset.program || "",
            medium: card.dataset.medium || "",
            category: card.dataset.category || "",
            desc: card.dataset.desc || ""
        }, frameStyle);
    });

    closeBtn?.addEventListener("click", closeModal);
    backdrop?.addEventListener("click", closeModal);
    modal?.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
    });

    // 5B. Salon Wall Gallery Renderer
    const SALON_PATTERN = [
        { size: "size-md", style: "frame-dark" },
        { size: "size-lg", style: "frame-gold" },
        { size: "size-lg", style: "frame-dark" },
        { size: "size-sm", style: "frame-gold" },
        { size: "size-md", style: "frame-dark" },
        { size: "size-xl", style: "frame-dark" },
        { size: "size-lg", style: "frame-gold" },
        { size: "size-sm", style: "frame-gold" },
        { size: "size-md", style: "frame-dark" }
    ];

    function syncStaticSalonCards() {
        document.querySelectorAll("#salonGalleryGrid .salon-frame").forEach((frame) => {
            const btn = frame.querySelector(".salon-hit");
            if (!btn) return;
            btn.dataset.frameStyle = frame.classList.contains("frame-dark") ? "frame-dark" : "frame-gold";
        });
    }

    window.renderSalonWall = function renderSalonWall(artworks) {
        const wall = document.getElementById("salonWall");
        if (!wall || !Array.isArray(artworks)) return;
        wall.innerHTML = "";

        artworks.forEach((art, index) => {
            const slot = SALON_PATTERN[index % SALON_PATTERN.length];
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `salon-frame ${slot.size}`;
            btn.style.setProperty("--delay", `${Math.min(index * 70, 630)}ms`);

            const sub = art.section || art.program || "";
            btn.innerHTML = `
                <div class="frame-mat ${slot.style}">
                    <div class="frame-inner">
                        <img src="${art.image || ""}" alt="${art.title || "Artwork"}" loading="lazy" />
                    </div>
                </div>
                <div class="frame-caption">
                    <strong>${art.title || "Untitled"}</strong>
                    <span>${art.artist || "Student Artist"}${sub ? ` • ${sub}` : ""}</span>
                </div>
            `;

            btn.addEventListener("click", () => openArtworkModal(art, slot.style));
            wall.appendChild(btn);
        });
    };

    syncStaticSalonCards();
    window.openArtworkModal = openArtworkModal;
    window.closeArtworkModal = closeModal;

    if (Array.isArray(window.artworksData) && document.getElementById("salonWall")) {
        window.renderSalonWall(window.artworksData);
    }

    // 6. Interactive Events Calendar (#events-calendar)
    const monthYearEl = document.getElementById("calMonthYear");
    const daysGrid = document.getElementById("calendarDays");
    const calPrevBtn = document.getElementById("calPrevBtn");
    const calNextBtn = document.getElementById("calNextBtn");

    const detailBadge = document.getElementById("calDetailBadge");
    const detailTitle = document.getElementById("calDetailTitle");
    const detailDate = document.getElementById("calDetailDate");
    const detailMeta = document.getElementById("calDetailMeta");
    const detailDesc = document.getElementById("calDetailDesc");

    if (daysGrid && monthYearEl) {
        const eventsData = {
            "2026-10-11": {
                badge: "Workshop",
                type: "workshop",
                title: "Drafting & Design Workshop",
                date: "October 11, 2026",
                meta: "1:00 PM – 4:00 PM • CAFA Drafting Studio",
                desc: "Hands-on sessions covering layout fundamentals, line weight, and composition techniques for Architecture and Fine Arts students."
            },
            "2026-11-20": {
                badge: "Community",
                type: "community",
                title: "LSC General Assembly",
                date: "November 20, 2026",
                meta: "9:00 AM – 12:00 PM • CAFA Audio-Visual Room",
                desc: "Open forum with the BulSU CAFA Local Student Council to discuss student concerns, upcoming projects, and college initiatives."
            },
            "2027-01-30": {
                badge: "Featured",
                type: "featured",
                title: "CAFA Night 2027",
                date: "January 30, 2027",
                meta: "6:00 PM • BulSU Valencia Hall",
                desc: "Celebrate architecture and fine arts with student performances, recognition awards, and curated gallery showcases."
            }
        };

        let currentYear = 2027;
        let currentMonth = 0;
        let selectedDateKey = "2027-01-30";

        const monthNames = [
            "January", "February", "March", "April", "May", "June",
            "July", "August", "September", "October", "November", "December"
        ];

        function showDetails(dateKey, day, month, year) {
            const event = eventsData[dateKey];
            if (event) {
                if (detailBadge) detailBadge.textContent = event.badge;
                if (detailTitle) detailTitle.textContent = event.title;
                if (detailDate) detailDate.textContent = event.date;
                if (detailMeta) detailMeta.textContent = event.meta;
                if (detailDesc) detailDesc.textContent = event.desc;
            } else {
                if (detailBadge) detailBadge.textContent = "No Event";
                if (detailTitle) detailTitle.textContent = "No Scheduled Event";
                if (detailDate) detailDate.textContent = `${monthNames[month]} ${day}, ${year}`;
                if (detailMeta) detailMeta.textContent = "Check back for updates";
                if (detailDesc) detailDesc.textContent = "There are no announcements or council events scheduled on this date yet.";
            }
        }

        function renderCalendar() {
            monthYearEl.textContent = `${monthNames[currentMonth]} ${currentYear}`;
            daysGrid.innerHTML = "";

            const firstDay = new Date(currentYear, currentMonth, 1).getDay();
            const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

            for (let i = 0; i < firstDay; i++) {
                const empty = document.createElement("div");
                empty.className = "cal-day empty";
                daysGrid.appendChild(empty);
            }

            for (let day = 1; day <= daysInMonth; day++) {
                const mm = String(currentMonth + 1).padStart(2, "0");
                const dd = String(day).padStart(2, "0");
                const dateKey = `${currentYear}-${mm}-${dd}`;
                const event = eventsData[dateKey];

                const dayEl = document.createElement("button");
                dayEl.type = "button";
                dayEl.className = "cal-day";
                dayEl.textContent = String(day);

                if (event) {
                    dayEl.classList.add("has-event");
                    const dot = document.createElement("span");
                    dot.className = `event-dot ${event.type}`;
                    dayEl.appendChild(dot);
                }

                if (dateKey === selectedDateKey) {
                    dayEl.classList.add("active");
                }

                dayEl.addEventListener("click", () => {
                    selectedDateKey = dateKey;
                    daysGrid.querySelectorAll(".cal-day").forEach((el) => el.classList.remove("active"));
                    dayEl.classList.add("active");
                    showDetails(dateKey, day, currentMonth, currentYear);
                });

                daysGrid.appendChild(dayEl);
            }
        }

        calPrevBtn?.addEventListener("click", () => {
            currentMonth--;
            if (currentMonth < 0) {
                currentMonth = 11;
                currentYear--;
            }
            renderCalendar();
        });

        calNextBtn?.addEventListener("click", () => {
            currentMonth++;
            if (currentMonth > 11) {
                currentMonth = 0;
                currentYear++;
            }
            renderCalendar();
        });

        renderCalendar();
    }

       // 7. Governance Repository Tabs & Document Modal
    const repoTabs = document.querySelectorAll(".repo-tab");
    const docModal = document.getElementById("docViewerModal");
    const docFrame = document.getElementById("docViewerFrame");
    const docCloseBtn = document.getElementById("docViewerClose");

    function normalizeRepoKey(val) {
        return (val || "")
            .toLowerCase()
            .trim()
            .replace(/s$/, ""); // e.g. "memorandums" -> "memorandum"
    }

    function setRepoCategory(cat) {
        const key = normalizeRepoKey(cat || "all");

        repoTabs.forEach((tab) => {
            const tabKey = normalizeRepoKey(tab.dataset.repoCat || tab.dataset.tab || tab.textContent);
            const isMatch = key === "all" ? tabKey === "all" : tabKey === key || tabKey.includes(key);
            tab.classList.toggle("active", isMatch);
        });

        const groups = document.querySelectorAll(".repo-group, .repo-subgroup");
        if (groups.length) {
            groups.forEach((group) => {
                const groupKey = normalizeRepoKey(
                    group.dataset.repoCat || group.dataset.group || group.dataset.category || group.id
                );
                const show = key === "all" || !groupKey || groupKey === key || groupKey.includes(key);
                group.classList.toggle("hidden", !show);
            });
        }

        document.querySelectorAll(".glass-folder, .repo-card").forEach((card) => {
            const cardKey = normalizeRepoKey(
                card.dataset.repoCat || card.dataset.category || card.dataset.group || card.dataset.type
            );
            const show = key === "all" || !cardKey || cardKey === key || cardKey.includes(key);
            card.classList.toggle("hidden", !show);
        });
    }

    repoTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const cat = tab.dataset.repoCat || tab.dataset.tab || tab.textContent;
            setRepoCategory(cat);
        });
    });

    document.querySelectorAll("[data-open-repo]").forEach((btn) => {
        btn.addEventListener("click", () => setRepoCategory(btn.dataset.openRepo));
    });

    const activeRepoTab = document.querySelector(".repo-tab.active");
    if (activeRepoTab || document.querySelector(".repo-group, .glass-folder")) {
        setRepoCategory(
            activeRepoTab?.dataset.repoCat || activeRepoTab?.dataset.tab || activeRepoTab?.textContent || "all"
        );
    }

    function closeDocModal() {
        if (!docModal || !docFrame) return;
        docModal.classList.remove("open");
        docModal.setAttribute("aria-hidden", "true");
        docFrame.src = "";
    }

    docCloseBtn?.addEventListener("click", closeDocModal);
    docModal?.addEventListener("click", (e) => {
        if (e.target === docModal) closeDocModal();
    });

    // 8. Navbar Expanding Search Bar
    const navSearch = document.getElementById("navSearch");
    const navSearchBtn = document.getElementById("navSearchBtn");
    const navSearchInput = document.getElementById("navSearchInput");
    const navSearchResults = document.getElementById("navSearchResults");

    const searchablePages = [
        { label: "Home", id: "home", keywords: "main landing overview" },
        { label: "Governance & Repository", id: "governance-repository", keywords: "memo resolution ordinance igp documents folder" },
        { label: "Officers", id: "officers", keywords: "council board member governor" },
        { label: "Committees (GEDIC, PRSA)", id: "committees", keywords: "join apply committee" },
        { label: "GEDIC", id: "join-gedic", keywords: "gender equality diversity inclusion" },
        { label: "Organizations", id: "organizations", keywords: "asaph jpia uapsa adcore clas movers prime hcs sketch" },
        { label: "Events Calendar", id: "events-calendar", keywords: "schedule workshop activities" },
        { label: "Resources", id: "resources", keywords: "forms templates downloads" },
        { label: "Student Concern Form", id: "student-concern-form", keywords: "report complaint welfare help" },
        { label: "OWLways Found (View Items)", id: "view-found-items", keywords: "lost and found claim" },
        { label: "FAQ / Help Desk", id: "faq", keywords: "questions answers support" }
    ];

    function closeNavSearch() {
        if (!navSearch || !navSearchResults) return;
        navSearch.classList.remove("open");
        navSearchResults.classList.remove("show");
        navSearchResults.setAttribute("aria-hidden", "true");
    }

    if (navSearchBtn && navSearch && navSearchInput) {
        navSearchBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const isOpen = navSearch.classList.toggle("open");
            if (isOpen) {
                navSearchInput.focus();
            } else {
                navSearchInput.value = "";
                closeNavSearch();
            }
        });

        navSearchInput.addEventListener("input", () => {
            const q = navSearchInput.value.trim().toLowerCase();
            if (!q || !navSearchResults) {
                navSearchResults?.classList.remove("show");
                return;
            }

            const matches = searchablePages.filter(
                (p) => p.label.toLowerCase().includes(q) || p.keywords.includes(q)
            );

            navSearchResults.innerHTML = matches.length
                ? matches
                      .map(
                          (m) =>
                              `<a href="#${m.id}" class="nav-search-item" data-jump-id="${m.id}">
                                  <span>${m.label}</span>
                                  <span>→</span>
                              </a>`
                      )
                      .join("")
                : `<div class="nav-search-empty">No matching section found</div>`;

            navSearchResults.classList.add("show");
            navSearchResults.setAttribute("aria-hidden", "false");
        });

        navSearchResults?.addEventListener("click", (e) => {
            const item = e.target.closest(".nav-search-item");
            if (!item) return;
            e.preventDefault();
            showPage(item.dataset.jumpId);
            navSearchInput.value = "";
            closeNavSearch();
        });
    }

    // 9. Officer Evaluation Slider Labels
    [
        { input: "rateLeadership", output: "scoreLeadership" },
        { input: "rateComm", output: "scoreComm" },
        { input: "rateTransparency", output: "scoreTransparency" },
        { input: "rateService", output: "scoreService" }
    ].forEach(({ input, output }) => {
        const slider = document.getElementById(input);
        const label = document.getElementById(output);
        if (slider && label) {
            slider.addEventListener("input", () => {
                label.textContent = `${slider.value} / 5`;
            });
        }
    });

    // 10. Universal Custom Select Helper + Clipping Guard
    function setDropdownClipState(wrapper, isOpen) {
        [
            wrapper.closest(".report-form-wrapper"),
            wrapper.closest(".lost-form"),
            wrapper.closest(".form-row"),
            wrapper.closest(".form-group")
        ].forEach((el) => el?.classList.toggle("has-dropdown-open", isOpen));
    }

    function closeAllDropdowns(except = null) {
        document.querySelectorAll(".custom-select.open, .cafa-custom-select.open").forEach((el) => {
            if (el === except) return;
            el.classList.remove("open");
            el.querySelector(".custom-select-trigger")?.setAttribute("aria-expanded", "false");
            setDropdownClipState(el, false);
        });
    }

    document.querySelectorAll(".custom-select").forEach((customSelect) => {
        const trigger = customSelect.querySelector(".custom-select-trigger");
        const valueLabel = customSelect.querySelector(".custom-select-value");
        const options = customSelect.querySelectorAll(".custom-select-options li");
        const realSelect = customSelect.querySelector("select.sr-only-select");
        const defaultText = valueLabel?.textContent || "Choose an option";

        if (!trigger || !valueLabel || !options.length || !realSelect) return;

        trigger.addEventListener("click", (e) => {
            e.stopPropagation();
            const isOpen = !customSelect.classList.contains("open");
            closeAllDropdowns(customSelect);
            customSelect.classList.toggle("open", isOpen);
            trigger.setAttribute("aria-expanded", String(isOpen));
            setDropdownClipState(customSelect, isOpen);
        });

        options.forEach((opt) => {
            opt.addEventListener("click", () => {
                realSelect.value = opt.dataset.value || "";
                valueLabel.textContent = opt.textContent || defaultText;
                valueLabel.classList.remove("placeholder");

                options.forEach((o) => o.classList.remove("selected"));
                opt.classList.add("selected");

                customSelect.classList.remove("open");
                trigger.setAttribute("aria-expanded", "false");
                setDropdownClipState(customSelect, false);
                realSelect.dispatchEvent(new Event("change", { bubbles: true }));
            });
        });

        customSelect.closest("form")?.addEventListener("reset", () => {
            valueLabel.textContent = defaultText;
            valueLabel.classList.add("placeholder");
            options.forEach((o) => o.classList.remove("selected"));
        });
    });

    function buildCustomSelect(select) {
        if (select.closest(".custom-select, .cafa-custom-select") || select.dataset.enhanced === "true") return;
        select.dataset.enhanced = "true";

        const wrapper = document.createElement("div");
        wrapper.className = "cafa-custom-select";
        select.parentNode.insertBefore(wrapper, select);
        wrapper.appendChild(select);
        select.classList.add("sr-only-select");

        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "custom-select-trigger";
        trigger.setAttribute("aria-haspopup", "listbox");
        trigger.setAttribute("aria-expanded", "false");

        const valueSpan = document.createElement("span");
        valueSpan.className = "custom-select-value";

        const arrowSvg = `<svg class="custom-select-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
        trigger.appendChild(valueSpan);
        trigger.insertAdjacentHTML("beforeend", arrowSvg);

        const optionsList = document.createElement("ul");
        optionsList.className = "custom-select-options";
        optionsList.setAttribute("role", "listbox");

        function syncOptions() {
            optionsList.innerHTML = "";
            const selectedOpt = select.options[select.selectedIndex];
            valueSpan.textContent = selectedOpt ? selectedOpt.textContent : "Select option";
            valueSpan.classList.toggle("placeholder", !selectedOpt || selectedOpt.value === "" || selectedOpt.disabled);

            Array.from(select.options).forEach((opt) => {
                if (opt.disabled && opt.value === "") return;
                const li = document.createElement("li");
                li.textContent = opt.textContent;
                li.dataset.value = opt.value;
                li.setAttribute("role", "option");
                if (opt.selected) li.classList.add("selected");

                li.addEventListener("click", (e) => {
                    e.stopPropagation();
                    select.value = opt.value;
                    select.dispatchEvent(new Event("change", { bubbles: true }));
                    syncOptions();
                    wrapper.classList.remove("open");
                    trigger.setAttribute("aria-expanded", "false");
                    setDropdownClipState(wrapper, false);
                });
                optionsList.appendChild(li);
            });
        }

        trigger.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            const isOpen = !wrapper.classList.contains("open");
            closeAllDropdowns(wrapper);
            wrapper.classList.toggle("open", isOpen);
            trigger.setAttribute("aria-expanded", String(isOpen));
            setDropdownClipState(wrapper, isOpen);
        });

        wrapper.appendChild(trigger);
        wrapper.appendChild(optionsList);
        syncOptions();

        select.form?.addEventListener("reset", () => setTimeout(syncOptions, 0));

        if (select.parentNode) {
            const observer = new MutationObserver(syncOptions);
            observer.observe(select, { childList: true });
        }
    }

    document.querySelectorAll("select").forEach(buildCustomSelect);

    // Unified Outside Click & Escape
    document.addEventListener("click", (e) => {
        if (navSearch && !navSearch.contains(e.target)) {
            closeNavSearch();
        }
        if (!e.target.closest(".custom-select, .cafa-custom-select")) {
            closeAllDropdowns();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeModal();
            closeDocModal();
            closeNavSearch();
            closeAllDropdowns();
        }
    });

    // 11. OWLways Found — Safe Hook
    const owlFlyby = document.getElementById("cafaOwlFlyby");
    window.triggerOwlFlyby = function triggerOwlFlyby() {
        if (!owlFlyby) return;
        owlFlyby.classList.remove("fly-active");
        void owlFlyby.offsetWidth;
        owlFlyby.classList.add("fly-active");
    };
});
