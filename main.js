// ===== 상품 데이터 =====
const products = [
    {
        id: 1,
        name: 'VELOCE Air S1',
        category: 'road',
        categoryLabel: '로드',
        emoji: '🚴',
        desc: '초경량 카본 로드바이크. 22단 변속, 유압 디스크 브레이크',
        price: 1290000,
        badge: 'BEST',
    },
    {
        id: 2,
        name: 'VELOCE Trail X',
        category: 'mtb',
        categoryLabel: 'MTB',
        emoji: '🚵',
        desc: '풀서스펜션 MTB. 험로도 거뜬한 내구성과 27.5인치 휠',
        price: 1590000,
        badge: null,
    },
    {
        id: 3,
        name: 'VELOCE City C3',
        category: 'city',
        categoryLabel: '시티',
        emoji: '🛴',
        desc: '도심 출퇴근에 최적화된 경량 시티바이크. 내장 7단',
        price: 590000,
        badge: 'NEW',
    },
    {
        id: 4,
        name: 'VELOCE E+ Pro',
        category: 'electric',
        categoryLabel: '전기자전거',
        emoji: '⚡',
        desc: '최대 120km 주행. 스마트 앱 연동 전기자전거',
        price: 2490000,
        badge: 'HOT',
    },
    {
        id: 5,
        name: 'VELOCE Pro R7',
        category: 'road',
        categoryLabel: '로드',
        emoji: '🏆',
        desc: '레이싱 전문 로드바이크. 시마노 105 21단 구동계',
        price: 890000,
        badge: null,
    },
    {
        id: 6,
        name: 'VELOCE E-City',
        category: 'electric',
        categoryLabel: '전기자전거',
        emoji: '🔋',
        desc: '도심 전기자전거. 가볍고 스타일리시한 디자인',
        price: 1890000,
        badge: 'NEW',
    },
    {
        id: 7,
        name: 'VELOCE Kids K5',
        category: 'city',
        categoryLabel: '시티',
        emoji: '🎠',
        desc: '어린이 전용 안전 자전거. 5~10세 추천',
        price: 290000,
        badge: null,
    },
    {
        id: 8,
        name: 'VELOCE Enduro M2',
        category: 'mtb',
        categoryLabel: 'MTB',
        emoji: '🏔️',
        desc: '엔듀로 전문 MTB. 강력한 150mm 트래블 서스펜션',
        price: 2190000,
        badge: null,
    },
];

// ===== 장바구니 상태 =====
let cart = [];
let currentFilter = 'all';

// ===== 상품 렌더링 =====
function formatPrice(price) {
    return '₩' + price.toLocaleString('ko-KR');
}

function renderProducts(filter = 'all') {
    const grid = document.getElementById('productGrid');
    grid.innerHTML = '';

    const filtered = filter === 'all' ? products : products.filter(p => p.category === filter);

    filtered.forEach((product, i) => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.style.animationDelay = `${i * 80}ms`;
        card.innerHTML = `
            <div class="product-img">
                <span>${product.emoji}</span>
                ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}
            </div>
            <div class="product-info">
                <div class="product-category">${product.categoryLabel}</div>
                <div class="product-name">${product.name}</div>
                <div class="product-desc">${product.desc}</div>
                <div class="product-footer">
                    <div class="product-price">${formatPrice(product.price)}</div>
                    <button class="btn-add-cart" data-id="${product.id}">+ 담기</button>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });

    // 담기 버튼 이벤트
    grid.querySelectorAll('.btn-add-cart').forEach(btn => {
        btn.addEventListener('click', () => addToCart(Number(btn.dataset.id)));
    });
}

// ===== 필터 탭 =====
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderProducts(currentFilter);
    });
});

// ===== 장바구니 =====
function addToCart(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;

    const existing = cart.find(item => item.id === id);
    if (existing) {
        existing.qty++;
    } else {
        cart.push({ ...product, qty: 1 });
    }

    updateCartUI();
    showToast(`${product.name} 장바구니에 담았습니다!`);
}

function removeFromCart(id) {
    const idx = cart.findIndex(item => item.id === id);
    if (idx === -1) return;
    if (cart[idx].qty > 1) {
        cart[idx].qty--;
    } else {
        cart.splice(idx, 1);
    }
    updateCartUI();
    renderCartItems();
}

function addQty(id) {
    const item = cart.find(i => i.id === id);
    if (item) item.qty++;
    updateCartUI();
    renderCartItems();
}

function updateCartUI() {
    const total = cart.reduce((sum, item) => sum + item.qty, 0);
    document.getElementById('cartCount').textContent = total;
}

function renderCartItems() {
    const container = document.getElementById('cartItems');
    const totalEl = document.getElementById('cartTotal');

    if (cart.length === 0) {
        container.innerHTML = '<p class="cart-empty">장바구니가 비어있습니다.</p>';
        totalEl.textContent = '₩0';
        return;
    }

    container.innerHTML = '';
    let total = 0;

    cart.forEach(item => {
        total += item.price * item.qty;
        const el = document.createElement('div');
        el.className = 'cart-item';
        el.innerHTML = `
            <span style="font-size:1.8rem">${item.emoji}</span>
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">${formatPrice(item.price)}</div>
            </div>
            <div class="cart-item-qty">
                <button class="qty-btn" data-action="remove" data-id="${item.id}">−</button>
                <span>${item.qty}</span>
                <button class="qty-btn" data-action="add" data-id="${item.id}">+</button>
            </div>
        `;
        container.appendChild(el);
    });

    totalEl.textContent = formatPrice(total);

    container.querySelectorAll('.qty-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = Number(btn.dataset.id);
            btn.dataset.action === 'add' ? addQty(id) : removeFromCart(id);
        });
    });
}

// ===== 모달 =====
const cartModal = document.getElementById('cartModal');

document.getElementById('cartBtn').addEventListener('click', () => {
    renderCartItems();
    cartModal.classList.add('open');
});

document.getElementById('closeCart').addEventListener('click', () => {
    cartModal.classList.remove('open');
});

cartModal.addEventListener('click', e => {
    if (e.target === cartModal) cartModal.classList.remove('open');
});

document.getElementById('checkoutBtn').addEventListener('click', () => {
    if (cart.length === 0) {
        showToast('장바구니가 비어있습니다!');
        return;
    }
    cart = [];
    updateCartUI();
    cartModal.classList.remove('open');
    showToast('🎉 주문이 완료되었습니다! 감사합니다.');
});

// ===== 토스트 =====
let toastTimer;
function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

// ===== 네비바 스크롤 =====
window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

// ===== Intersection Observer (특징 카드 애니메이션) =====
const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const delay = Number(entry.target.dataset.delay || 0);
            setTimeout(() => entry.target.classList.add('visible'), delay);
        }
    });
}, { threshold: 0.2 });

document.querySelectorAll('.feature-card').forEach(card => observer.observe(card));

// ===== 문의 폼 =====
document.getElementById('contactForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('nameInput').value.trim();
    const email = document.getElementById('emailInput').value.trim();
    const msg = document.getElementById('messageInput').value.trim();

    if (!name || !email || !msg) {
        showToast('모든 필드를 입력해주세요.');
        return;
    }

    showToast(`${name}님, 문의가 접수되었습니다!`);
    e.target.reset();
});

// ===== 초기 렌더링 =====
renderProducts();
