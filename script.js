// ==========================================
// 1. РОЗБІР ПОСИЛАНЬ (GOOGLE DRIVE + ЗВИЧАЙНІ MP4)
// ==========================================

function isGoogleDriveUrl(str) {
    return /drive\.google\.com/i.test(String(str || ""));
}

function extractDriveFileId(input) {
    const raw = String(input || "").trim();
    if (!raw) return "";

    const fileMatch = raw.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch) return fileMatch[1];

    const queryMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (queryMatch) return queryMatch[1];

    if (/^[a-zA-Z0-9_-]{15,}$/.test(raw) && !/\.[a-z0-9]{2,5}$/i.test(raw)) {
        return raw;
    }

    return "";
}

function getDriveThumbnailUrl(fileId) {
    return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1000`;
}

function getDrivePreviewEmbedUrl(fileId) {
    return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`;
}

function getDriveDirectStreamUrl(fileId) {
    return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`;
}

function getDriveOriginalUrl(fileId, fallbackUrl) {
    if (fileId) {
        return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view?usp=sharing`;
    }
    return fallbackUrl || "#";
}

function joinUrl(base, path) {
    const cleanPath = String(path || "").trim();
    if (/^https?:\/\//i.test(cleanPath)) return cleanPath;
    const cleanBase = String(base || "").trim().replace(/\/+$/, "");
    const relPath = cleanPath.replace(/^\/+/, "");
    if (!cleanBase) return relPath;
    if (!relPath) return cleanBase;
    return `${cleanBase}/${relPath}`;
}

function resolvePreviewMediaUrl(project, driveFileId) {
    const previewBase = (typeof PREVIEW_FOLDER === "string" && PREVIEW_FOLDER.trim())
        ? PREVIEW_FOLDER.trim()
        : "https://portfolio.viktorlopatin.me/preview/";

    if (project.preview) {
        const pId = isGoogleDriveUrl(project.preview) ? extractDriveFileId(project.preview) : "";
        if (pId) return getDriveDirectStreamUrl(pId);
        return joinUrl(previewBase, project.preview);
    }

    if (driveFileId) {
        return getDriveDirectStreamUrl(driveFileId);
    }

    const fileName = project.file ?? project.src ?? "";
    if (!fileName) return "";
    if (/^https?:\/\//i.test(fileName)) return fileName;
    return joinUrl(previewBase, fileName);
}

function resolveProjectSource(project) {
    const rawDrive = project.driveUrl ?? (isGoogleDriveUrl(project.url) ? project.url : "") ?? (isGoogleDriveUrl(project.file) ? project.file : "") ?? project.id ?? "";
    const driveId = extractDriveFileId(rawDrive);

    if (driveId) {
        return {
            mode: "gdrive",
            thumbUrl: project.thumbnail ? project.thumbnail : getDriveThumbnailUrl(driveId),
            hoverVideoUrl: resolvePreviewMediaUrl(project, driveId),
            modalUrl: getDrivePreviewEmbedUrl(driveId),
            originalUrl: getDriveOriginalUrl(driveId, rawDrive),
            linkLabel: "Google Drive:"
        };
    }

    const mediaBase = (typeof MEDIA_BASE_URL === "string") ? MEDIA_BASE_URL : "";
    const rawFile = project.file ?? project.src ?? project.url ?? "";
    const fullUrl = joinUrl(mediaBase, rawFile);

    return {
        mode: "direct",
        thumbUrl: project.thumbnail || "",
        hoverVideoUrl: resolvePreviewMediaUrl(project, ""),
        modalUrl: fullUrl,
        originalUrl: fullUrl,
        linkLabel: "Direct file:"
    };
}

// ==========================================
// 2. ПАГІНАЦІЯ (6 НА ДЕСКТОПІ, УСІ В СПИСОК НА МОБІЛЬНИХ)
// ==========================================
const ITEMS_PER_PAGE = 6;
const MOBILE_BREAKPOINT = 780;
let currentPage = 0;

function isMobileViewport() {
    return window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`).matches;
}

const desktopBg = document.querySelector('.desktop-bg');
const macosWindow = document.querySelector('.macos-window');
const projectsSection = document.getElementById('projects');
const sectionIntro = projectsSection.querySelector('.section-intro');
const videoGrid = document.getElementById('videoGrid');
const videoModal = document.getElementById('videoModal');
const modalDrivePlayer = document.getElementById('modalDrivePlayer');
const modalVideoPlayer = document.getElementById('modalVideoPlayer');
const modalTitle = document.getElementById('modalTitle');
const modalLinkLabel = document.getElementById('modalLinkLabel');
const modalDirectLink = document.getElementById('modalDirectLink');
const modalDownloadBtn = document.getElementById('modalDownloadBtn');
const copyVideoLinkBtn = document.getElementById('copyVideoLinkBtn');
const modalCopyStatus = document.getElementById('modalCopyStatus');
const closeModalBtn = document.getElementById('closeModalBtn');

const allVideos = Array.isArray(projectsData) ? projectsData : [];
const totalPages = Math.max(1, Math.ceil(allVideos.length / ITEMS_PER_PAGE));
const allCardControllers = [];
let backgroundPreloadToken = 0;
let isUserScrolling = false;
let scrollIdleTimer = null;

function getEffectiveTotalPages() {
    return isMobileViewport() ? 1 : totalPages;
}

const sectionActions = document.createElement('div');
sectionActions.className = 'section-actions';

const folderHref = (typeof GDRIVE_FOLDER_URL === "string" && GDRIVE_FOLDER_URL.trim())
    ? GDRIVE_FOLDER_URL.trim()
    : "https://drive.google.com/drive/folders/1Da6t8TTMxsWzhFgZgeiMIGZxFM6P6Q0k?usp=drive_link";

const gdriveBtn = document.createElement('a');
gdriveBtn.className = 'gdrive-folder-btn';
gdriveBtn.href = folderHref;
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
    const mobile = isMobileViewport();
    const pages = getEffectiveTotalPages();

    if (currentPage >= pages) {
        currentPage = Math.max(0, pages - 1);
    }

    prevPageBtn.classList.toggle('hidden-tab', mobile || !isProjectsActive || currentPage === 0);
    nextPageBtn.classList.toggle('hidden-tab', mobile || !isProjectsActive || currentPage >= pages - 1);
    prevPageBtn.disabled = mobile || currentPage === 0;
    nextPageBtn.disabled = mobile || currentPage >= pages - 1;
}

function updateFolderBadge() {
    const mobile = isMobileViewport();
    const pages = getEffectiveTotalPages();
    const baseLabel = typeof FOLDER_LABEL === "string" && FOLDER_LABEL.trim() ? FOLDER_LABEL.trim() : "";

    const labelText = mobile
        ? (baseLabel ? `${baseLabel} • All (${allVideos.length})` : `All (${allVideos.length})`)
        : (baseLabel ? `${baseLabel} • ${currentPage + 1} / ${pages}` : `${currentPage + 1} / ${pages}`);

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
        const srcInfo = resolveProjectSource(project);

        const card = document.createElement('article');
        card.className = `video-card ${srcInfo.mode === 'gdrive' ? 'is-gdrive' : 'is-direct'}`;
        card.dataset.index = String(globalIndex);

        card.innerHTML = `
            <div class="video-thumb-wrapper">
                <div class="video-skeleton" aria-hidden="true">
                    <span class="video-skeleton-label">Loading...</span>
                </div>
                ${srcInfo.thumbUrl ? `<img alt="${project.title}" loading="lazy" referrerpolicy="no-referrer">` : ''}
                <video muted loop playsinline preload="none"></video>
                <div class="play-overlay" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5.14v14l11-7-11-7z"/>
                    </svg>
                </div>
                <span class="preview-badge">Preview</span>
            </div>
            <div class="video-info">
                <h3>${project.title}</h3>
                <span>${project.category}</span>
            </div>
        `;

        const thumbImg = card.querySelector('img');
        const previewVideo = card.querySelector('video');
        const skeleton = card.querySelector('.video-skeleton');
        const skeletonLabel = card.querySelector('.video-skeleton-label');
        const badge = card.querySelector('.preview-badge');

        let isHovered = false;
        let loadPromise = null;
        let videoFailed = false;

        function hideSkeleton() {
            if (skeleton && !skeleton.classList.contains('is-hidden')) {
                skeleton.classList.add('is-hidden');
            }
        }

        if (thumbImg && srcInfo.thumbUrl) {
            thumbImg.addEventListener('load', hideSkeleton, { once: true });
            thumbImg.addEventListener('error', () => {
                if (skeletonLabel) skeletonLabel.textContent = 'No preview';
                if (skeleton) skeleton.classList.add('is-error');
            }, { once: true });
            thumbImg.src = srcInfo.thumbUrl;
        }

        function ensureDirectLoaded(preloadMode = 'metadata') {
            if (srcInfo.mode !== 'direct' || !srcInfo.hoverVideoUrl) {
                return Promise.resolve();
            }
            if (previewVideo.readyState >= 2) {
                hideSkeleton();
                return Promise.resolve();
            }
            if (loadPromise) return loadPromise;

            previewVideo.preload = preloadMode;
            if (!previewVideo.src) {
                previewVideo.src = srcInfo.hoverVideoUrl;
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
                const timer = setTimeout(finish, 4000);
                previewVideo.addEventListener('loadeddata', onReady, { once: true });
                previewVideo.addEventListener('canplay', onReady, { once: true });
                previewVideo.addEventListener('error', onError, { once: true });
            });

            return loadPromise;
        }

        function startHoverPreview() {
            isHovered = true;
            if (!srcInfo.hoverVideoUrl || videoFailed) {
                badge.textContent = srcInfo.mode === 'gdrive' ? 'Drive Preview' : 'Preview';
                return;
            }

            if (srcInfo.mode === 'direct') {
                if (previewVideo.readyState >= 2) {
                    hideSkeleton();
                    badge.textContent = 'Preview';
                    previewVideo.play().catch(() => {});
                    return;
                }
                badge.textContent = 'Loading...';
                ensureDirectLoaded('auto').then(() => {
                    if (!isHovered) return;
                    badge.textContent = previewVideo.readyState >= 2 ? 'Preview' : 'Loading...';
                    if (previewVideo.readyState >= 2) {
                        hideSkeleton();
                        previewVideo.play().catch(() => {});
                    }
                });
                return;
            }

            if (!previewVideo.src) {
                previewVideo.src = srcInfo.hoverVideoUrl;
            }

            if (previewVideo.readyState >= 2) {
                badge.textContent = 'Preview';
                previewVideo.play().then(() => {
                    if (isHovered) previewVideo.classList.add('is-playing');
                }).catch(() => {});
                return;
            }

            badge.textContent = 'Loading...';
            previewVideo.preload = 'auto';
            previewVideo.load();

            const onCanPlay = () => {
                if (!isHovered) return;
                badge.textContent = 'Preview';
                previewVideo.play().then(() => {
                    if (isHovered) previewVideo.classList.add('is-playing');
                }).catch(() => {});
            };

            const onError = () => {
                videoFailed = true;
                previewVideo.classList.remove('is-playing');
                previewVideo.removeAttribute('src');
                badge.textContent = 'Drive Preview';
            };

            previewVideo.addEventListener('canplay', onCanPlay, { once: true });
            previewVideo.addEventListener('error', onError, { once: true });
        }

        function stopHoverPreview(resetTime = true) {
            isHovered = false;
            badge.textContent = 'Preview';
            if (srcInfo.mode === 'gdrive') {
                previewVideo.classList.remove('is-playing');
            }
            previewVideo.pause();
            if (resetTime && previewVideo.readyState >= 1) {
                try {
                    previewVideo.currentTime = 0;
                } catch (_) {}
            }
        }

        if (srcInfo.mode === 'direct') {
            previewVideo.addEventListener('loadeddata', hideSkeleton);
            previewVideo.addEventListener('canplay', hideSkeleton);
            previewVideo.addEventListener('waiting', () => {
                if (isHovered) badge.textContent = 'Loading...';
            });
            previewVideo.addEventListener('playing', () => {
                hideSkeleton();
                if (isHovered) badge.textContent = 'Preview';
            });
        }

        card.addEventListener('mouseenter', startHoverPreview);
        card.addEventListener('mouseleave', () => stopHoverPreview(true));

        card.addEventListener('click', () => {
            stopHoverPreview(false);
            openVideoModal(project, srcInfo);
        });

        videoGrid.appendChild(card);
        allCardControllers.push({
            card,
            mode: srcInfo.mode,
            ensureDirectLoaded,
            stopHoverPreview
        });
    });
}

async function preloadCurrentPage() {
    const token = ++backgroundPreloadToken;
    const mobile = isMobileViewport();
    const start = mobile ? 0 : currentPage * ITEMS_PER_PAGE;
    const end = mobile ? allCardControllers.length : start + ITEMS_PER_PAGE;
    const targetCtrls = allCardControllers.slice(start, end);

    for (const ctrl of targetCtrls) {
        if (token !== backgroundPreloadToken) return;
        if (ctrl.mode !== 'direct') continue;
        await waitWhenIdle(140);
        if (token !== backgroundPreloadToken) return;
        await ctrl.ensureDirectLoaded('metadata');
    }
}

function applyPageVisibility() {
    const mobile = isMobileViewport();
    const pages = getEffectiveTotalPages();
    if (currentPage >= pages) {
        currentPage = Math.max(0, pages - 1);
    }

    const start = mobile ? 0 : currentPage * ITEMS_PER_PAGE;
    const end = mobile ? allCardControllers.length : start + ITEMS_PER_PAGE;

    allCardControllers.forEach((ctrl, idx) => {
        const visible = idx >= start && idx < end;
        if (!visible) ctrl.stopHoverPreview(false);
        ctrl.card.style.display = visible ? '' : 'none';
    });

    updateFolderBadge();
    preloadCurrentPage();
}

function goToPrevPage() {
    if (!isMobileViewport() && currentPage > 0) {
        currentPage--;
        applyPageVisibility();
    }
}

function goToNextPage() {
    const pages = getEffectiveTotalPages();
    if (!isMobileViewport() && currentPage < pages - 1) {
        currentPage++;
        applyPageVisibility();
    }
}

window.addEventListener('resize', () => {
    applyPageVisibility();
});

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
            allCardControllers.forEach(ctrl => ctrl.stopHoverPreview(true));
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
// 4. POPUP MODAL LOGIC (GOOGLE DRIVE + DIRECT VIDEO)
// ==========================================
const modalBody = videoModal.querySelector('.modal-body');
const modalLoader = document.createElement('div');
modalLoader.className = 'modal-loader';
modalLoader.textContent = 'Loading video...';
modalBody.appendChild(modalLoader);

function hideModalLoader() {
    modalLoader.classList.add('is-hidden');
}

function showModalLoader(text = 'Loading video...') {
    modalLoader.textContent = text;
    modalLoader.classList.remove('is-hidden');
}

modalDrivePlayer.addEventListener('load', () => {
    const src = modalDrivePlayer.getAttribute('src');
    if (src && src !== 'about:blank') {
        hideModalLoader();
    }
});

modalVideoPlayer.addEventListener('loadeddata', hideModalLoader);
modalVideoPlayer.addEventListener('canplay', hideModalLoader);
modalVideoPlayer.addEventListener('playing', hideModalLoader);
modalVideoPlayer.addEventListener('error', hideModalLoader);

function openVideoModal(project, srcInfo) {
    allCardControllers.forEach(ctrl => ctrl.stopHoverPreview(false));

    modalTitle.textContent = project.title;
    modalLinkLabel.textContent = srcInfo.linkLabel;
    modalDirectLink.href = srcInfo.originalUrl;
    modalDirectLink.textContent = srcInfo.originalUrl;
    modalDownloadBtn.href = srcInfo.originalUrl;
    modalCopyStatus.classList.remove('visible');

    if (srcInfo.mode === 'gdrive') {
        showModalLoader('Loading Google Drive preview...');
        modalVideoPlayer.classList.add('is-hidden');
        modalVideoPlayer.pause();
        modalVideoPlayer.removeAttribute('src');

        modalDrivePlayer.classList.remove('is-hidden');
        videoModal.classList.add('open');
        videoModal.setAttribute('aria-hidden', 'false');

        requestAnimationFrame(() => {
            modalDrivePlayer.src = srcInfo.modalUrl;
        });
    } else {
        showModalLoader('Loading video...');
        modalDrivePlayer.classList.add('is-hidden');
        modalDrivePlayer.src = 'about:blank';

        modalVideoPlayer.classList.remove('is-hidden');
        videoModal.classList.add('open');
        videoModal.setAttribute('aria-hidden', 'false');

        requestAnimationFrame(() => {
            modalVideoPlayer.preload = 'auto';
            modalVideoPlayer.loop = true;
            modalVideoPlayer.src = srcInfo.modalUrl;
            modalVideoPlayer.load();
            modalVideoPlayer.play().catch(() => {});
        });
    }
}

function closeVideoModal() {
    videoModal.classList.remove('open');
    videoModal.setAttribute('aria-hidden', 'true');

    modalDrivePlayer.classList.add('is-hidden');
    modalDrivePlayer.src = 'about:blank';

    modalVideoPlayer.classList.add('is-hidden');
    modalVideoPlayer.pause();
    modalVideoPlayer.removeAttribute('src');
    modalVideoPlayer.load();

    showModalLoader();
    modalDirectLink.removeAttribute('href');
    modalDirectLink.textContent = '';
    modalDownloadBtn.removeAttribute('href');
    modalCopyStatus.classList.remove('visible');
}

copyVideoLinkBtn.addEventListener('click', () => {
    const url = modalDirectLink.href;
    if (!url || url === '#') return;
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