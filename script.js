/* ==========================================
   BULSU CAFA LSC WEBSITE - MAIN SCRIPT
=========================================== */
document.addEventListener("DOMContentLoaded", () => {
    // 1. Mobile Hamburger Menu
    const hamburger = document.getElementById("hamburger");
    const navMenu = document.getElementById("navMenu");

    if (hamburger && navMenu) {
        hamburger.addEventListener("click", () => {
            navMenu.classList.toggle("open");
            hamburger.classList.toggle("active");
        });
    }

    document.querySelectorAll(".nav-link").forEach((link) => {
        link.addEventListener("click", () => {
            if (navMenu) navMenu.classList.remove("open", "active", "show");
            if (hamburger) hamburger.classList.remove("active");
        });
    });

    // 2. Multi-Page Tab Switching (Single Clean Handler)
    const allSections = document.querySelectorAll("section[id]");
    const pageLinks = document.querySelectorAll('a[href^="#"]');
    let updateCoverflowFn = null;

    function showPage(pageId) {
        const target = document.getElementById(pageId);
        if (!target) return;

        allSections.forEach((sec) => sec.classList.remove("active-page"));
        target.classList.add("active-page");

        document.querySelectorAll(".nav-link").forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${pageId}`);
        });

        if (pageId === "events" && typeof updateCoverflowFn === "function") {
            setTimeout(updateCoverflowFn, 50);
        }

        window.scrollTo({ top: 0, behavior: "instant" });
    }

    pageLinks.forEach((link) => {
        link.addEventListener("click", (e) => {
            const href = link.getAttribute("href");
            if (href && href.length > 1) {
                const pageId = href.substring(1);
                const targetEl = document.getElementById(pageId);
                if (targetEl && targetEl.tagName === "SECTION") {
                    e.preventDefault();
                    showPage(pageId);
                    if (navMenu) navMenu.classList.remove("open", "active");
                }
            }
        });
    });

    // Default: Home lang ang nakikita pag-load
    showPage("home");

    // 3. FAQ Accordion
    const faqItems = document.querySelectorAll(".faq-item");
    faqItems.forEach((item) => {
        const question = item.querySelector(".faq-question");
        question?.addEventListener("click", () => {
            const isOpen = item.classList.contains("open") || item.classList.contains("active");
            faqItems.forEach((other) => other.classList.remove("open", "active"));
            if (!isOpen) {
                item.classList.add("open", "active");
            }
        });
    });

    // 4. Coverflow Carousel (Student Art Gallery inside #events)
    const track = document.getElementById("coverflowTrack");
    const cards = Array.from(document.querySelectorAll(".cf-card"));
    const cfPrevBtn = document.getElementById("cfPrev");
    const cfNextBtn = document.getElementById("cfNext");
    let current = Math.floor(cards.length / 2);

    function updateCoverflow() {
        const total = cards.length;
        if (total === 0) return;

        const isMobile = window.innerWidth <= 600;
        const spread = isMobile ? 135 : 215;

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
                card.style.zIndex = 0;
            } else {
                const translateX = offset * spread;
                const scale = offset === 0 ? 1.05 : abs === 1 ? 0.86 : 0.72;
                const rotateY = offset * -14;
                const opacity = offset === 0 ? 1 : abs === 1 ? 0.82 : 0.45;

                card.style.opacity = opacity;
                card.style.pointerEvents = "auto";
                card.style.zIndex = 10 - abs;
                card.style.transform = `translateX(${translateX}px) scale(${scale}) rotateY(${rotateY}deg)`;
            }
        });
    }

    if (cards.length > 0) {
        updateCoverflowFn = updateCoverflow;
        updateCoverflow();
        window.addEventListener("resize", updateCoverflow);

        cfPrevBtn?.addEventListener("click", () => {
            current = (current - 1 + cards.length) % cards.length;
            updateCoverflow();
        });

        cfNextBtn?.addEventListener("click", () => {
            current = (current + 1) % cards.length;
            updateCoverflow();
        });

        cards.forEach((card, i) => {
            card.addEventListener("click", () => {
                if (i !== current) {
                    current = i;
                    updateCoverflow();
                }
            });
        });

        let startX = 0;
        track?.addEventListener("touchstart", (e) => {
            startX = e.touches[0].clientX;
        }, { passive: true });

        track?.addEventListener("touchend", (e) => {
            const diff = e.changedTouches[0].clientX - startX;
            if (Math.abs(diff) > 45) {
                current = diff < 0
                    ? (current + 1) % cards.length
                    : (current - 1 + cards.length) % cards.length;
                updateCoverflow();
            }
        });
    }

    // 5. Category Filters (#student-gallery-all)
    const galleryFilterBtns = document.querySelectorAll("#galleryFilters .filter-pill");
    const gridCards = document.querySelectorAll(".art-grid-card");

    galleryFilterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            galleryFilterBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");

            const filter = (btn.dataset.filter || "all").toLowerCase();
            gridCards.forEach((card) => {
                const match = filter === "all" || (card.dataset.category || "").toLowerCase() === filter;
                card.classList.toggle("hidden", !match);
            });

            if (typeof window.renderSalonWall === "function" && Array.isArray(window.artworksData)) {
                const filtered = filter === "all"
                    ? window.artworksData
                    : window.artworksData.filter((a) => (a.category || "").toLowerCase() === filter);
                window.renderSalonWall(filtered);
            }
        });
    });

    // 6. Artwork Lightbox Modal (Compatible with .open-art-modal, #salonGalleryGrid & #salonWall)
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
            modalImg.alt = art.title || "";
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
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeModal();
    });

    // 6B. Salon Wall Gallery Renderer (Static #salonGalleryGrid + Dynamic #salonWall)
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
            const frameStyle = frame.classList.contains("frame-dark") ? "frame-dark" : "frame-gold";
            btn.dataset.frameStyle = frameStyle;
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

    // 7. Lost Item Report Form Handler (OWLways Found)
    const lostForm = document.getElementById("lostItemForm");
    const reportSuccess = document.getElementById("reportSuccessMsg");

    if (lostForm) {
        lostForm.addEventListener("submit", (e) => {
            e.preventDefault();
            if (reportSuccess) reportSuccess.style.display = "block";
            lostForm.reset();
        });
    }

    // 8. Found Items Search & Status Filter (OWLways Found)
    const searchInput = document.getElementById("foundSearchInput");
    const foundFilterBtns = document.querySelectorAll("#foundFilters .filter-pill");
    const foundCards = document.querySelectorAll(".found-card");
    const emptyMsg = document.getElementById("foundEmptyMsg");
    let activeStatus = "all";

    function filterFoundItems() {
        const query = (searchInput?.value || "").trim().toLowerCase();
        let visibleCount = 0;

        foundCards.forEach((card) => {
            const status = card.dataset.status;
            const searchText = `${card.dataset.search || ""} ${card.textContent}`.toLowerCase();
            const matchesStatus = activeStatus === "all" || status === activeStatus;
            const matchesQuery = !query || searchText.includes(query);

            if (matchesStatus && matchesQuery) {
                card.classList.remove("hidden");
                visibleCount++;
            } else {
                card.classList.add("hidden");
            }
        });

        if (emptyMsg) {
            emptyMsg.style.display = visibleCount === 0 ? "block" : "none";
        }
    }

    foundFilterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            foundFilterBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            activeStatus = btn.dataset.status;
            filterFoundItems();
        });
    });

    searchInput?.addEventListener("input", filterFoundItems);

    // 9. Interactive Events Calendar (#events-calendar)
    const monthYearEl = document.getElementById("calMonthYear");
    const daysGrid = document.getElementById("calendarDays");
    const calPrevBtn = document.getElementById("calPrevBtn");
    const calNextBtn = document.getElementById("calNextBtn");

    const detailBadge = document.getElementById("calDetailBadge");
    const detailTitle = document.getElementById("calDetailTitle");
    const detailDate = document.getElementById("calDetailDate");
    const detailMeta = document.getElementById("calDetailMeta");
    const detailDesc = document.getElementById("calDetailDesc");

    if (daysGrid) {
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
                detailBadge.textContent = event.badge;
                detailTitle.textContent = event.title;
                detailDate.textContent = event.date;
                detailMeta.textContent = event.meta;
                detailDesc.textContent = event.desc;
            } else {
                detailBadge.textContent = "No Event";
                detailTitle.textContent = "No Scheduled Event";
                detailDate.textContent = `${monthNames[month]} ${day}, ${year}`;
                detailMeta.textContent = "Check back for updates";
                detailDesc.textContent = "There are no announcements or council events scheduled on this date yet.";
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
                dayEl.textContent = day;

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
                    document.querySelectorAll(".cal-day").forEach((el) => el.classList.remove("active"));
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

    // 10. Student Concern Form Handler
    const concernForm = document.getElementById("concernForm");
    const concernSuccess = document.getElementById("concernSuccess");

    if (concernForm && concernSuccess) {
        concernForm.addEventListener("submit", (e) => {
            e.preventDefault();
            concernSuccess.style.display = "block";
            concernForm.reset();
            setTimeout(() => {
                concernSuccess.style.display = "none";
            }, 6000);
        });
    }

    // 11. Governance Repository & Document Modal
    const repoTabs = document.querySelectorAll(".repo-tab");
    const repoCards = document.querySelectorAll(".repo-card");
    const repoSearch = document.getElementById("repoSearch");
    const repoEmpty = document.getElementById("repoEmpty");
    let activeRepoCat = "memorandums";

    function filterRepo() {
        const query = (repoSearch?.value || "").trim().toLowerCase();
        const memoGroup = document.querySelector('[data-group="memorandums"]');
        let visibleCount = 0;

        if (memoGroup) {
            memoGroup.classList.toggle("hidden", activeRepoCat !== "memorandums");
        }

        repoCards.forEach((card) => {
            const matchesCat = card.dataset.cat === activeRepoCat;
            const matchesQuery = !query || card.textContent.toLowerCase().includes(query);
            const show = matchesCat && matchesQuery;
            card.classList.toggle("hidden", !show);
            if (show) visibleCount++;
        });

        if (repoEmpty) {
            repoEmpty.style.display = visibleCount === 0 ? "block" : "none";
        }
    }

    function setRepoCategory(cat) {
        activeRepoCat = cat;
        repoTabs.forEach((tab) => {
            tab.classList.toggle("active", tab.dataset.repoCat === cat);
        });
        filterRepo();
    }

    repoTabs.forEach((tab) => {
        tab.addEventListener("click", () => setRepoCategory(tab.dataset.repoCat));
    });

    if (repoSearch) {
        repoSearch.addEventListener("input", filterRepo);
    }

    document.querySelectorAll("[data-open-repo]").forEach((btn) => {
        btn.addEventListener("click", () => {
            setRepoCategory(btn.dataset.openRepo);
        });
    });

    if (repoCards.length) {
        setRepoCategory("memorandums");
    }

    const docModal = document.getElementById("docViewerModal");
    const docTitle = document.getElementById("docViewerTitle");
    const docFrame = document.getElementById("docViewerFrame");
    const docClose = document.getElementById("docViewerClose");

    document.querySelectorAll(".btn-repo-view").forEach((btn) => {
        btn.addEventListener("click", () => {
            if (!docModal || !docFrame || !docTitle) return;
            docTitle.textContent = btn.dataset.title || "Document Preview";
            docFrame.src = btn.dataset.url || "";
            docModal.classList.add("open");
            docModal.setAttribute("aria-hidden", "false");
        });
    });

    function closeDocModal() {
        if (!docModal || !docFrame) return;
        docModal.classList.remove("open");
        docModal.setAttribute("aria-hidden", "true");
        docFrame.src = "";
    }

    if (docClose) docClose.addEventListener("click", closeDocModal);
    if (docModal) {
        docModal.addEventListener("click", (e) => {
            if (e.target === docModal) closeDocModal();
        });
    }

    // 12. Navbar Expanding Search Bar (Single Clean Handler)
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

        document.addEventListener("click", (e) => {
            if (!navSearch.contains(e.target)) {
                closeNavSearch();
            }
        });

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") closeNavSearch();
        });
    }

    // 13. CAFA LSC Officer Evaluation Handler
    const evalSliders = [
        { input: "rateLeadership", output: "scoreLeadership" },
        { input: "rateComm", output: "scoreComm" },
        { input: "rateTransparency", output: "scoreTransparency" },
        { input: "rateService", output: "scoreService" }
    ];

    evalSliders.forEach(({ input, output }) => {
        const slider = document.getElementById(input);
        const label = document.getElementById(output);
        if (slider && label) {
            slider.addEventListener("input", () => {
                label.textContent = `${slider.value} / 5`;
            });
        }
    });

    const officerEvalForm = document.getElementById("officerEvalForm");
    const evalSuccess = document.getElementById("evalSuccess");

    if (officerEvalForm && evalSuccess) {
        officerEvalForm.addEventListener("submit", (e) => {
            e.preventDefault();
            evalSuccess.style.display = "block";
            officerEvalForm.reset();

            evalSliders.forEach(({ output }) => {
                const label = document.getElementById(output);
                if (label) label.textContent = "4 / 5";
            });

            setTimeout(() => {
                evalSuccess.style.display = "none";
            }, 6000);
        });
    }

    // 14. Universal Custom Aesthetic Dropdown Handler
    document.querySelectorAll(".custom-select").forEach((customSelect) => {
        const trigger = customSelect.querySelector(".custom-select-trigger");
        const valueLabel = customSelect.querySelector(".custom-select-value");
        const options = customSelect.querySelectorAll(".custom-select-options li");
        const realSelect = customSelect.querySelector("select.sr-only-select");
        const defaultText = valueLabel?.textContent || "Choose an option";

        if (!trigger || !valueLabel || !options.length || !realSelect) return;

        trigger.addEventListener("click", (e) => {
            e.stopPropagation();
            document.querySelectorAll(".custom-select.open").forEach((other) => {
                if (other !== customSelect) {
                    other.classList.remove("open");
                    other.querySelector(".custom-select-trigger")?.setAttribute("aria-expanded", "false");
                }
            });

            const isOpen = customSelect.classList.toggle("open");
            trigger.setAttribute("aria-expanded", isOpen);
        });

        options.forEach((opt) => {
            opt.addEventListener("click", () => {
                realSelect.value = opt.dataset.value;
                valueLabel.textContent = opt.textContent;
                valueLabel.classList.remove("placeholder");

                options.forEach((o) => o.classList.remove("selected"));
                opt.classList.add("selected");

                customSelect.classList.remove("open");
                trigger.setAttribute("aria-expanded", "false");
                realSelect.dispatchEvent(new Event("change", { bubbles: true }));
            });
        });

        const parentForm = customSelect.closest("form");
        parentForm?.addEventListener("reset", () => {
            valueLabel.textContent = defaultText;
            valueLabel.classList.add("placeholder");
            options.forEach((o) => o.classList.remove("selected"));
        });
    });

    document.addEventListener("click", () => {
        document.querySelectorAll(".custom-select.open").forEach((cs) => {
            cs.classList.remove("open");
            cs.querySelector(".custom-select-trigger")?.setAttribute("aria-expanded", "false");
        });
    });

    // 15. OWLways Found — Flyby Animation on Click
    const owlFlyby = document.getElementById("cafaOwlFlyby");

    function triggerOwlFlyby() {
        if (!owlFlyby) return;
        owlFlyby.classList.remove("fly-active");
        void owlFlyby.offsetWidth;
        owlFlyby.classList.add("fly-active");
    }

    document.querySelectorAll('a[href="#lost-and-found"]').forEach((link) => {
        link.addEventListener("click", () => {
            triggerOwlFlyby();
        });
    });

    const lostFoundSection = document.getElementById("lost-and-found");
    if (lostFoundSection) {
        lostFoundSection.addEventListener("click", (e) => {
            if (e.target.closest("input, textarea, select")) return;
            triggerOwlFlyby();
        });
    }
});

/* ============================================
   GLOBAL CUSTOM SELECT AUTO-ENHANCER
   ============================================ */
(() => {
    function buildCustomSelect(select) {
        if (select.closest('.custom-select') || select.dataset.enhanced === 'true') return;
        select.dataset.enhanced = 'true';

        const wrapper = document.createElement('div');
        wrapper.className = 'cafa-custom-select';
        select.parentNode.insertBefore(wrapper, select);
        wrapper.appendChild(select);
        select.classList.add('sr-only-select');

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'custom-select-trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');

        const valueSpan = document.createElement('span');
        valueSpan.className = 'custom-select-value';

        const arrowSvg = `<svg class="custom-select-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
        trigger.appendChild(valueSpan);
        trigger.insertAdjacentHTML('beforeend', arrowSvg);

        const optionsList = document.createElement('ul');
        optionsList.className = 'custom-select-options';
        optionsList.setAttribute('role', 'listbox');

        function syncOptions() {
            optionsList.innerHTML = '';
            const selectedOpt = select.options[select.selectedIndex];
            valueSpan.textContent = selectedOpt ? selectedOpt.textContent : 'Select option';
            valueSpan.classList.toggle('placeholder', !selectedOpt || selectedOpt.value === '' || selectedOpt.disabled);

            Array.from(select.options).forEach((opt) => {
                if (opt.disabled && opt.value === '') return;
                const li = document.createElement('li');
                li.textContent = opt.textContent;
                li.dataset.value = opt.value;
                li.setAttribute('role', 'option');
                if (opt.selected) li.classList.add('selected');

                li.addEventListener('click', (e) => {
                    e.stopPropagation();
                    select.value = opt.value;
                    select.dispatchEvent(new Event('change', { bubbles: true }));
                    syncOptions();
                    wrapper.classList.remove('open');
                    trigger.setAttribute('aria-expanded', 'false');
                });
                optionsList.appendChild(li);
            });
        }

        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const isOpen = wrapper.classList.contains('open');
            document.querySelectorAll('.cafa-custom-select.open, .custom-select.open').forEach((el) => {
                el.classList.remove('open');
                el.querySelector('.custom-select-trigger')?.setAttribute('aria-expanded', 'false');
            });
            if (!isOpen) {
                wrapper.classList.add('open');
                trigger.setAttribute('aria-expanded', 'true');
            }
        });

        wrapper.appendChild(trigger);
        wrapper.appendChild(optionsList);
        syncOptions();

        select.form?.addEventListener('reset', () => setTimeout(syncOptions, 0));

        const observer = new MutationObserver(syncOptions);
        observer.observe(select, { childList: true });
    }

    document.querySelectorAll('select').forEach(buildCustomSelect);

    document.addEventListener('click', () => {
        document.querySelectorAll('.cafa-custom-select.open').forEach((el) => {
            el.classList.remove('open');
            el.querySelector('.custom-select-trigger')?.setAttribute('aria-expanded', 'false');
        });
    });
})();
