// ==========================================
// 1. ФОРМУВАННЯ ПОСИЛАНЬ НА ПОВНЕ ВІДЕО ТА ПРЕВ'Ю
// ==========================================

function getFullVideoUrl(project) {
    const fileName = project.file ?? project.src ?? "";
    if (/^https?:\/\//i.test(fileName)) {
        return fileName;
    }
    return joinUrl(MEDIA_BASE_URL, fileName);
}

function joinUrl(base, path) {
    const cleanPath = String(path || "").trim();
    if (/^https?:\/\//i.test(cleanPath)) {
        return cleanPath;
    }
    const cleanBase = String(base || "").trim().replace(/\/+$/, "");
    const relPath = cleanPath.replace(/^\/+/, "");
    if (!cleanBase) return relPath;
    if (!relPath) return cleanBase;
    return `${cleanBase}/${relPath}`;
}

function getPreviewVideoUrl(project) {
    const previewBase = (typeof PREVIEW_BASE_URL === "string" && PREVIEW_BASE_URL.trim())
        ? PREVIEW_BASE_URL.trim()
        : "https://portfolio.viktorlopatin.me/preview/";

    if (project.preview) {
        if (/^https?:\/\//i.test(project.preview)) {
            return project.preview;
        }
        const folder = typeof PREVIEW_FOLDER === "string" ? PREVIEW_FOLDER.trim().replace(/^\/+|\/+$/g, "") : "";
        const customPreview = project.preview.replace(/^\/+/, "");
        const relPath = folder && !customPreview.startsWith(`${folder}/`)
            ? `${folder}/${customPreview}`
            : customPreview;
        return joinUrl(previewBase, relPath);
    }

    const fileName = project.file ?? project.src ?? "";
    if (/^https?:\/\//i.test(fileName)) {
        return fileName;
    }

    const folder = typeof PREVIEW_FOLDER === "string" ? PREVIEW_FOLDER.trim().replace(/^\/+|\/+$/g, "") : "";
    const cleanFile = String(fileName).replace(/^\/+/, "");
    const relPath = folder ? `${folder}/${cleanFile}` : cleanFile;
    return joinUrl(previewBase, relPath);
}

// ==========================================
// 2. ПАГІНАЦІЯ (6 ВІДЕО НА ЕКРАН), ЗОВНІШНІ СТРІЛКИ ТА ОПТИМІЗОВАНЕ ПРЕВ'Ю
// ==========================================
const ITEMS_PER_PAGE = 6;
let currentPage = 0;

const desktopBg = document.querySelector('.desktop-bg');
const macosWindow = document.querySelector('.macos-window');
const projectsSection = document.getElementById('projects');
const sectionIntro = projectsSection.querySelector('.section-intro');
const videoGrid = document.getElementById('videoGrid');
const videoModal = document.getElementById('videoModal');
const modalVideoPlayer = document.getElementById('modalVideoPlayer');
const modalTitle = document.getElementById('modalTitle');
const modalDirectLink = document.getElementById('modalDirectLink');
const copyVideoLinkBtn = document.getElementById('copyVideoLinkBtn');
const modalCopyStatus = document.getElementById('modalCopyStatus');
const closeModalBtn = document.getElementById('closeModalBtn');

const allVideos = Array.isArray(projectsData) ? projectsData : [];
const totalPages = Math.max(1, Math.ceil(allVideos.length / ITEMS_PER_PAGE));

const allCardControllers = [];
let backgroundPreloadToken = 0;
let isUserScrolling = false;
let scrollIdleTimer = null;

// Контейнер праворуч у шапці секції: кнопка Google Drive + бейдж поточної сторінки
const sectionActions = document.createElement('div');
sectionActions.className = 'section-actions';

const gdriveBtn = document.createElement('a');
gdriveBtn.className = 'gdrive-folder-btn';
gdriveBtn.href = 'https://drive.google.com/drive/folders/1Da6t8TTMxsWzhFgZgeiMIGZxFM6P6Q0k?usp=drive_link';
gdriveBtn.target = '_blank';
gdriveBtn.rel = 'noopener noreferrer';
gdriveBtn.title = 'Open Google Drive folder with original quality files';
gdriveBtn.innerHTML = `
    <svg class="gdrive-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#0F9D58" d="M7.71 3.5L1.15 15l3.43 6 6.55-11.5L7.71 3.5z"/>
        <path fill="#FFCD40" d="M16.29 3.5H9.43l6.55 11.5h6.86L16.29 3.5z"/>
        <path fill="#4285F4" d="M8.01 15l-3.43 6h13.71l3.43-6H8.01z"/>
    </svg>
    <span>Google Drive • Original Quality</span>
`;

const folderBadge = document.createElement('div');
folderBadge.className = 'folder-top-badge';
folderBadge.id = 'folderTopBadge';

sectionActions.appendChild(gdriveBtn);
sectionActions.appendChild(folderBadge);
sectionIntro.appendChild(sectionActions);

// Кнопки перегортання по боках ЗА межами вікна
const prevPageBtn = document.createElement('button');
prevPageBtn.type = 'button';
prevPageBtn.className = 'outer-arrow outer-arrow-left';
prevPageBtn.id = 'prevPageBtn';
prevPageBtn.setAttribute('aria-label', 'Previous videos');
prevPageBtn.textContent = '←';

const nextPageBtn = document.createElement('button');
nextPageBtn.type = 'button';
nextPageBtn.className = 'outer-arrow outer-arrow-right';
nextPageBtn.id = 'nextPageBtn';
nextPageBtn.setAttribute('aria-label', 'Next videos');
nextPageBtn.textContent = '→';

desktopBg.insertBefore(prevPageBtn, macosWindow);
desktopBg.appendChild(nextPageBtn);

window.addEventListener('scroll', () => {
    isUserScrolling = true;
    clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(() => {
        isUserScrolling = false;
    }, 180);
}, { passive: true });

function syncOuterArrowsVisibility() {
    const isProjectsActive = projectsSection.classList.contains('active');
    prevPageBtn.classList.toggle('hidden-tab', !isProjectsActive || currentPage === 0);
    nextPageBtn.classList.toggle('hidden-tab', !isProjectsActive || currentPage >= totalPages - 1);
    prevPageBtn.disabled = currentPage === 0;
    nextPageBtn.disabled = currentPage >= totalPages - 1;
}

function updateFolderBadge() {
    const labelText = typeof FOLDER_LABEL === "string" && FOLDER_LABEL.trim()
        ? `${FOLDER_LABEL.trim()} • ${currentPage + 1} / ${totalPages}`
        : `${currentPage + 1} / ${totalPages}`;

    folderBadge.innerHTML = `
        <span class="folder-icon">📁</span>
        <span class="folder-name">${labelText}</span>
    `;
    syncOuterArrowsVisibility();
}

function waitWhenIdle(ms = 140) {
    return new Promise(resolve => {
        function check() {
            if (!isUserScrolling) {
                setTimeout(resolve, ms);
            } else {
                setTimeout(check, 120);
            }
        }
        check();
    });
}

function createAllVideoCards() {
    videoGrid.innerHTML = '';
    allCardControllers.length = 0;

    allVideos.forEach((project, globalIndex) => {
        const fullVideoUrl = getFullVideoUrl(project);
        const previewUrl = getPreviewVideoUrl(project);

        const card = document.createElement('article');
        card.className = 'video-card';
        card.dataset.index = String(globalIndex);

        card.innerHTML = `
            <div class="video-thumb-wrapper">
                <div class="video-skeleton" aria-hidden="true">
                    <span class="video-skeleton-label">Loading...</span>
                </div>
                <video muted loop playsinline preload="none"></video>
                <span class="preview-badge">Preview</span>
            </div>
            <div class="video-info">
                <h3>${project.title}</h3>
                <span>${project.category}</span>
            </div>
        `;

        const previewVideo = card.querySelector('video');
        const skeleton = card.querySelector('.video-skeleton');
        const badge = card.querySelector('.preview-badge');
        let isHovered = false;
        let loadPromise = null;

        function hideSkeleton() {
            if (skeleton && !skeleton.classList.contains('is-hidden')) {
                skeleton.classList.add('is-hidden');
            }
        }

        function ensureLoaded(preloadMode = 'metadata') {
            if (previewVideo.readyState >= 2) {
                hideSkeleton();
                return Promise.resolve();
            }
            if (loadPromise) {
                return loadPromise;
            }

            previewVideo.preload = preloadMode;
            if (!previewVideo.src) {
                previewVideo.src = previewUrl;
            }
            previewVideo.load();

            loadPromise = new Promise(resolve => {
                let done = false;
                const finish = () => {
                    if (done) return;
                    done = true;
                    clearTimeout(timer);
                    previewVideo.removeEventListener('loadeddata', onReady);
                    previewVideo.removeEventListener('canplay', onReady);
                    previewVideo.removeEventListener('error', onError);
                    resolve();
                };

                const onReady = () => {
                    hideSkeleton();
                    finish();
                };

                const onError = () => {
                    loadPromise = null;
                    finish();
                };

                const timer = setTimeout(() => {
                    finish();
                }, 4000);

                previewVideo.addEventListener('loadeddata', onReady, { once: true });
                previewVideo.addEventListener('canplay', onReady, { once: true });
                previewVideo.addEventListener('error', onError, { once: true });
            });

            return loadPromise;
        }

        function startHoverPreview() {
            isHovered = true;
            if (previewVideo.readyState >= 2) {
                hideSkeleton();
                badge.textContent = "Preview";
                previewVideo.play().catch(() => {});
                return;
            }

            badge.textContent = "Loading...";
            ensureLoaded('auto').then(() => {
                if (!isHovered) return;
                badge.textContent = previewVideo.readyState >= 2 ? "Preview" : "Loading...";
                if (previewVideo.readyState >= 2) {
                    hideSkeleton();
                    previewVideo.play().catch(() => {});
                }
            });
        }

        function stopPreview(resetTime = true) {
            isHovered = false;
            badge.textContent = "Preview";
            previewVideo.pause();
            if (resetTime && previewVideo.readyState >= 1) {
                try {
                    previewVideo.currentTime = 0;
                } catch (_) {}
            }
        }

        previewVideo.addEventListener('loadeddata', hideSkeleton);
        previewVideo.addEventListener('canplay', hideSkeleton);

        previewVideo.addEventListener('waiting', () => {
            if (isHovered) badge.textContent = "Loading...";
        });

        previewVideo.addEventListener('playing', () => {
            hideSkeleton();
            if (isHovered) badge.textContent = "Preview";
        });

        card.addEventListener('mouseenter', startHoverPreview);
        card.addEventListener('mouseleave', () => stopPreview(true));

        card.addEventListener('click', () => {
            stopPreview(false);
            openVideoModal(project, fullVideoUrl);
        });

        videoGrid.appendChild(card);
        allCardControllers.push({
            card,
            previewVideo,
            ensureLoaded,
            stopPreview
        });
    });
}

async function preloadCurrentPage() {
    const token = ++backgroundPreloadToken;
    const start = currentPage * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const currentPageCtrls = allCardControllers.slice(start, end);

    for (const ctrl of currentPageCtrls) {
        if (token !== backgroundPreloadToken) return;
        await waitWhenIdle(140);
        if (token !== backgroundPreloadToken) return;
        await ctrl.ensureLoaded('metadata');
    }
}

function applyPageVisibility() {
    const start = currentPage * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;

    allCardControllers.forEach((ctrl, idx) => {
        const visible = idx >= start && idx < end;
        if (!visible) {
            ctrl.stopPreview(false);
        }
        ctrl.card.style.display = visible ? '' : 'none';
    });

    updateFolderBadge();
    preloadCurrentPage();
}

function goToPrevPage() {
    if (currentPage > 0) {
        currentPage--;
        applyPageVisibility();
    }
}

function goToNextPage() {
    if (currentPage < totalPages - 1) {
        currentPage++;
        applyPageVisibility();
    }
}

prevPageBtn.addEventListener('click', goToPrevPage);
nextPageBtn.addEventListener('click', goToNextPage);

// ==========================================
// 3. TAB SWITCHING
// ==========================================
const tabButtons = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');

tabButtons.forEach(button => {
    button.addEventListener('click', () => {
        const targetId = button.dataset.tab;

        if (targetId !== 'projects') {
            allCardControllers.forEach(ctrl => ctrl.stopPreview(true));
        }

        tabButtons.forEach(btn => {
            btn.classList.remove('active');
            btn.setAttribute('aria-selected', 'false');
        });
        tabPanels.forEach(panel => panel.classList.remove('active'));

        button.classList.add('active');
        button.setAttribute('aria-selected', 'true');
        document.getElementById(targetId).classList.add('active');
        syncOuterArrowsVisibility();
    });
});

createAllVideoCards();
applyPageVisibility();

// ==========================================
// 4. POPUP MODAL LOGIC (MAX QUALITY + DIRECT LINK)
// ==========================================
const modalBody = videoModal.querySelector('.modal-body');
const modalLoader = document.createElement('div');
modalLoader.className = 'modal-loader';
modalLoader.textContent = 'Loading video...';
modalBody.appendChild(modalLoader);

function hideModalLoader() {
    modalLoader.classList.add('is-hidden');
}

function showModalLoader() {
    modalLoader.classList.remove('is-hidden');
}

modalVideoPlayer.addEventListener('loadeddata', hideModalLoader);
modalVideoPlayer.addEventListener('canplay', hideModalLoader);
modalVideoPlayer.addEventListener('playing', hideModalLoader);
modalVideoPlayer.addEventListener('error', hideModalLoader);

function openVideoModal(project, videoUrl) {
    allCardControllers.forEach(ctrl => ctrl.stopPreview(false));
    modalTitle.textContent = project.title;
    modalDirectLink.href = videoUrl;
    modalDirectLink.textContent = videoUrl;
    modalCopyStatus.classList.remove('visible');
    showModalLoader();

    // Відкриваємо модалку одразу з фіксованим співвідношенням сторін, щоб не було стрибка висоти
    videoModal.classList.add('open');
    videoModal.setAttribute('aria-hidden', 'false');

    requestAnimationFrame(() => {
        modalVideoPlayer.preload = "auto";
        modalVideoPlayer.loop = true;
        modalVideoPlayer.src = videoUrl;
        modalVideoPlayer.load();
        modalVideoPlayer.play().catch(() => {});
    });
}

function closeVideoModal() {
    videoModal.classList.remove('open');
    videoModal.setAttribute('aria-hidden', 'true');
    modalVideoPlayer.pause();
    modalVideoPlayer.removeAttribute('src');
    modalVideoPlayer.load();
    showModalLoader();
    modalDirectLink.removeAttribute('href');
    modalDirectLink.textContent = '';
    modalCopyStatus.classList.remove('visible');
}

copyVideoLinkBtn.addEventListener('click', () => {
    const url = modalDirectLink.href;
    if (!url) return;
    navigator.clipboard.writeText(url).then(() => {
        modalCopyStatus.classList.add('visible');
        setTimeout(() => {
            modalCopyStatus.classList.remove('visible');
        }, 2000);
    });
});

closeModalBtn.addEventListener('click', closeVideoModal);

videoModal.addEventListener('click', (e) => {
    if (e.target === videoModal) {
        closeVideoModal();
    }
});

document.addEventListener('keydown', (e) => {
    if (videoModal.classList.contains('open')) {
        if (e.key === 'Escape') closeVideoModal();
        return;
    }
    const projectsActive = projectsSection.classList.contains('active');
    if (!projectsActive) return;

    if (e.key === 'ArrowLeft') {
        goToPrevPage();
    } else if (e.key === 'ArrowRight') {
        goToNextPage();
    }
});

// ==========================================
// 5. COPY EMAIL IN "CONTACTS" TAB
// ==========================================
const copyEmailBtn = document.getElementById('copyEmailBtn');
const emailAddress = document.getElementById('emailAddress');
const copyStatus = document.getElementById('copyStatus');

copyEmailBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(emailAddress.textContent.trim()).then(() => {
        copyStatus.classList.add('visible');
        setTimeout(() => {
            copyStatus.classList.remove('visible');
        }, 2200);
    });
});