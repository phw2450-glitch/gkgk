// ===== BIKE DATA =====
const bikes = [
    {
        id: 1, category: 'road',
        name: 'VELOX R7 Pro', cat: 'ROAD',
        desc: '경량 카본 프레임과 시마노 울테그라 22단 변속기로 최상의 퍼포먼스를 경험하세요.',
        price: '₩1,850,000', badge: '베스트셀러',
        bgColor: '#eef3ff', frameColor: '#1d3557', wheelColor: '#e63946'
    },
    {
        id: 2, category: 'mtb',
        name: 'VELOX M5 Trail', cat: 'MTB',
        desc: '29인치 휠과 Fox 서스펜션으로 어떤 지형도 정복하는 최강의 MTB.',
        price: '₩1,320,000', badge: '신제품',
        bgColor: '#fff3ee', frameColor: '#2a4a1a', wheelColor: '#f4a261'
    },
    {
        id: 3, category: 'city',
        name: 'VELOX C3 Urban', cat: '시티',
        desc: '도심 통근에 최적화된 편안한 자세와 내장 조명, 패니어 랙이 기본 장착.',
        price: '₩680,000',
        bgColor: '#f0f9ff', frameColor: '#457b9d', wheelColor: '#2a9d8f'
    },
    {
        id: 4, category: 'electric',
        name: 'VELOX E1 Boost', cat: '전기',
        desc: '80km 주행 가능한 리튬 배터리와 500W 모터로 언덕도 평지처럼 달리세요.',
        price: '₩2,490,000', badge: '추천',
        bgColor: '#f5f0ff', frameColor: '#6d6875', wheelColor: '#e63946'
    },
    {
        id: 5, category: 'road',
        name: 'VELOX R4 Endurance', cat: 'ROAD',
        desc: '장거리 라이딩을 위한 편안한 지오메트리와 디스크 브레이크 탑재.',
        price: '₩1,250,000',
        bgColor: '#eef3ff', frameColor: '#e63946', wheelColor: '#1d3557'
    },
    {
        id: 6, category: 'mtb',
        name: 'VELOX M3 Hardtail', cat: 'MTB',
        desc: '입문자를 위한 가성비 최고의 하드테일 MTB. 견고하고 믿음직한 선택.',
        price: '₩780,000',
        bgColor: '#fff3ee', frameColor: '#2a9d8f', wheelColor: '#f4a261'
    },
];

// ===== RENDER BIKES =====
function createBikeSVG(frameColor, wheelColor) {
    return `<svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
        <circle cx="78" cy="140" r="52" fill="none" stroke="${wheelColor}" stroke-width="6"/>
        <circle cx="78" cy="140" r="7" fill="${wheelColor}"/>
        <line x1="78" y1="88" x2="78" y2="192" stroke="${wheelColor}" stroke-width="2.5" opacity="0.5"/>
        <line x1="26" y1="140" x2="130" y2="140" stroke="${wheelColor}" stroke-width="2.5" opacity="0.5"/>
        <line x1="41" y1="103" x2="115" y2="177" stroke="${wheelColor}" stroke-width="2.5" opacity="0.5"/>
        <line x1="41" y1="177" x2="115" y2="103" stroke="${wheelColor}" stroke-width="2.5" opacity="0.5"/>
        <circle cx="222" cy="140" r="52" fill="none" stroke="${wheelColor}" stroke-width="6"/>
        <circle cx="222" cy="140" r="7" fill="${wheelColor}"/>
        <line x1="222" y1="88" x2="222" y2="192" stroke="${wheelColor}" stroke-width="2.5" opacity="0.5"/>
        <line x1="170" y1="140" x2="274" y2="140" stroke="${wheelColor}" stroke-width="2.5" opacity="0.5"/>
        <line x1="185" y1="103" x2="259" y2="177" stroke="${wheelColor}" stroke-width="2.5" opacity="0.5"/>
        <line x1="185" y1="177" x2="259" y2="103" stroke="${wheelColor}" stroke-width="2.5" opacity="0.5"/>
        <line x1="78" y1="140" x2="150" y2="80" stroke="${frameColor}" stroke-width="6" stroke-linecap="round"/>
        <line x1="150" y1="80" x2="222" y2="140" stroke="${frameColor}" stroke-width="6" stroke-linecap="round"/>
        <line x1="150" y1="80" x2="138" y2="140" stroke="${frameColor}" stroke-width="6" stroke-linecap="round"/>
        <line x1="138" y1="140" x2="78" y2="140" stroke="${frameColor}" stroke-width="6" stroke-linecap="round"/>
        <line x1="150" y1="80" x2="188" y2="52" stroke="${frameColor}" stroke-width="6" stroke-linecap="round"/>
        <line x1="188" y1="52" x2="222" y2="140" stroke="${frameColor}" stroke-width="6" stroke-linecap="round"/>
        <line x1="138" y1="140" x2="128" y2="85" stroke="#457b9d" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="122" cy="82" rx="24" ry="7" fill="${frameColor}"/>
        <line x1="188" y1="52" x2="192" y2="34" stroke="#457b9d" stroke-width="5" stroke-linecap="round"/>
        <line x1="183" y1="34" x2="201" y2="34" stroke="${frameColor}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="138" cy="140" r="9" fill="#457b9d"/>
        <circle cx="138" cy="140" r="16" fill="none" stroke="#457b9d" stroke-width="2" stroke-dasharray="4,2"/>
    </svg>`;
}

function renderBikes(filter = 'all') {
    const grid = document.getElementById('bikesGrid');
    grid.innerHTML = '';
    bikes.forEach((bike, i) => {
        const card = document.createElement('div');
        card.className = 'bike-card fade-in' + (filter !== 'all' && bike.category !== filter ? ' hidden' : '');
        card.style.transitionDelay = `${i * 0.08}s`;
        card.innerHTML = `
            <div class="bike-card-img" style="background:${bike.bgColor}">
                ${createBikeSVG(bike.frameColor, bike.wheelColor)}
                ${bike.badge ? `<span class="bike-badge">${bike.badge}</span>` : ''}
            </div>
            <div class="bike-card-body">
                <div class="bike-card-cat">${bike.cat}</div>
                <div class="bike-card-name">${bike.name}</div>
                <div class="bike-card-desc">${bike.desc}</div>
                <div class="bike-card-footer">
                    <div class="bike-price">${bike.price}</div>
                    <button class="bike-card-btn" onclick="showToast('장바구니에 담겼습니다!')">담기</button>
                </div>
            </div>
        `;
        grid.appendChild(card);
        setTimeout(() => card.classList.add('visible'), 50 + i * 80);
    });
}

// ===== FILTER =====
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderBikes(btn.dataset.filter);
    });
});

// ===== NAVBAR SCROLL =====
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
});

// ===== HAMBURGER =====
document.getElementById('hamburger').addEventListener('click', () => {
    document.querySelector('.nav-links').classList.toggle('open');
});
document.querySelectorAll('.nav-links a').forEach(a => {
    a.addEventListener('click', () => document.querySelector('.nav-links').classList.remove('open'));
});

// ===== STATS COUNTER =====
function animateCounter(el) {
    const target = +el.dataset.target;
    const duration = 1500;
    const step = target / (duration / 16);
    let current = 0;
    const timer = setInterval(() => {
        current = Math.min(current + step, target);
        el.textContent = Math.floor(current).toLocaleString();
        if (current >= target) clearInterval(timer);
    }, 16);
}

const statsObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.querySelectorAll('.stat-num').forEach(animateCounter);
            statsObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.5 });
document.querySelector('.stats') && statsObserver.observe(document.querySelector('.stats'));

// ===== FADE IN OBSERVER =====
const fadeObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('visible');
    });
}, { threshold: 0.1 });

document.querySelectorAll('.feature-card, .contact-item').forEach(el => {
    el.classList.add('fade-in');
    fadeObserver.observe(el);
});

// ===== BIKE CONFIGURATOR =====
const BASE_PRICE = 850000;
const priceMap = {
    bikeType: { road: 200000, mtb: 150000, city: 0, electric: 500000 },
    gearSystem: { '7': 0, '11': 120000, '21': 280000 },
    wheelset: { basic: 0, carbon: 350000, aero: 280000 }
};

function updateConfigPrice() {
    const bikeType = document.getElementById('bikeType').value;
    const gear = document.getElementById('gearSystem').value;
    const wheel = document.getElementById('wheelset').value;
    const total = BASE_PRICE + (priceMap.bikeType[bikeType] || 0) + (priceMap.gearSystem[gear] || 0) + (priceMap.wheelset[wheel] || 0);
    document.getElementById('totalPrice').textContent = '₩' + total.toLocaleString();
}

['bikeType', 'gearSystem', 'wheelset'].forEach(id => {
    document.getElementById(id).addEventListener('change', updateConfigPrice);
});

// Color picker
let selectedColor = '#1d3557';
document.querySelectorAll('.color-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
        document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
        swatch.classList.add('active');
        selectedColor = swatch.dataset.color;
        updateConfigBike(selectedColor);
    });
});

function updateConfigBike(color) {
    document.querySelectorAll('.bike-frame-part').forEach(el => {
        el.setAttribute('fill', color);
        el.setAttribute('stroke', color);
    });
    document.querySelectorAll('.bike-frame-stroke').forEach(el => {
        el.setAttribute('stroke', color);
    });
}

// Size picker
document.querySelectorAll('.size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    });
});

document.getElementById('orderBtn').addEventListener('click', () => {
    showToast('주문이 접수되었습니다! 확인 이메일을 보내드립니다.');
});

// ===== TESTIMONIALS SLIDER =====
const track = document.getElementById('testimonialTrack');
const cards = track.querySelectorAll('.testimonial-card');
const dotsContainer = document.getElementById('testimonialDots');
let currentSlide = 0;
const visibleCount = () => window.innerWidth < 600 ? 1 : window.innerWidth < 900 ? 2 : 3;

function setupDots() {
    const total = Math.ceil(cards.length / visibleCount());
    dotsContainer.innerHTML = '';
    for (let i = 0; i < total; i++) {
        const dot = document.createElement('div');
        dot.className = 'dot' + (i === currentSlide ? ' active' : '');
        dot.addEventListener('click', () => goToSlide(i));
        dotsContainer.appendChild(dot);
    }
}

function goToSlide(index) {
    currentSlide = index;
    const cardWidth = cards[0].offsetWidth + 32;
    track.style.transform = `translateX(-${cardWidth * index * visibleCount()}px)`;
    dotsContainer.querySelectorAll('.dot').forEach((d, i) => d.classList.toggle('active', i === index));
}

setupDots();
setInterval(() => {
    const total = Math.ceil(cards.length / visibleCount());
    goToSlide((currentSlide + 1) % total);
}, 4000);
window.addEventListener('resize', setupDots);

// ===== CONTACT FORM =====
document.getElementById('contactForm').addEventListener('submit', e => {
    e.preventDefault();
    showToast('문의가 성공적으로 접수되었습니다!');
    e.target.reset();
});

// ===== TOAST =====
function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// ===== INIT =====
renderBikes();
