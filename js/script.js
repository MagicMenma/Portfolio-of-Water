document.addEventListener('DOMContentLoaded', () => {
    if (!window.jQuery?.scrollify) return;
    $.scrollify({
        section : ".scrollPart",
        scrollbars: true,
        setHeights: false,
    });
});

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
