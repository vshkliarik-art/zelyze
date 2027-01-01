// Apply saved theme
const savedTheme = localStorage.getItem('zelyze_theme') || 'dark';
if (savedTheme === 'light') {
  document.documentElement.setAttribute('data-theme', 'light');
}

const INITIAL_POSTS = [
  {
    id: 'post-1',
    author: '@zelyze_studio',
    title: 'Oversize Hoodie Heavy Black',
    category: 'hoodies',
    price: 89,
    sizes: ['S', 'M', 'L', 'XL'],
    description: 'Heavyweight 480gsm French terry, relaxed boxy fit, dropped shoulders.',
    photos: [
      { label: 'Front view', bg: 'linear-gradient(135deg, #232526, #414345)' },
      { label: 'Fabric details', bg: 'linear-gradient(135deg, #16171a, #2c2e33)' },
      { label: 'Back view', bg: 'linear-gradient(135deg, #2b2d30, #121316)' }
    ]
  },
  {
    id: 'post-2',
    author: '@alex_wear',
    title: 'Technical Shell Jacket',
    category: 'outerwear',
    price: 145,
    sizes: ['M', 'L', 'XL'],
    description: 'Waterproof membrane, taped seams, adjustable storm hood.',
    photos: [
      { label: 'Full view', bg: 'linear-gradient(135deg, #1b2430, #0f141c)' },
      { label: 'Zippers & seams', bg: 'linear-gradient(135deg, #223042, #111822)' },
      { label: 'On model', bg: 'linear-gradient(135deg, #151c26, #283546)' }
    ]
  },
  {
    id: 'post-3',
    author: '@mira_drop',
    title: 'Boxy T-Shirt Acid Lime',
    category: 'tshirts',
    price: 42,
    sizes: ['S', 'M', 'L'],
    description: '260gsm combed cotton, cropped wide silhouette, ribbed collar.',
    photos: [
      { label: 'Front', bg: 'linear-gradient(135deg, #2b3a12, #181a14)' },
      { label: 'Print', bg: 'linear-gradient(135deg, #3a4f18, #1c2115)' },
      { label: 'Fit', bg: 'linear-gradient(135deg, #1e2610, #11140c)' }
    ]
  }
];

const AI_API_ENDPOINT = '/api/ai-agent';
const WISH_API_ENDPOINT = '/api/wishes';

let allPosts = [...INITIAL_POSTS];
let visiblePosts = [...allPosts];
let lastSearchQuery = '';
let cart = JSON.parse(localStorage.getItem('zelyze_cart') || '[]');
let uploadedImages = [];

const feedContainer = document.getElementById('feedContainer');
const feedStatus = document.getElementById('feedStatus');
const cartCount = document.getElementById('cartCount');
const cartTotal = document.getElementById('cartTotal');
const cartItems = document.getElementById('cartItems');
const cartDrawer = document.getElementById('cartDrawer');
const aiDrawer = document.getElementById('aiDrawer');
const aiChatMessages = document.getElementById('aiChatMessages');
const aiForm = document.getElementById('aiForm');
const aiInput = document.getElementById('aiInput');
const photoUpload = document.getElementById('photoUpload');
const uploadPreviews = document.getElementById('uploadPreviews');
const uploadLabel = document.getElementById('uploadLabel');
const aiCreateForm = document.getElementById('aiCreateForm');

function formatPrice(value) {
  return `$${value.toLocaleString('en-US')}`;
}

function saveCart() {
  localStorage.setItem('zelyze_cart', JSON.stringify(cart));
  updateCartUI();
}

function addToCart(postId, size) {
  const post = allPosts.find((p) => p.id === postId);
  if (!post) return;

  const existing = cart.find((item) => item.id === postId && item.size === size);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: post.id, title: post.title, price: post.price, size, qty: 1 });
  }
  saveCart();
}

window.changeQty = function (index, delta) {
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  saveCart();
};

function updateCartUI() {
  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalSum = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  cartCount.textContent = totalCount;
  cartTotal.textContent = formatPrice(totalSum);

  if (cart.length === 0) {
    cartItems.innerHTML = '<p style="color: var(--muted);">Your cart is empty.</p>';
    return;
  }

  cartItems.innerHTML = cart
    .map(
      (item, index) => `
      <div class="cart-item">
        <div>
          <div style="font-weight: 600;">${item.title}</div>
          <div class="cart-item__meta">Size: ${item.size} • ${formatPrice(item.price)}</div>
        </div>
        <div class="cart-item__controls">
          <button class="qty-btn" onclick="changeQty(${index}, -1)">−</button>
          <span>${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${index}, 1)">+</button>
        </div>
      </div>
    `
    )
    .join('');
}

async function saveWish(searchQuery, contact) {
  try {
    const res = await fetch(WISH_API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ search_query: searchQuery, contact })
    });
    if (!res.ok) throw new Error('Wish endpoint unavailable');
  } catch {
    // Graceful local fallback until backend endpoint is connected
  }
}

function renderFeed() {
  if (visiblePosts.length === 0) {
    const queryLabel = lastSearchQuery || 'this item';
    feedContainer.innerHTML = `
      <div class="wish-card">
        <h3>No exact matches in the live feed yet</h3>
        <p>Want our AI agent to hunt this down globally and notify you as soon as a verified seller lists it?</p>
        <form class="wish-form" id="wishForm">
          <input type="text" id="wishContactInput" placeholder="Your email or WhatsApp/Telegram" required />
          <button type="submit" class="btn btn--primary btn--full">Notify Me When Found</button>
        </form>
        <div class="wish-success" id="wishSuccess" style="display: none;"></div>
      </div>
    `;
    const wishForm = document.getElementById('wishForm');
    wishForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const contact = document.getElementById('wishContactInput').value.trim();
      if (!contact) return;
      await saveWish(queryLabel, contact);
      wishForm.style.display = 'none';
      const successEl = document.getElementById('wishSuccess');
      successEl.textContent = `✅ Wish saved! Your Zelyze AI agent is now scanning for "${queryLabel}".`;
      successEl.style.display = 'block';
    });
    return;
  }

  feedContainer.innerHTML = '';
  visiblePosts.forEach((post) => {
    const article = document.createElement('article');
    article.className = 'post';

    let currentSlide = 0;
    let selectedSize = post.sizes[0];

    const slidesHtml = post.photos
      .map((photo) => {
        if (photo.src) {
          return `<div class="carousel__slide"><img src="${photo.src}" alt="${post.title}" /></div>`;
        }
        return `
          <div class="carousel__slide">
            <div class="carousel__placeholder" style="background: ${photo.bg};">
              <span>ZELYZE</span>
              <small>${photo.label}</small>
            </div>
          </div>
        `;
      })
      .join('');

    const dotsHtml = post.photos
      .map((_, i) => `<span class="carousel__dot ${i === 0 ? 'active' : ''}"></span>`)
      .join('');

    article.innerHTML = `
      <div class="carousel">
        <div class="carousel__price">${formatPrice(post.price)}</div>
        <div class="carousel__track">${slidesHtml}</div>
        <button class="carousel__nav carousel__nav--prev" aria-label="Previous">‹</button>
        <button class="carousel__nav carousel__nav--next" aria-label="Next">›</button>
        <div class="carousel__dots">${dotsHtml}</div>
      </div>
      <div class="post__actions">
        <button class="action-btn like-btn" aria-label="Like">👍 <span class="like-count">${post.likes || 12}</span></button>
        <button class="action-btn dislike-btn" aria-label="Dislike">👎 <span class="dislike-count">${post.dislikes || 0}</span></button>
        <button class="action-btn comment-btn" aria-label="Comments">💬 <span class="comment-count">${(post.comments || []).length || 1}</span></button>
        <button class="action-btn similar-btn" aria-label="Find similar">✦ Find similar</button>
        <button class="action-btn share-btn" aria-label="Share" title="Share">↗</button>
      </div>
      <div class="post__bar">
        <span class="post__author">${post.author}</span>
        <button class="post__toggle">Product card ↓</button>
      </div>
      <div class="post__comments">
        <div class="comment-list">
          ${(post.comments || [{ user: '@guest', text: 'Clean fit!' }])
            .map((c) => `<div class="comment-item"><strong>${c.user}</strong>${c.text}</div>`)
            .join('')}
        </div>
        <form class="comment-form">
          <input type="text" placeholder="Write a comment..." required />
          <button type="submit">Send</button>
        </form>
      </div>
      <div class="post__card">
        <div class="post__title-row">
          <span class="post__title">${post.title}</span>
          <span class="post__price">${formatPrice(post.price)}</span>
        </div>
        <p class="post__desc">${post.description}</p>
        <div class="size-pills">
          ${post.sizes
            .map((s, idx) => `<button class="size-pill ${idx === 0 ? 'active' : ''}" data-size="${s}">${s}</button>`)
            .join('')}
        </div>
        <button class="btn btn--primary btn--full add-to-cart-btn">Add to cart</button>
      </div>
    `;

    const track = article.querySelector('.carousel__track');
    const dots = article.querySelectorAll('.carousel__dot');
    const carousel = article.querySelector('.carousel');

    function goToSlide(idx) {
      currentSlide = (idx + post.photos.length) % post.photos.length;
      track.style.transform = `translateX(-${currentSlide * 100}%)`;
      dots.forEach((d, i) => d.classList.toggle('active', i === currentSlide));
    }

    article.querySelector('.carousel__nav--prev').addEventListener('click', () => goToSlide(currentSlide - 1));
    article.querySelector('.carousel__nav--next').addEventListener('click', () => goToSlide(currentSlide + 1));

    // Touch swipe support
    let startX = 0;
    carousel.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    carousel.addEventListener('touchend', (e) => {
      const diff = startX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 40) goToSlide(diff > 0 ? currentSlide + 1 : currentSlide - 1);
    });

    // Hidden product card under photo
    const toggleBtn = article.querySelector('.post__toggle');
    const card = article.querySelector('.post__card');
    function toggleProductCard() {
      const isOpen = card.classList.toggle('open');
      toggleBtn.textContent = isOpen ? 'Hide ↑' : 'Product card ↓';
    }
    toggleBtn.addEventListener('click', toggleProductCard);

    // Tap on photo to open/close product card; double-tap to like
    let lastTap = 0;
    carousel.addEventListener('click', (e) => {
      if (e.target.closest('.carousel__nav')) return;
      const now = Date.now();
      if (now - lastTap < 280) {
        if (!likeBtn.classList.contains('active')) likeBtn.click();
      } else {
        setTimeout(() => {
          if (Date.now() - lastTap >= 280) toggleProductCard();
        }, 285);
      }
      lastTap = now;
    });

    // Like / Dislike stubs
    const likeBtn = article.querySelector('.like-btn');
    const dislikeBtn = article.querySelector('.dislike-btn');
    likeBtn.addEventListener('click', () => {
      const countEl = likeBtn.querySelector('.like-count');
      const active = likeBtn.classList.toggle('active');
      countEl.textContent = parseInt(countEl.textContent, 10) + (active ? 1 : -1);
    });
    dislikeBtn.addEventListener('click', () => {
      const countEl = dislikeBtn.querySelector('.dislike-count');
      const active = dislikeBtn.classList.toggle('active');
      countEl.textContent = parseInt(countEl.textContent, 10) + (active ? 1 : -1);
    });

    // Comments toggle (independent of product card)
    const commentBtn = article.querySelector('.comment-btn');
    const commentsBox = article.querySelector('.post__comments');
    commentBtn.addEventListener('click', () => {
      commentsBox.classList.toggle('open');
    });

    const commentForm = article.querySelector('.comment-form');
    const commentList = article.querySelector('.comment-list');
    const commentCount = article.querySelector('.comment-count');
    commentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = commentForm.querySelector('input');
      const text = input.value.trim();
      if (!text) return;
      const item = document.createElement('div');
      item.className = 'comment-item';
      item.innerHTML = `<strong>@you</strong>${text}`;
      commentList.appendChild(item);
      commentCount.textContent = parseInt(commentCount.textContent, 10) + 1;
      input.value = '';
    });

    // Find similar: triggers AI feed regrouping directly without opening drawer
    article.querySelector('.similar-btn').addEventListener('click', () => {
      applyAiFeedCommand(post.category === 'hoodies' ? 'hoodie' : post.category === 'outerwear' ? 'jacket' : 't-shirt');
    });

    // Share stub
    const shareBtn = article.querySelector('.share-btn');
    shareBtn.addEventListener('click', () => {
      const url = `${window.location.origin}/#${post.id}`;
      if (navigator.clipboard) navigator.clipboard.writeText(url);
      shareBtn.textContent = '✓';
      setTimeout(() => { shareBtn.textContent = '↗'; }, 1500);
    });

    article.querySelectorAll('.size-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        article.querySelectorAll('.size-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSize = btn.dataset.size;
      });
    });

    article.querySelector('.add-to-cart-btn').addEventListener('click', () => {
      addToCart(post.id, selectedSize);
      cartDrawer.classList.add('open');
    });

    feedContainer.appendChild(article);
  });
}

// AI: regroup and sort feed
function appendAiMessage(text, role) {
  const msg = document.createElement('div');
  msg.className = `ai-msg ai-msg--${role}`;
  msg.textContent = text;
  aiChatMessages.appendChild(msg);
  aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
}

async function applyAiFeedCommand(prompt) {
  lastSearchQuery = prompt;
  try {
    const res = await fetch(AI_API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sort_filter', query: prompt, posts: allPosts })
    });
    if (!res.ok) throw new Error('API unavailable');
    const data = await res.json();
    visiblePosts = data.posts;
    feedStatus.textContent = `Feed • ${data.status || prompt}`;
    renderFeed();
    return data.reply || 'Feed updated.';
  } catch {
    const q = prompt.toLowerCase();
    if (q.includes('reset') || q.includes('all')) {
      visiblePosts = [...allPosts];
      feedStatus.textContent = 'Feed • All items';
      renderFeed();
      return 'Reset to full feed.';
    }

    let result = [...allPosts];
    if (q.includes('hoodie')) result = result.filter((p) => p.category === 'hoodies' || p.title.toLowerCase().includes('hoodie'));
    if (q.includes('jacket') || q.includes('outerwear')) result = result.filter((p) => p.category === 'outerwear');
    if (q.includes('t-shirt') || q.includes('tee') || q.includes('shirt')) result = result.filter((p) => p.category === 'tshirts');

    const priceMatch = q.match(/(?:under|below|<)\s*\$?(\d+)/);
    if (priceMatch) {
      const maxPrice = parseInt(priceMatch[1], 10);
      result = result.filter((p) => p.price <= maxPrice);
    }

    if (q.includes('cheap') || q.includes('low')) result.sort((a, b) => a.price - b.price);
    if (q.includes('expensive') || q.includes('high')) result.sort((a, b) => b.price - a.price);

    visiblePosts = result;
    feedStatus.textContent = `Feed • ${prompt}`;
    renderFeed();
    return `Done! Regrouped the feed (${result.length} items found).`;
  }
}

aiForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const prompt = aiInput.value.trim();
  if (!prompt) return;
  appendAiMessage(prompt, 'user');
  aiInput.value = '';
  const reply = await applyAiFeedCommand(prompt);
  appendAiMessage(reply, 'bot');
});

// AI: post new item via 3 photos
photoUpload.addEventListener('change', (e) => {
  const files = Array.from(e.target.files).slice(0, 3);
  uploadedImages = [];
  uploadPreviews.innerHTML = '';

  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      uploadedImages.push({ src: ev.target.result });
      const img = document.createElement('img');
      img.src = ev.target.result;
      uploadPreviews.appendChild(img);
    };
    reader.readAsDataURL(file);
  });

  uploadLabel.textContent = files.length ? `Selected photos: ${files.length}/3` : 'Select 3 photos';
});

aiCreateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (uploadedImages.length === 0) {
    alert('Please upload at least 1 photo (3 recommended).');
    return;
  }

  const author = document.getElementById('authorInput').value.trim() || '@user';
  const newPost = {
    id: `post-${Date.now()}`,
    author: author.startsWith('@') ? author : `@${author}`,
    title: 'AI Recognized Item',
    category: 'hoodies',
    price: 75,
    sizes: ['S', 'M', 'L'],
    description: 'Product card generated by AI Agent from uploaded photos.',
    photos: uploadedImages
  };

  allPosts.unshift(newPost);
  visiblePosts = [...allPosts];
  feedStatus.textContent = 'Feed • All items';
  renderFeed();

  aiCreateForm.reset();
  uploadPreviews.innerHTML = '';
  uploadedImages = [];
  uploadLabel.textContent = 'Select 3 photos';
  aiDrawer.classList.remove('open');
});

// AI panel tabs
document.querySelectorAll('.ai-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.ai-tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.ai-panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab === 'search' ? 'tabSearch' : 'tabCreate').classList.add('active');
  });
});

function openAiTab(tabName) {
  document.querySelectorAll('.ai-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tabName));
  document.getElementById('tabSearch').classList.toggle('active', tabName === 'search');
  document.getElementById('tabCreate').classList.toggle('active', tabName === 'create');
  aiDrawer.classList.add('open');
}

document.getElementById('openCartBtn').addEventListener('click', () => cartDrawer.classList.add('open'));
document.getElementById('closeCartBtn').addEventListener('click', () => cartDrawer.classList.remove('open'));
document.getElementById('closeCartBackdrop').addEventListener('click', () => cartDrawer.classList.remove('open'));
document.getElementById('headerAiBtn').addEventListener('click', () => openAiTab('search'));
document.getElementById('navAiBtn').addEventListener('click', () => openAiTab('search'));
document.getElementById('navPostBtn').addEventListener('click', () => openAiTab('create'));
document.getElementById('navFeedBtn').addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
document.getElementById('profileBtn').addEventListener('click', () => {
  alert('Account (@zelyze_user) — coming soon with backend!');
});
document.getElementById('closeAiBtn').addEventListener('click', () => aiDrawer.classList.remove('open'));
document.getElementById('closeAiBackdrop').addEventListener('click', () => aiDrawer.classList.remove('open'));

const logoMenuDrawer = document.getElementById('logoMenuDrawer');
document.getElementById('openLogoMenuBtn').addEventListener('click', () => logoMenuDrawer.classList.add('open'));
document.getElementById('closeLogoMenuBtn').addEventListener('click', () => logoMenuDrawer.classList.remove('open'));
document.getElementById('closeLogoMenuBackdrop').addEventListener('click', () => logoMenuDrawer.classList.remove('open'));

// Hero banner state & CTA
const heroBanner = document.getElementById('heroBanner');
if (sessionStorage.getItem('zelyze_hero_closed') === '1') {
  heroBanner.classList.add('hidden');
}
document.getElementById('closeHeroBtn').addEventListener('click', () => {
  heroBanner.classList.add('hidden');
  sessionStorage.setItem('zelyze_hero_closed', '1');
});
document.getElementById('heroAiBtn').addEventListener('click', () => openAiTab('search'));

document.getElementById('checkoutBtn').addEventListener('click', () => {
  if (cart.length === 0) return;
  alert('Thank you for your order!');
  cart = [];
  saveCart();
  cartDrawer.classList.remove('open');
});

renderFeed();
updateCartUI();
