/**
 * SUNNAT RADIO CALENDAR - GENTLE SNOWFALL ENGINE (js/snowfall.js)
 * Soft, slow, and calm winter snowfall with admin/user Pause & Resume controls.
 */

const SnowfallEngine = (function () {
    // =========================================================================
    // رێکخستنی ئەدمین (Admin Configuration)
    // ئەدمین دەتوانێت لێرەوە بەفر بارین بە تەواوی ڕابگرێت (false) یان بیکاتەوە (true)
    // =========================================================================
    const ADMIN_CONFIG = {
        enabledByDefault: true,
        maxFlakesDesktop: 55,
        maxFlakesMobile: 28,
        minSpeed: 0.32,
        maxSpeed: 0.95
    };

    const STORAGE_KEY = 'sunnat_snowfall_enabled';

    let canvas = null;
    let ctx = null;
    let flakes = [];
    let animationFrameId = null;
    let isRunning = false;
    let isFadingOut = false;
    let masterAlpha = 0;
    let lastTime = 0;
    let resizeTimeout = null;

    function getTargetFlakeCount() {
        return window.innerWidth <= 768 ? ADMIN_CONFIG.maxFlakesMobile : ADMIN_CONFIG.maxFlakesDesktop;
    }

    function createFlake(startAtTop = false) {
        const width = window.innerWidth;
        const height = window.innerHeight;
        const isCrystal = Math.random() < 0.25;
        const radius = isCrystal ? (3.5 + Math.random() * 3.5) : (2.0 + Math.random() * 3.2);

        return {
            x: Math.random() * width,
            y: startAtTop ? -15 - Math.random() * 40 : Math.random() * height,
            radius: radius,
            speedY: ADMIN_CONFIG.minSpeed + Math.random() * (ADMIN_CONFIG.maxSpeed - ADMIN_CONFIG.minSpeed),
            swayAmp: 0.25 + Math.random() * 0.55,
            swayFreq: 0.008 + Math.random() * 0.012,
            phase: Math.random() * Math.PI * 2,
            opacity: 0.5 + Math.random() * 0.4,
            isCrystal: isCrystal,
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.012
        };
    }

    function initFlakes() {
        const count = getTargetFlakeCount();
        flakes = [];
        for (let i = 0; i < count; i++) {
            flakes.push(createFlake(false));
        }
    }

    function resizeCanvas() {
        if (!canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        canvas.style.width = `${window.innerWidth}px`;
        canvas.style.height = `${window.innerHeight}px`;
        if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        const targetCount = getTargetFlakeCount();
        if (flakes.length < targetCount) {
            while (flakes.length < targetCount) {
                flakes.push(createFlake(false));
            }
        } else if (flakes.length > targetCount) {
            flakes.length = targetCount;
        }
    }

    function drawSoftFlake(flake, alphaMultiplier) {
        const alpha = flake.opacity * alphaMultiplier;
        const r = flake.radius;

        // Soft icy-blue outer halo + pure white center for visibility on light background
        const grad = ctx.createRadialGradient(flake.x, flake.y, 0, flake.x, flake.y, r * 1.6);
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        grad.addColorStop(0.55, `rgba(186, 224, 255, ${alpha * 0.85})`);
        grad.addColorStop(1, `rgba(147, 197, 253, 0)`);

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, r * 1.6, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
    }

    function drawCrystalFlake(flake, alphaMultiplier) {
        const alpha = flake.opacity * alphaMultiplier;
        const r = flake.radius;

        ctx.save();
        ctx.translate(flake.x, flake.y);
        ctx.rotate(flake.rotation);
        ctx.strokeStyle = `rgba(125, 185, 245, ${alpha * 0.85})`;
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';

        for (let i = 0; i < 6; i++) {
            ctx.rotate(Math.PI / 3);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -r);
            // Tiny crystal branches
            ctx.moveTo(0, -r * 0.55);
            ctx.lineTo(r * 0.25, -r * 0.8);
            ctx.moveTo(0, -r * 0.55);
            ctx.lineTo(-r * 0.25, -r * 0.8);
            ctx.stroke();
        }

        // Subtle white center dot
        ctx.beginPath();
        ctx.arc(0, 0, 1.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.fill();

        ctx.restore();
    }

    function animate(timestamp) {
        if (!isRunning && !isFadingOut) return;

        if (!lastTime) lastTime = timestamp;
        const dt = Math.min((timestamp - lastTime) / 16.667, 2.5); // Normalized to 60fps
        lastTime = timestamp;

        // Smooth fade-in / fade-out
        if (isFadingOut) {
            masterAlpha = Math.max(0, masterAlpha - 0.03 * dt);
            if (masterAlpha <= 0) {
                isFadingOut = false;
                ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
                animationFrameId = null;
                return;
            }
        } else if (masterAlpha < 1) {
            masterAlpha = Math.min(1, masterAlpha + 0.025 * dt);
        }

        const width = window.innerWidth;
        const height = window.innerHeight;
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < flakes.length; i++) {
            const f = flakes[i];
            f.phase += f.swayFreq * dt;
            f.y += f.speedY * dt;
            f.x += Math.sin(f.phase) * f.swayAmp * dt;
            if (f.isCrystal) {
                f.rotation += f.rotationSpeed * dt;
            }

            // Wrap horizontally & reset at top smoothly
            if (f.x > width + 15) f.x = -15;
            if (f.x < -15) f.x = width + 15;

            if (f.y > height + 15) {
                flakes[i] = createFlake(true);
            }

            if (f.isCrystal) {
                drawCrystalFlake(f, masterAlpha);
            } else {
                drawSoftFlake(f, masterAlpha);
            }
        }

        animationFrameId = requestAnimationFrame(animate);
    }

    function getSavedState() {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const snowParam = urlParams.get('snow');
            if (snowParam === 'off' || snowParam === 'false') return false;
            if (snowParam === 'on' || snowParam === 'true') return true;

            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved !== null) {
                return saved === 'true';
            }
        } catch (e) {
            // Ignore storage access errors
        }
        return ADMIN_CONFIG.enabledByDefault;
    }

    function saveState(enabled) {
        try {
            localStorage.setItem(STORAGE_KEY, String(enabled));
        } catch (e) {
            // Ignore storage access errors
        }
    }

    function start() {
        if (!canvas) return;
        isFadingOut = false;
        if (!isRunning) {
            isRunning = true;
            if (flakes.length === 0) initFlakes();
            lastTime = 0;
            if (!animationFrameId) {
                animationFrameId = requestAnimationFrame(animate);
            }
        }
        saveState(true);
    }

    function stop() {
        if (isRunning) {
            isRunning = false;
            isFadingOut = true;
        }
        saveState(false);
    }

    function toggle() {
        if (isRunning) {
            stop();
            return false;
        } else {
            start();
            return true;
        }
    }

    function init(canvasId) {
        canvas = document.getElementById(canvasId || 'snowfall-canvas');
        if (!canvas) return false;
        ctx = canvas.getContext('2d');
        resizeCanvas();
        initFlakes();

        window.addEventListener('resize', function () {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(resizeCanvas, 150);
        });

        const shouldRun = getSavedState();
        if (shouldRun) {
            start();
        }
        return shouldRun;
    }

    return {
        init: init,
        start: start,
        stop: stop,
        toggle: toggle,
        isRunning: function () {
            return isRunning;
        }
    };
})();
