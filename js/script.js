document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    if (!window.jQuery?.scrollify) return;
    $.scrollify({
        section : ".scrollPart",
        scrollbars: true,
        setHeights: false,
    });
});

function initMobileMenu() {
    const header = document.querySelector('.header_section');
    const links = header?.querySelector('.navbar-links .overlay-content');
    if (!links?.querySelector('.highlights-menu') || !window.HTMLDialogElement) return;

    const mobile = window.matchMedia('(max-width: 900px)');
    const bar = header.querySelector('.container-fluid');
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'menu-icon';
    trigger.setAttribute('aria-label', 'Open menu');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', 'mobile-menu');
    trigger.setAttribute('aria-expanded', 'false');

    const menu = document.createElement('dialog');
    menu.id = 'mobile-menu';
    menu.setAttribute('aria-label', 'Site menu');
    menu.innerHTML = `
        <div class="mobile-bar">
            <button type="button" class="menu-icon" aria-label="Close menu" autofocus></button>
        </div>
        <nav aria-label="Main"></nav>
        <div class="menu-signature" aria-hidden="true">
            <img src="img/1_2.png" alt="" width="1887" height="1385">
        </div>`;
    menu.querySelector('.mobile-bar').prepend(bar.querySelector('.navbar-brand-item').cloneNode(true));

    // Use the existing links so both menus follow the same order and destinations.
    const nav = menu.querySelector('nav');
    for (const item of links.children) {
        const label = item.querySelector('a') || item;
        const title = label.textContent.replace('▾', '').trim().toLowerCase();
        if (item.matches('a')) {
            const link = item.cloneNode(false);
            link.textContent = title;
            nav.append(link);
        } else {
            const group = document.createElement('details');
            group.name = 'mobile-sections';
            const summary = document.createElement('summary');
            summary.textContent = title;
            const list = item.querySelector('ul').cloneNode(true);
            list.removeAttribute('class');
            group.append(summary, list);
            nav.append(group);
        }
    }

    bar.append(trigger);
    document.body.append(menu);
    header.classList.add('has-mobile-menu');
    trigger.addEventListener('click', () => {
        menu.showModal();
        menu.scrollTop = 0;
        trigger.setAttribute('aria-expanded', 'true');
        document.documentElement.classList.add('menu-open');
    });
    // Keep gestures inside the dialog. Re-enabling Scrollify would snap to a section.
    for (const type of ['wheel', 'touchstart', 'touchmove', 'touchend', 'keydown']) {
        menu.addEventListener(type, event => event.stopPropagation());
    }
    menu.addEventListener('click', event => {
        if (event.target.closest('button, a') || event.clientY > menu.getBoundingClientRect().bottom) {
            menu.close();
        }
    });
    menu.addEventListener('close', () => {
        trigger.setAttribute('aria-expanded', 'false');
        document.documentElement.classList.remove('menu-open');
        menu.querySelectorAll('details').forEach(group => group.open = false);
    });
    mobile.addEventListener('change', () => menu.close());
}

window.addEventListener('scroll', function() {
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight) {
        var header = document.querySelector('.header_section');
        if (header) {
            header.style.background = 'rgba(241, 231, 217, 1)';
        }
    } else {
        header = document.querySelector('.header_section');
        if (header) {
            header.style.background = 'rgba(241, 231, 217, 0.7)';
        }
    }
});

var player;
function onYouTubeIframeAPIReady() {
    player = new YT.Player('socialButterflyYoutubeVideo', {
        height: '100%',
        width: '100%',
        videoId: 'zDGY77uq-0U',    
        events: {
            'onStateChange': onPlayerStateChange
        }
    });
}

var isVideoPlaying = false;
function onPlayerStateChange(event) {
    if(event.data === YT.PlayerState.PLAYING) {
        isVideoPlaying = true;
    } else {
        isVideoPlaying = false;
    }
    console.log('Video playing status changed:', isVideoPlaying);
}

var counter = 2;

let autoSlideInterval; // 定义计时器变量

function resetAutoSlide() {
    clearInterval(autoSlideInterval); // 清除现有计时器
    autoSlideInterval = setInterval(autoSlide, 6000); // 重新启动计时器
}

function autoSlide() {
    console.log('Checking if video is playing:', isVideoPlaying);

    if (isVideoPlaying) {
        return;
    }

    for (let i = 1; i <= 5; i++) {
        const radio = document.getElementById('radio' + i);
        if (radio && radio.checked) {
            counter = parseInt(radio.id.replace('radio', ''));
            break;
        }
    }
    counter++;
    if (counter > 5) {
        counter = 1;
    }
    const nextRadio = document.getElementById('radio' + counter);
    if (nextRadio) {
        nextRadio.checked = true;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('radio1')) resetAutoSlide();
    document.querySelectorAll('.project-carousel').forEach(initProjectCarousel);
});

function initProjectCarousel(gallery) {
    const track = gallery.querySelector('.carousel-track');
    const slides = Array.from(track.children);
    if (slides.length < 2) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const dots = document.createElement('div');
    dots.className = 'carousel-dots';
    let current = 0;

    function show(index) {
        const next = (index + slides.length) % slides.length;
        track.scrollTo({
            left: next * track.clientWidth,
            behavior: reducedMotion.matches ? 'instant' : 'smooth'
        });
    }

    function button(label, action) {
        const control = document.createElement('button');
        control.type = 'button';
        control.setAttribute('aria-label', label);
        control.addEventListener('click', action);
        return control;
    }

    const previous = button('Previous image', () => show(current - 1));
    previous.className = 'nav-arrow left';
    previous.textContent = '‹';
    const next = button('Next image', () => show(current + 1));
    next.className = 'nav-arrow right';
    next.textContent = '›';
    slides.forEach((slide, index) => {
        const label = slide.querySelector('figcaption h2')?.textContent || slide.alt;
        dots.append(button('Show image ' + (index + 1) + ': ' + label, () => show(index)));
    });
    gallery.append(previous, next, dots);
    dots.children[0].setAttribute('aria-current', 'true');
    track.addEventListener('scroll', () => {
        const index = Math.round(track.scrollLeft / track.clientWidth);
        if (index === current || !dots.children[index]) return;
        dots.children[current].removeAttribute('aria-current');
        current = index;
        dots.children[current].setAttribute('aria-current', 'true');
    });

    if (gallery.hasAttribute('data-autoplay') && !reducedMotion.matches) {
        const timer = setInterval(() => {
            if (!document.hidden && !gallery.matches(':hover, :focus-within')) show(current + 1);
        }, 6000);
        const stop = () => clearInterval(timer);
        gallery.addEventListener('pointerdown', stop, { once: true });
        gallery.addEventListener('focusin', stop, { once: true });
    }
}

function changeSlide(direction) {
    const totalSlides = 5; // 总共的图片数量
    let currentSlide = 1;

    for (let i = 1; i <= totalSlides; i++) {
        const radio = document.getElementById('radio' + i);
        if (radio && radio.checked) {
            currentSlide = i;
            break;
        }
    }

    let nextSlide = currentSlide + direction;
    if (nextSlide < 1) {
        nextSlide = totalSlides;
    } else if (nextSlide > totalSlides) {
        nextSlide = 1;
    }

    const nextRadio = document.getElementById('radio' + nextSlide);
    if (nextRadio) {
        nextRadio.checked = true;
    }

    resetAutoSlide(); // 按下按钮后重置计时器
}

document.addEventListener('DOMContentLoaded', function() {
    const imgCards = document.querySelectorAll('.product-img-card');

    imgCards.forEach(function(imgCard) {
        imgCard.addEventListener('click', function() {
            const detailGallery = imgCard.closest('.detail-gallery');
            imgCard.classList.toggle('zoomed');
            detailGallery.classList.toggle('zoomed');
        });
    });
});
