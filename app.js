document.addEventListener('DOMContentLoaded', () => {

    // --- Dark Mode Logic ---
    const themeToggle = document.getElementById('theme-toggle');
    const prefersDarkScheme = window.matchMedia("(prefers-color-scheme: dark)");
    let isDark = localStorage.getItem("theme") === "dark" || (!localStorage.getItem("theme") && prefersDarkScheme.matches);

    const applyTheme = (dark) => {
        if (dark) {
            document.body.classList.add('dark-theme');
            themeToggle.classList.remove('fa-moon');
            themeToggle.classList.add('fa-sun');
        } else {
            document.body.classList.remove('dark-theme');
            themeToggle.classList.remove('fa-sun');
            themeToggle.classList.add('fa-moon');
        }
    };

    applyTheme(isDark);

    themeToggle.addEventListener('click', () => {
        isDark = !isDark;
        applyTheme(isDark);
        localStorage.setItem("theme", isDark ? "dark" : "light");
    });

    // --- Navigation Logic ---
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.view');
    const topNav = document.querySelector('.top-nav');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            const targetId = item.getAttribute('data-target');
            views.forEach(view => view.classList.remove('active'));
            document.getElementById(targetId).classList.add('active');

            if (targetId === 'view-report') {
                topNav.style.transform = 'translateY(-100%)';
                topNav.style.transition = 'transform 0.3s ease';
            } else {
                topNav.style.transform = 'translateY(0)';
            }
        });
    });

    // --- Map View: "Report Hazard" FAB ---
    const btnReportHazard = document.getElementById('btn-report-hazard');
    if (btnReportHazard) {
        btnReportHazard.addEventListener('click', () => {
            const reportNavIcon = document.querySelector('.nav-item[data-target="view-report"]');
            if (reportNavIcon) reportNavIcon.click();
        });
    }

    // --- Time Field ---
    const setTimeField = () => {
        const timeField = document.getElementById('current-time');
        if (timeField) {
            const now = new Date();
            let hours = now.getHours();
            const ampm = hours >= 12 ? 'PM' : 'AM';
            hours = hours % 12 || 12;
            const minutes = now.getMinutes().toString().padStart(2, '0');
            timeField.textContent = `${hours}:${minutes} ${ampm}, Today`;
        }
    };

    setTimeField();

    // --- Map Pin Popup Logic ---
    const popupOverlay   = document.getElementById('map-popup-overlay');
    const popupClose     = document.getElementById('popup-close-btn');
    const popupLabel     = document.getElementById('popup-label');
    const popupLocation  = document.getElementById('popup-location');
    const popupScore     = document.getElementById('popup-score');
    const popupConfirms  = document.getElementById('popup-confirms');
    const popupTime      = document.getElementById('popup-time');
    const popupIcon      = document.getElementById('popup-icon');
    const popupStatusChip = document.getElementById('popup-status-chip');
    const btnConfirm     = document.getElementById('btn-confirm-hazard');
    const popupAlready   = document.getElementById('popup-already');

    let activePinId = null;

    // Helper: get confirmed pins from localStorage
    const getConfirmedPins = () => JSON.parse(localStorage.getItem('roadguard_confirmed') || '{}');

    const openPopup = (pin) => {
        const d = pin.dataset;
        activePinId = d.id;

        // Severity styling
        const score = parseInt(d.score);
        const isSevere = score >= 70;
        const isMod    = score >= 40 && score < 70;
        const colorClass = isSevere ? 'bg-red-light text-red' : isMod ? 'bg-yellow-light text-yellow' : 'bg-green-light text-green';
        const iconName   = isSevere ? 'fa-triangle-exclamation' : isMod ? 'fa-road-spikes' : 'fa-circle-check';

        // Populate popup
        popupLabel.textContent   = d.label;
        popupLocation.innerHTML  = `<i class="fa-solid fa-location-dot" style="margin-right:4px;"></i>${d.location}`;
        popupScore.textContent   = d.score;
        popupTime.textContent    = d.time;

        // Get current confirm count (may have been incremented by user)
        const confirmed = getConfirmedPins();
        const confirmCount = confirmed[d.id]
            ? parseInt(d.confirms) + 1
            : parseInt(d.confirms);
        popupConfirms.textContent = confirmCount;

        popupIcon.className = `popup-icon ${colorClass}`;
        popupIcon.innerHTML = `<i class="fa-solid ${iconName}"></i>`;

        // Status chip
        popupStatusChip.textContent = score >= 70 ? '🔴 Pending Review' : score >= 40 ? '🟡 Under Observation' : '🟢 Logged';
        popupStatusChip.className   = score >= 70 ? 'status-chip' : score >= 40 ? 'status-chip' : 'status-chip resolved';

        // Already confirmed?
        if (confirmed[d.id]) {
            btnConfirm.style.display   = 'none';
            popupAlready.style.display = 'flex';
        } else {
            btnConfirm.style.display   = 'flex';
            btnConfirm.disabled        = false;
            btnConfirm.innerHTML       = '<i class="fa-solid fa-check-double"></i> I can confirm this hazard';
            popupAlready.style.display = 'none';
        }

        popupOverlay.style.display = 'flex';
    };

    const closePopup = () => {
        popupOverlay.style.display = 'none';
        activePinId = null;
    };

    // Click on any pin
    document.querySelectorAll('.pin[data-id]').forEach(pin => {
        pin.addEventListener('click', (e) => {
            e.stopPropagation();
            openPopup(pin);
        });
    });

    // Click on a hazard card in the bottom scroller — open its corresponding pin popup
    document.querySelectorAll('.hazard-card[data-pin]').forEach(card => {
        card.addEventListener('click', () => {
            const pin = document.querySelector(`.pin[data-id="${card.dataset.pin}"]`);
            if (pin) openPopup(pin);
        });
    });

    // Close popup on overlay click or X button
    if (popupClose) popupClose.addEventListener('click', closePopup);
    if (popupOverlay) {
        popupOverlay.addEventListener('click', (e) => {
            if (e.target === popupOverlay) closePopup();
        });
    }

    // Confirm button
    if (btnConfirm) {
        btnConfirm.addEventListener('click', () => {
            if (!activePinId) return;

            // Save confirmation to localStorage
            const confirmed = getConfirmedPins();
            confirmed[activePinId] = true;
            localStorage.setItem('roadguard_confirmed', JSON.stringify(confirmed));

            // Update count in popup
            const currentCount = parseInt(popupConfirms.textContent);
            popupConfirms.textContent = currentCount + 1;

            // Animate the change
            btnConfirm.innerHTML  = '<i class="fa-solid fa-circle-check"></i> Confirmed!';
            btnConfirm.disabled   = true;
            setTimeout(() => {
                btnConfirm.style.display   = 'none';
                popupAlready.style.display = 'flex';
            }, 900);
        });
    }

    // --- DOM References ---
    const btnUploadPhoto    = document.getElementById('btn-upload-photo');
    const btnUploadDashcam  = document.getElementById('btn-upload-dashcam');
    const photoUploadInput  = document.getElementById('photo-upload');
    const dashcamUploadInput = document.getElementById('dashcam-upload');
    const cameraUi          = document.getElementById('camera-ui');
    const imagePreview      = document.getElementById('image-preview');
    const videoPreview      = document.getElementById('video-preview');
    const locationText      = document.getElementById('location-text');
    const manualLocationInput = document.getElementById('manual-location-input');

    // --- Location Helpers ---
    const resetLocationToLive = () => {
        if (locationText && manualLocationInput) {
            locationText.style.display = 'block';
            locationText.textContent = 'MG Road Intersection, 560001 (Live)';
            locationText.style.color = '';
            manualLocationInput.style.display = 'none';
        }
    };

    const setLocationForDashcam = () => {
        if (locationText && manualLocationInput) {
            locationText.style.display = 'block';
            locationText.textContent = 'Extracted from Dashcam Metadata';
            locationText.style.color = 'var(--semantic-green)';
            manualLocationInput.style.display = 'none';
        }
    };

    const setLocationForGallery = () => {
        if (locationText && manualLocationInput) {
            locationText.style.display = 'none';
            manualLocationInput.style.display = 'block';
            manualLocationInput.focus();
        }
    };

    // --- Sequential View Logic ---
    // Controls panel is shown/hidden via INLINE transform only (no CSS class toggle)
    // to avoid any conflict between CSS class and inline style specificity.
    const reportControlsPanel = document.getElementById('report-controls-panel');
    const btnContinueReport   = document.getElementById('btn-continue-report');
    const aiProcessingOverlay = document.getElementById('ai-processing-overlay');

    const showReportControls = () => {
        if (!reportControlsPanel) return;
        reportControlsPanel.style.transition = 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)';
        reportControlsPanel.style.transform  = 'translateY(0)';
        reportControlsPanel.style.pointerEvents = 'all';
    };

    const hideReportControls = () => {
        if (!reportControlsPanel) return;
        reportControlsPanel.style.transition = 'transform 0.3s cubic-bezier(0.4, 0, 1, 1)';
        reportControlsPanel.style.pointerEvents = 'none';
        reportControlsPanel.style.transform  = 'translateY(100vh)';
    };

    // "Review Results" button reveals the controls panel
    if (btnContinueReport) {
        btnContinueReport.addEventListener('click', () => {
            btnContinueReport.style.display = 'none';
            showReportControls();
        });
    }

    // --- AI DOM References ---
    const aiStatusText   = document.getElementById('ai-status-text');
    const aiScoreBar     = document.getElementById('ai-score-bar');
    const aiScoreText    = document.getElementById('ai-score-text');
    const aiTrafficDots  = document.getElementById('ai-traffic-dots');
    const aiTrafficText  = document.getElementById('ai-traffic-text');
    const aiBoundingBox  = document.getElementById('ai-bounding-box');
    const aiBoundingLabel = document.getElementById('ai-bounding-label');
    const previewBanner  = document.getElementById('preview-banner');

    // --- AI Simulation ---
    const simulateAIAnalysis = (mediaType) => {
        if (!aiStatusText || !aiScoreBar || !aiScoreText || !aiTrafficDots || !aiTrafficText) return;

        // Hide bounding box & continue button immediately
        if (aiBoundingBox)  aiBoundingBox.style.display  = 'none';
        if (btnContinueReport) btnContinueReport.style.display = 'none';

        if (mediaType === 'live') {
            // Live camera: reset to waiting state
            aiScoreBar.style.width = '0%';
            aiScoreText.textContent = '--/100';
            aiTrafficText.textContent = '--';
            aiStatusText.textContent = 'AI Waiting...';
            let dotsHtml = '';
            for (let i = 0; i < 5; i++) dotsHtml += '<div class="dot"></div>';
            aiTrafficDots.innerHTML = dotsHtml;
            if (aiProcessingOverlay) aiProcessingOverlay.style.display = 'none';
            return;
        }

        // Show scanning overlay
        aiStatusText.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:5px;"></i> Analyzing...';
        aiScoreBar.className   = 'score-fill';
        aiScoreBar.style.width = '0%';
        aiScoreText.className  = 'metric-value';
        aiScoreText.textContent = '--/100';
        aiTrafficText.textContent = '--';
        let dotsHtml = '';
        for (let i = 0; i < 5; i++) dotsHtml += '<div class="dot"></div>';
        aiTrafficDots.innerHTML = dotsHtml;
        if (aiProcessingOverlay) aiProcessingOverlay.style.display = 'block';

        // 2-second simulated YOLO delay
        setTimeout(() => {
            if (aiProcessingOverlay) aiProcessingOverlay.style.display = 'none';

            aiStatusText.textContent = 'AI Analysis Complete';
            aiStatusText.style.color = 'var(--semantic-green)';
            setTimeout(() => {
                aiStatusText.style.color = '';
                aiStatusText.textContent = 'AI Analysis';
            }, 2500);

            let dotsCount = 0;

            if (mediaType === 'photo') {
                aiScoreBar.style.width = '45%';
                aiScoreBar.classList.add('bg-yellow');
                aiScoreText.textContent = '45/100 Moderate';
                aiScoreText.classList.add('text-yellow');
                aiTrafficText.textContent = 'Low';
                dotsCount = 2;

                if (aiBoundingBox && aiBoundingLabel) {
                    aiBoundingBox.style.display = 'block';
                    aiBoundingBox.style.top    = '38%';
                    aiBoundingBox.style.left   = '25%';
                    aiBoundingBox.style.width  = '130px';
                    aiBoundingBox.style.height = '90px';
                    aiBoundingBox.style.borderColor = 'var(--semantic-yellow)';
                    aiBoundingLabel.textContent = 'Uneven 78%';
                    aiBoundingLabel.style.backgroundColor = 'var(--semantic-yellow)';
                    aiBoundingLabel.style.color = '#000';
                }

            } else if (mediaType === 'video') {
                aiScoreBar.style.width = '92%';
                aiScoreBar.classList.add('bg-red');
                aiScoreText.textContent = '92/100 Severe';
                aiScoreText.classList.add('text-red');
                aiTrafficText.textContent = 'Heavy';
                dotsCount = 5;

                if (aiBoundingBox && aiBoundingLabel) {
                    aiBoundingBox.style.display = 'block';
                    aiBoundingBox.style.top    = '50%';
                    aiBoundingBox.style.left   = '40%';
                    aiBoundingBox.style.width  = '160px';
                    aiBoundingBox.style.height = '110px';
                    aiBoundingBox.style.borderColor = 'var(--semantic-red)';
                    aiBoundingLabel.textContent = 'Pothole 92%';
                    aiBoundingLabel.style.backgroundColor = 'var(--semantic-red)';
                    aiBoundingLabel.style.color = '#fff';
                }
            }

            // Draw traffic density dots
            dotsHtml = '';
            for (let i = 0; i < 5; i++) {
                dotsHtml += `<div class="dot ${i < dotsCount ? 'active' : ''}"></div>`;
            }
            aiTrafficDots.innerHTML = dotsHtml;

            // Show the "Review Results" continue button
            if (btnContinueReport) btnContinueReport.style.display = 'block';

        }, 2000);
    };

    // --- Media Selection Handler ---
    const handleMediaSelection = (file, mediaType) => {
        if (!file) return;

        // Hide default camera UI
        if (cameraUi) cameraUi.style.display = 'none';

        const fileURL = URL.createObjectURL(file);

        if (file.type.startsWith('image/')) {
            if (videoPreview) { videoPreview.style.display = 'none'; videoPreview.pause(); }
            if (imagePreview) { imagePreview.src = fileURL; imagePreview.style.display = 'block'; }
            setLocationForGallery();
        } else if (file.type.startsWith('video/')) {
            if (imagePreview) imagePreview.style.display = 'none';
            if (videoPreview) { videoPreview.src = fileURL; videoPreview.style.display = 'block'; }
            setLocationForDashcam();
        }

        // Show the preview banner
        if (previewBanner) previewBanner.style.display = 'block';

        // Hide controls to show full preview, then start AI
        hideReportControls();
        simulateAIAnalysis(mediaType);
    };

    // Upload buttons
    if (btnUploadPhoto && photoUploadInput) {
        btnUploadPhoto.addEventListener('click', () => photoUploadInput.click());
        photoUploadInput.addEventListener('change', (e) => handleMediaSelection(e.target.files[0], 'photo'));
    }

    if (btnUploadDashcam && dashcamUploadInput) {
        btnUploadDashcam.addEventListener('click', () => dashcamUploadInput.click());
        dashcamUploadInput.addEventListener('change', (e) => handleMediaSelection(e.target.files[0], 'video'));
    }

    // Capture (live) button — resets to default camera view
    const btnCapture = document.getElementById('btn-capture');
    if (btnCapture) {
        btnCapture.addEventListener('click', () => {
            if (imagePreview) imagePreview.style.display = 'none';
            if (videoPreview) { videoPreview.style.display = 'none'; videoPreview.pause(); }
            if (cameraUi) cameraUi.style.display = 'flex';
            if (previewBanner) previewBanner.style.display = 'none'; // Hide banner on live camera
            resetLocationToLive();
            showReportControls(); // Bring controls back up when going to live camera
            simulateAIAnalysis('live');

            // Flash effect
            const preview = document.querySelector('.camera-preview');
            const flash = document.createElement('div');
            flash.style.cssText = 'position:absolute;top:0;bottom:0;left:0;right:0;background:white;opacity:0.8;z-index:50;transition:opacity 0.2s;pointer-events:none;';
            preview.appendChild(flash);
            setTimeout(() => { flash.style.opacity = '0'; setTimeout(() => flash.remove(), 200); }, 100);
        });
    }

    // --- My Reports ---
    const renderMyReports = () => {
        const list = document.getElementById('my-reports-list');
        const badge = document.getElementById('my-reports-count');
        const emptyState = document.getElementById('reports-empty-state');
        if (!list || !badge) return;

        const reports = JSON.parse(localStorage.getItem('roadguard_reports') || '[]');
        badge.textContent = reports.length;

        // Remove old cards (keep empty state element)
        list.querySelectorAll('.report-history-card').forEach(el => el.remove());

        if (reports.length === 0) {
            if (emptyState) emptyState.style.display = 'flex';
            return;
        }

        if (emptyState) emptyState.style.display = 'none';

        // Render most recent first
        [...reports].reverse().forEach(report => {
            const isVideo   = report.mediaType === 'video';
            const isSevere  = report.score >= 70;
            const isMod     = report.score >= 40 && report.score < 70;
            const colorClass = isSevere ? 'bg-red-light text-red' : isMod ? 'bg-yellow-light text-yellow' : 'bg-green-light text-green';
            const scoreClass = isSevere ? 'text-red' : isMod ? 'text-yellow' : 'text-green';
            const icon = isSevere ? 'fa-triangle-exclamation' : isMod ? 'fa-road-spikes' : 'fa-circle-check';

            const card = document.createElement('div');
            card.className = 'report-history-card glass-panel';
            card.innerHTML = `
                <div class="report-card-icon ${colorClass}">
                    <i class="fa-solid ${icon}"></i>
                </div>
                <div class="report-card-info">
                    <h4>${report.label}</h4>
                    <p><i class="fa-solid fa-location-dot" style="margin-right:4px;"></i>${report.location}</p>
                    <p style="margin-top:2px;"><i class="fa-regular fa-clock" style="margin-right:4px;"></i>${report.time} &nbsp;·&nbsp; ${isVideo ? 'Dashcam' : 'Photo'}</p>
                </div>
                <div class="report-card-score ${scoreClass}">${report.score}/100</div>
            `;
            list.appendChild(card);
        });
    };

    // Re-render My Reports whenever the Community tab is opened
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            if (item.getAttribute('data-target') === 'view-community') {
                renderMyReports();
            }
        });
    });

    // Render on load too (in case Community is default or user refreshes on it)
    renderMyReports();

    // --- Submit Report ---
    const btnSubmitReport = document.getElementById('btn-submit-report');
    if (btnSubmitReport) {
        btnSubmitReport.addEventListener('click', () => {
            const originalText = btnSubmitReport.textContent;
            btnSubmitReport.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
            btnSubmitReport.style.opacity = '0.8';

            setTimeout(() => {
                btnSubmitReport.innerHTML = '<i class="fa-solid fa-check"></i> Report Submitted!';
                btnSubmitReport.style.backgroundColor = 'var(--semantic-green)';
                btnSubmitReport.style.opacity = '1';

                // --- Save report to localStorage ---
                const scoreEl    = document.getElementById('ai-score-text');
                const locationEl = document.getElementById('location-text');
                const manualEl   = document.getElementById('manual-location-input');
                const timeEl     = document.getElementById('current-time');

                const scoreMatch = scoreEl ? scoreEl.textContent.match(/(\d+)\/100/) : null;
                const score = scoreMatch ? parseInt(scoreMatch[1]) : 0;
                const label = score >= 70 ? 'Severe Pothole' : score >= 40 ? 'Uneven Surface' : 'Minor Defect';
                const location = (manualEl && manualEl.style.display !== 'none' && manualEl.value)
                    ? manualEl.value
                    : (locationEl ? locationEl.textContent : 'Unknown Location');

                const report = {
                    id: Date.now(),
                    label,
                    score,
                    location,
                    time: timeEl ? timeEl.textContent : new Date().toLocaleTimeString(),
                    mediaType: aiBoundingLabel && aiBoundingLabel.textContent.includes('Pothole') ? 'video' : 'photo',
                };

                const existing = JSON.parse(localStorage.getItem('roadguard_reports') || '[]');
                existing.push(report);
                localStorage.setItem('roadguard_reports', JSON.stringify(existing));

                // Reset preview state
                if (previewBanner) previewBanner.style.display = 'none';
                if (aiBoundingBox) aiBoundingBox.style.display = 'none';
                if (imagePreview) imagePreview.style.display = 'none';
                if (videoPreview) { videoPreview.style.display = 'none'; videoPreview.pause(); }
                if (cameraUi) cameraUi.style.display = 'flex';

                setTimeout(() => {
                    btnSubmitReport.textContent = originalText;
                    btnSubmitReport.style.backgroundColor = 'var(--primary-blue)';
                    showReportControls();
                    const communityNav = document.querySelector('.nav-item[data-target="view-community"]');
                    if (communityNav) communityNav.click();
                }, 1500);
            }, 1000);
        });
    }

});
