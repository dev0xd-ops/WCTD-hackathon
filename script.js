// FoodSwap - Stop Wasting Food Application
// Main JavaScript file

// Global variables
let map;
let userLocation = null;
let foodListings = [];
let userListings = [];
let foodMarkers = [];
let currentUser = null;
let savedListings = [];
let isListView = false;
let currentSortBy = 'newest';
let showingFavoritesOnly = false;
let registeredNGOs = [];
let currentListingToShare = null;
let selectedNGOsForShare = [];

// Initialize the app
document.addEventListener('DOMContentLoaded', function () {
  initializeApp();
  setupEventListeners();
  checkUserSession();
  loadMockData();
});

// Initialize the map
function initializeApp() {
  // Check if Leaflet is loaded
  if (typeof L === 'undefined') {
    console.error('Leaflet library not loaded');
    alert('Map library failed to load. Please refresh the page.');
    return;
  }

  // Get map container
  const mapContainer = document.getElementById('map');
  if (!mapContainer) {
    console.error('Map container not found');
    return;
  }

  try {
    // Initialize Leaflet map
    map = L.map('map').setView([28.6139, 77.209], 13); // Default to Delhi

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors',
    }).addTo(map);

    // Trigger map resize to ensure it displays properly
    setTimeout(() => {
      if (map) {
        map.invalidateSize();
      }
    }, 100);

    // Try to get user's actual location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        function (position) {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          userLocation = { lat, lng };
          map.setView([lat, lng], 14);
        },
        function (error) {
          console.log('Location access denied, using default location');
        }
      );
    }

    // Load listings from localStorage
    loadFromLocalStorage();
    loadSavedListings();
    loadNGOs();
    displayListings(foodListings);
    addMarkersToMap(foodListings);
    // Initialize Foxa chatbot
    initFoxa();
  } catch (e) {
    console.error('Error initializing map:', e);
  }
}

// Setup event listeners
function setupEventListeners() {
  // Modal buttons
  document
    .getElementById('postFoodBtn')
    .addEventListener('click', openPostFoodModal);
  document.getElementById('ngoBtn').addEventListener('click', openNgoModal);
  document
    .getElementById('myListingsBtn')
    .addEventListener('click', openMyListingsModal);
  document
    .getElementById('accountBtn')
    .addEventListener('click', openAccountModal);

  // Modal close buttons
  document.querySelectorAll('.close').forEach((btn) => {
    btn.addEventListener('click', function () {
      this.closest('.modal').classList.remove('show');
    });
  });

  // Close modal on outside click
  window.addEventListener('click', function (event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach((modal) => {
      if (event.target === modal) {
        modal.classList.remove('show');
      }
    });
  });

  // Form submission
  document
    .getElementById('postFoodForm')
    .addEventListener('submit', handleFormSubmit);

  // NGO Registration form
  const ngoRegisterForm = document.getElementById('ngoRegisterForm');
  if (ngoRegisterForm) {
    ngoRegisterForm.addEventListener('submit', handleNGORegister);
  }

  // Filter/search functionality
  document
    .getElementById('searchInput')
    .addEventListener('input', filterListings);
  document
    .getElementById('categoryFilter')
    .addEventListener('change', filterListings);
  document
    .getElementById('distanceFilter')
    .addEventListener('change', filterListings);
  document
    .getElementById('sortFilter')
    .addEventListener('change', function (e) {
      currentSortBy = e.target.value;
      filterListings();
    });

  // Listing action buttons
  document
    .getElementById('toggleFavoritesBtn')
    .addEventListener('click', toggleFavoritesView);
  document
    .getElementById('toggleGridViewBtn')
    .addEventListener('click', toggleGridView);

  // Map click for location selection - add after map is fully loaded
  setTimeout(() => {
    if (map) {
      map.on('click', function (e) {
        const modal = document.getElementById('postFoodModal');
        if (modal && modal.classList.contains('show')) {
          selectLocationOnMap(e.latlng);
        }
      });
    }
  }, 100);

  // Logout button
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
  }
}

// Account Management Functions
function checkUserSession() {
  const savedUser = localStorage.getItem('currentUser');
  if (savedUser) {
    currentUser = JSON.parse(savedUser);
    updateUserUI();
  } else {
    updateUserUI();
  }
}

function updateUserUI() {
  const userStatus = document.getElementById('userStatus');
  const userNameDisplay = document.getElementById('userNameDisplay');

  if (currentUser) {
    userStatus.style.display = 'flex';
    userNameDisplay.textContent = `👤 ${currentUser.name}`;
  } else {
    userStatus.style.display = 'none';
  }
}

function loadSavedListings() {
  const saved = localStorage.getItem('savedListings');
  savedListings = saved ? JSON.parse(saved) : [];
  updateFavCountBadge();
}

function loadNGOs() {
  const saved = localStorage.getItem('registeredNGOs');
  registeredNGOs = saved ? JSON.parse(saved) : [];
}

function openAccountModal() {
  const modal = document.getElementById('accountModal');
  const content = document.getElementById('accountContent');

  if (currentUser) {
    // Show profile if already logged in
    showProfile();
  } else {
    // Show login/register form
    content.innerHTML = `
            <div class="tabs">
                <button class="tab-btn active" onclick="switchTab('login')">Login</button>
                <button class="tab-btn" onclick="switchTab('register')">Register</button>
            </div>

            <div id="login" class="tab-content active">
                <form id="loginForm" class="auth-form" onsubmit="handleLogin(event)">
                    <div class="input-group">
                        <label for="loginEmail">Email:</label>
                        <input type="email" id="loginEmail" required>
                    </div>
                    <div class="input-group">
                        <label for="loginPassword">Password:</label>
                        <input type="password" id="loginPassword" required>
                    </div>
                    <button type="submit" class="btn btn-primary">Login</button>
                </form>
            </div>

            <div id="register" class="tab-content">
                <form id="registerForm" class="auth-form" onsubmit="handleRegister(event)">
                    <div class="input-group">
                        <label for="registerName">Full Name:</label>
                        <input type="text" id="registerName" required>
                    </div>
                    <div class="input-group">
                        <label for="registerEmail">Email:</label>
                        <input type="email" id="registerEmail" required>
                    </div>
                    <div class="input-group">
                        <label for="registerPhone">Phone:</label>
                        <input type="tel" id="registerPhone" required>
                    </div>
                    <div class="input-group">
                        <label for="registerPassword">Password:</label>
                        <input type="password" id="registerPassword" required>
                    </div>
                    <div class="input-group">
                        <label for="registerConfirm">Confirm Password:</label>
                        <input type="password" id="registerConfirm" required>
                    </div>
                    <button type="submit" class="btn btn-primary">Create Account</button>
                </form>
            </div>
        `;
  }

  modal.classList.add('show');
}

function switchTab(tabName) {
  // Hide all tabs
  document.querySelectorAll('.tab-content').forEach((tab) => {
    tab.classList.remove('active');
  });
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.remove('active');
  });

  // Show selected tab
  document.getElementById(tabName).classList.add('active');
  event.target.classList.add('active');
}

function handleLogin(event) {
  event.preventDefault();

  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  // Get all users from localStorage
  const users = JSON.parse(localStorage.getItem('foodSwapUsers') || '[]');
  const user = users.find((u) => u.email === email && u.password === password);

  if (user) {
    currentUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
    };
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    updateUserUI();
    document.getElementById('accountModal').classList.remove('show');
    alert('Login successful!');
  } else {
    alert('Invalid email or password');
  }
}

function handleRegister(event) {
  event.preventDefault();

  const name = document.getElementById('registerName').value;
  const email = document.getElementById('registerEmail').value;
  const phone = document.getElementById('registerPhone').value;
  const password = document.getElementById('registerPassword').value;
  const confirm = document.getElementById('registerConfirm').value;

  if (password !== confirm) {
    alert('Passwords do not match');
    return;
  }

  // Get existing users
  const users = JSON.parse(localStorage.getItem('foodSwapUsers') || '[]');

  // Check if email exists
  if (users.find((u) => u.email === email)) {
    alert('Email already registered');
    return;
  }

  // Create new user
  const newUser = {
    id: Date.now(),
    name,
    email,
    phone,
    password, // Note: In production, this should be hashed
    createdAt: new Date(),
  };

  users.push(newUser);
  localStorage.setItem('foodSwapUsers', JSON.stringify(users));

  // Auto-login
  currentUser = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    phone: newUser.phone,
  };
  localStorage.setItem('currentUser', JSON.stringify(currentUser));
  updateUserUI();
  document.getElementById('accountModal').classList.remove('show');
  alert('Account created successfully!');
}

function showProfile() {
  const modal = document.getElementById('profileModal');
  const content = document.getElementById('profileContent');

  const userListingsCount = userListings.filter(
    (l) => l.userId === currentUser.id
  ).length;
  const activeListings = userListings.filter(
    (l) => l.userId === currentUser.id && l.expiryDate > new Date()
  ).length;

  content.innerHTML = `
        <div style="background: rgba(34, 197, 94, 0.1); padding: 1.5rem; border-radius: 0.8rem; margin-bottom: 1.5rem;">
            <h3 style="margin-bottom: 1rem;">👤 ${currentUser.name}</h3>
            <p><strong>Email:</strong> ${currentUser.email}</p>
            <p><strong>Phone:</strong> ${currentUser.phone}</p>
        </div>

        <div class="profile-stats">
            <div class="stat-item">
                <div class="value">${userListingsCount}</div>
                <div class="label">Total Listings</div>
            </div>
            <div class="stat-item">
                <div class="value">${activeListings}</div>
                <div class="label">Active Now</div>
            </div>
            <div class="stat-item">
                <div class="value">${Math.max(
                  0,
                  userListingsCount - activeListings
                )}</div>
                <div class="label">Expired</div>
            </div>
        </div>

        <h3 style="margin-bottom: 1rem;">Recent Activity</h3>
        <button class="btn btn-secondary" onclick="openMyListingsModal()">View My Listings</button>
        <button class="btn btn-secondary" onclick="openEditProfile()" style="margin-left: 0.5rem;">Edit Profile</button>
    `;

  modal.classList.add('show');
}

function openEditProfile() {
  // You can implement profile editing here
  alert('Edit profile feature - Coming soon!');
}

function logout() {
  currentUser = null;
  localStorage.removeItem('currentUser');
  updateUserUI();
  alert('Logged out successfully');
}

// Listing Management Functions
function openMyListingsModal() {
  if (!currentUser) {
    alert('Please login to view your listings');
    openAccountModal();
    return;
  }

  const modal = document.getElementById('myListingsModal');
  const container = document.getElementById('myListingsContainer');

  const myListings = userListings.filter((l) => l.userId === currentUser.id);

  if (myListings.length === 0) {
    container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <h3>No Listings Yet</h3>
                <p>You haven't posted any food listings yet.</p>
                <button class="btn btn-primary" onclick="openPostFoodModal()">Post Your First Listing</button>
            </div>
        `;
  } else {
    container.innerHTML = '';
    myListings.forEach((listing) => {
      const card = createManageableListingCard(listing);
      container.appendChild(card);
    });
  }

  modal.classList.add('show');
}

function createManageableListingCard(listing) {
  const card = document.createElement('div');
  card.className = 'food-card';

  const timeLeft = getTimeLeft(listing.expiryDate);
  const categoryLabel = getCategoryLabel(listing.category);

  card.innerHTML = `
        <div class="food-card-header">
            <h3>${listing.name}</h3>
            <div class="food-meta">
                <span class="category-badge">${categoryLabel}</span>
                <span>${listing.quantity} ${listing.unit}</span>
            </div>
            <div class="expiry-timer">
                ⏱️ Expires in: ${timeLeft}
            </div>
        </div>
        <div class="food-card-body">
            <div class="quantity-location">
                <span>📍 ${listing.location.address}</span>
            </div>
            <p class="description">${listing.description}</p>
        </div>
        <div class="listing-actions">
            <button class="btn-edit" onclick="editListing('${listing.id}')">✏️ Edit</button>
            <button class="btn-delete" onclick="deleteListing('${listing.id}')">🗑️ Delete</button>
        </div>
    `;

  return card;
}

function editListing(listingId) {
  const listing = userListings.find((l) => l.id == listingId);
  if (!listing) return;

  const newName = prompt('Edit food name:', listing.name);
  if (newName === null) return;

  const newQuantity = prompt('Edit quantity:', listing.quantity);
  if (newQuantity === null) return;

  const newDescription = prompt('Edit description:', listing.description);
  if (newDescription === null) return;

  listing.name = newName;
  listing.quantity = parseFloat(newQuantity);
  listing.description = newDescription;

  saveToLocalStorage();
  displayListings(foodListings);
  openMyListingsModal();
  alert('Listing updated successfully!');
}

function deleteListing(listingId) {
  if (confirm('Are you sure you want to delete this listing?')) {
    userListings = userListings.filter((l) => l.id != listingId);
    foodListings = foodListings.filter((l) => l.id != listingId);
    saveToLocalStorage();
    displayListings(foodListings);
    addMarkersToMap(foodListings);
    openMyListingsModal();
    alert('Listing deleted successfully!');
  }
}

// Load mock data
function loadMockData() {
  const mockListings = [
    {
      id: 1,
      userId: 'demo-1',
      name: 'Fresh Organic Vegetables',
      category: 'vegetables',
      quantity: 5,
      unit: 'kg',
      description:
        'Mixed vegetables: carrots, broccoli, spinach. Picked fresh yesterday.',
      expiryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      location: {
        lat: 28.6139,
        lng: 77.209,
        address: 'Connaught Place, Delhi',
      },
      contact: {
        name: 'Rahul',
        phone: '+91-9876543210',
        email: 'rahul@email.com',
      },
      source: 'restaurant',
    },
    {
      id: 2,
      userId: 'demo-2',
      name: 'Fresh Bread & Pastries',
      category: 'bakery',
      quantity: 12,
      unit: 'pieces',
      description: 'Unsold items from today. Fresh, hygenic.',
      expiryDate: new Date(Date.now() + 4 * 60 * 60 * 1000),
      location: { lat: 28.62, lng: 77.215, address: 'Sector 8, Delhi' },
      contact: {
        name: 'Bakery Owner',
        phone: '+91-9988776655',
        email: 'bakery@email.com',
      },
      source: 'bakery',
    },
    {
      id: 3,
      userId: 'demo-3',
      name: 'Cooked Rice & Dal',
      category: 'cooked',
      quantity: 8,
      unit: 'kg',
      description: 'Cooked this morning. Suitable for community meal.',
      expiryDate: new Date(Date.now() + 3 * 60 * 60 * 1000),
      location: { lat: 28.605, lng: 77.2, address: 'South Delhi, Delhi' },
      contact: {
        name: 'Community Kitchen',
        phone: '+91-8765432109',
        email: 'kitchen@email.com',
      },
      source: 'community',
    },
    {
      id: 4,
      userId: 'demo-4',
      name: 'Seasonal Fruits',
      category: 'fruits',
      quantity: 15,
      unit: 'kg',
      description:
        'Apples, oranges, bananas. Some slightly overripe but still good.',
      expiryDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
      location: { lat: 28.63, lng: 77.22, address: 'Market Area, Delhi' },
      contact: {
        name: 'Fruit Vendor',
        phone: '+91-7654321098',
        email: 'vendor@email.com',
      },
      source: 'market',
    },
    {
      id: 5,
      userId: 'demo-5',
      name: 'Dairy Products',
      category: 'dairy',
      quantity: 3,
      unit: 'liters',
      description: 'Milk, yogurt, paneer. 2 days expiry.',
      expiryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      location: { lat: 28.61, lng: 77.21, address: 'North Delhi, Delhi' },
      contact: {
        name: 'Dairy Owner',
        phone: '+91-6543210987',
        email: 'dairy@email.com',
      },
      source: 'store',
    },
  ];

  foodListings = mockListings;
  saveToLocalStorage();
  displayListings(foodListings);
  addMarkersToMap(foodListings);
}

// Display listings in grid
function displayListings(listings) {
  const container = document.getElementById('listingsContainer');
  container.innerHTML = '';

  if (listings.length === 0) {
    container.innerHTML =
      '<p style="grid-column: 1/-1; text-align: center; color: var(--muted-text);">No listings found</p>';
    return;
  }

  listings.forEach((listing) => {
    const card = createListingCard(listing);
    container.appendChild(card);
  });
}

// Create listing card element
function createListingCard(listing) {
  const card = document.createElement('div');
  card.className = 'food-card';

  const timeLeft = getTimeLeft(listing.expiryDate);
  const categoryLabel = getCategoryLabel(listing.category);

  card.innerHTML = `
        <div class="food-card-header">
            <h3>${listing.name}</h3>
            <div class="food-meta">
                <span class="category-badge">${categoryLabel}</span>
                <span>${listing.quantity} ${listing.unit}</span>
            </div>
            <div class="expiry-timer">
                ⏱️ Expires in: ${timeLeft}
            </div>
        </div>
        <div class="food-card-body">
            <div class="quantity-location">
                <span>📍 ${listing.location.address}</span>
            </div>
            <p class="description">${listing.description}</p>
            <div class="contact-info">
                <p>📞 ${listing.contact.phone}</p>
                <p>📧 ${listing.contact.email}</p>
            </div>
        </div>
        <div class="food-card-footer">
            <button class="btn btn-primary btn-small" onclick="contactSeller('${
              listing.id
            }')">Contact Seller</button>
            <button class="btn btn-secondary btn-small" onclick="viewDetails('${
              listing.id
            }')">View Details</button>
            <button class="btn btn-secondary btn-small" onclick="toggleSaveListing('${
              listing.id
            }')" title="Save listing">
                ${isSavedListing(listing.id) ? '❤️ Saved' : '🤍 Save'}
            </button>
        </div>
        <button class="favorite-btn ${
          isSavedListing(listing.id) ? 'saved' : ''
        }" onclick="toggleSaveListing('${listing.id}')" title="Toggle favorite">
            ${isSavedListing(listing.id) ? '❤️' : '🤍'}
        </button>
    `;

  return card;
}

// Get time remaining until expiry
function getTimeLeft(expiryDate) {
  const now = new Date();
  const diff = expiryDate - now;

  if (diff < 0) return 'Expired';

  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (hours > 24) {
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''}`;
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes}m`;
}

// Get category label
function getCategoryLabel(category) {
  const labels = {
    vegetables: '🥬 Vegetables',
    fruits: '🍎 Fruits',
    cooked: '🍛 Cooked Food',
    bakery: '🥐 Bakery',
    dairy: '🥛 Dairy',
    other: '📦 Other',
  };
  return labels[category] || category;
}

// Add markers to map
function addMarkersToMap(listings) {
  // Clear existing markers
  foodMarkers.forEach((marker) => map.removeLayer(marker));
  foodMarkers = [];

  listings.forEach((listing) => {
    const marker = L.circleMarker(
      [listing.location.lat, listing.location.lng],
      {
        radius: 8,
        fillColor: '#22c55e',
        color: '#16a34a',
        weight: 2,
        opacity: 0.8,
        fillOpacity: 0.7,
      }
    ).addTo(map);

    marker.bindPopup(
      `<strong>${listing.name}</strong><br>${listing.quantity} ${listing.unit}<br><small>${listing.location.address}</small>`
    );
    foodMarkers.push(marker);
  });
}

// Filter listings
function filterListings() {
  applyFiltersAndSort();
}

// Calculate distance between two points
function calculateDistance(point1, point2) {
  const R = 6371; // Earth's radius in km
  const dLat = ((point2.lat - point1.lat) * Math.PI) / 180;
  const dLng = ((point2.lng - point1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((point1.lat * Math.PI) / 180) *
      Math.cos((point2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Saved Listings (Favorites) Functions
function isSavedListing(listingId) {
  return savedListings.includes(listingId);
}

function toggleSaveListing(listingId) {
  if (isSavedListing(listingId)) {
    savedListings = savedListings.filter((id) => id !== listingId);
  } else {
    savedListings.push(listingId);
  }
  localStorage.setItem('savedListings', JSON.stringify(savedListings));
  updateFavCountBadge();
  filterListings();
}

function updateFavCountBadge() {
  document.getElementById('favCount').textContent = savedListings.length;
}

function toggleFavoritesView() {
  showingFavoritesOnly = !showingFavoritesOnly;
  const btn = document.getElementById('toggleFavoritesBtn');

  if (showingFavoritesOnly) {
    btn.style.background = 'rgba(239, 68, 68, 0.2)';
    btn.style.borderColor = '#ef4444';
    btn.style.color = '#fca5a5';
  } else {
    btn.style.background = '';
    btn.style.borderColor = '';
    btn.style.color = '';
  }

  filterListings();
}

// Sorting functions
function sortListings(listings) {
  const sorted = [...listings];

  switch (currentSortBy) {
    case 'expiring':
      // Sort by expiry time (soonest first)
      sorted.sort((a, b) => a.expiryDate - b.expiryDate);
      break;
    case 'closest':
      // Sort by distance (closest first)
      if (userLocation) {
        sorted.sort((a, b) => {
          const distA = calculateDistance(userLocation, a.location);
          const distB = calculateDistance(userLocation, b.location);
          return distA - distB;
        });
      }
      break;
    case 'newest':
    default:
      // Sort by ID (newest first - higher ID = newer)
      sorted.sort((a, b) => b.id - a.id);
  }

  return sorted;
}

// Grid/List View Toggle
function toggleGridView() {
  isListView = !isListView;
  const btn = document.getElementById('toggleGridViewBtn');
  const container = document.getElementById('listingsContainer');

  if (isListView) {
    container.classList.add('list-view');
    btn.textContent = '📊 Grid View';
  } else {
    container.classList.remove('list-view');
    btn.textContent = '📋 List View';
  }
}

// Update filterListings to include sorting and favorites filtering
function applyFiltersAndSort() {
  const searchTerm = document.getElementById('searchInput').value.toLowerCase();
  const category = document.getElementById('categoryFilter').value;
  const distance =
    parseInt(document.getElementById('distanceFilter').value) || Infinity;

  let filtered = foodListings.filter((listing) => {
    // Apply text search
    const nameMatch = listing.name.toLowerCase().includes(searchTerm);

    // Apply category filter
    const categoryMatch = !category || listing.category === category;

    // Apply distance filter
    let distanceMatch = true;
    if (userLocation && distance !== Infinity) {
      const dist = calculateDistance(userLocation, listing.location);
      distanceMatch = dist <= distance;
    }

    // Apply favorites filter
    const favMatch = !showingFavoritesOnly || isSavedListing(listing.id);

    return nameMatch && categoryMatch && distanceMatch && favMatch;
  });

  // Apply sorting
  filtered = sortListings(filtered);

  displayListings(filtered);
  addMarkersToMap(filtered);
}

// Modal functions
function openPostFoodModal() {
  document.getElementById('postFoodModal').classList.add('show');
}

function openNgoModal() {
  document.getElementById('ngoModal').classList.add('show');
  displayNGOs();
}

// NGO Registration Functions
function openNGORegisterModal() {
  document.getElementById('ngoRegisterModal').classList.add('show');
}

function handleNGORegister(event) {
  event.preventDefault();

  const ngo = {
    id: Date.now(),
    name: document.getElementById('ngoName').value,
    type: document.getElementById('ngoType').value,
    email: document.getElementById('ngoEmail').value,
    phone: document.getElementById('ngoPhone').value,
    address: document.getElementById('ngoAddress').value,
    description: document.getElementById('ngoDescription').value,
    capacity: parseFloat(document.getElementById('ngoCapacity').value),
    verified: false,
    createdAt: new Date(),
    donationsReceived: 0,
  };

  registeredNGOs.push(ngo);
  localStorage.setItem('registeredNGOs', JSON.stringify(registeredNGOs));

  // Close modal and show success
  document.getElementById('ngoRegisterModal').classList.remove('show');
  document.getElementById('ngoRegisterForm').reset();
  alert(
    'NGO registered successfully! Your account will be verified within 24 hours.'
  );
}

// Display NGOs
function displayNGOs() {
  const ngoData = [
    {
      name: 'Food for All Foundation',
      description: 'Distributes excess food to homeless shelters',
      verification: '✅ Verified NGO',
      contact: '+91-9876543210',
      capacity: 'Bulk pickup available',
      type: 'charity',
    },
    {
      name: 'Zero Hunger Initiative',
      description: 'Community-based food sharing network',
      verification: '✅ Verified NGO',
      contact: '+91-8765432109',
      capacity: 'Daily collections',
      type: 'foodbank',
    },
    {
      name: 'Waste Warriors',
      description: 'Food waste reduction & redistribution',
      verification: '✅ Verified NGO',
      contact: '+91-7654321098',
      capacity: 'Large quantity pickup',
      type: 'waste',
    },
    {
      name: 'Community Kitchen Network',
      description: 'Serves cooked meals to underprivileged',
      verification: '✅ Verified NGO',
      contact: '+91-6543210987',
      capacity: 'Regular pickups',
      type: 'shelter',
    },
  ];

  // Combine demo NGOs with registered NGOs
  const allNGOs = [...ngoData, ...registeredNGOs];

  const container = document.getElementById('ngoContainer');
  container.innerHTML = `
        <button class="btn btn-primary" onclick="openNGORegisterModal()" style="width: 100%; margin-bottom: 1.5rem;">
            ➕ Register Your NGO
        </button>
    `;

  allNGOs.forEach((ngo) => {
    const card = document.createElement('div');
    card.className = 'ngo-card';
    const verifiedBadge =
      ngo.verification ||
      (ngo.verified ? '✅ Verified' : '⏳ Pending Verification');
    card.innerHTML = `
            <h3>${ngo.name}</h3>
            <p>${ngo.description}</p>
            <p><strong>Email:</strong> ${ngo.email || ngo.contact}</p>
            <p><strong>Phone:</strong> ${ngo.phone || ngo.contact}</p>
            <p><strong>Capacity:</strong> ${ngo.capacity || 'Not specified'} ${
      ngo.capacity && !isNaN(ngo.capacity) ? 'kg' : ''
    }</p>
            <div class="verification-badge">${verifiedBadge}</div>
            <button class="btn btn-primary" style="width: 100%; margin-top: 1rem;" onclick="contactNGO('${
              ngo.email || ngo.contact
            }')">Contact</button>
        `;
    container.appendChild(card);
  });
}

function contactNGO(contact) {
  alert(
    `NGO Contact: ${contact}\n\nPlease use your email client to send a message or call for pickups.`
  );
}

// Handle form submission
function handleFormSubmit(e) {
  e.preventDefault();

  if (!currentUser) {
    alert('Please login to post a listing');
    openAccountModal();
    return;
  }

  const listing = {
    id: Date.now(),
    userId: currentUser.id,
    name: document.getElementById('foodName').value,
    category: document.getElementById('foodCategory').value,
    quantity: parseFloat(document.getElementById('foodQuantity').value),
    unit: 'kg',
    description: document.getElementById('foodDescription').value,
    expiryDate: new Date(document.getElementById('expiryDate').value),
    location: {
      ...userLocation,
      address: document.getElementById('location').value,
    },
    contact: {
      name: currentUser.name,
      phone: document.getElementById('contactPhone').value,
      email: document.getElementById('contactEmail').value,
    },
    source: 'user',
  };

  foodListings.push(listing);
  userListings.push(listing);
  saveToLocalStorage();
  displayListings(foodListings);
  addMarkersToMap(foodListings);

  // Close modal and show success
  document.getElementById('postFoodModal').classList.remove('show');
  document.getElementById('postFoodForm').reset();
  alert('Food listing posted successfully!');
}

// Select location on map
function selectLocationOnMap(latlng) {
  userLocation = { lat: latlng.lat, lng: latlng.lng };
  const locationInput = document.getElementById('location');

  // Get address from coordinates (using a simple format)
  locationInput.value = `Lat: ${latlng.lat.toFixed(
    4
  )}, Lng: ${latlng.lng.toFixed(4)}`;

  // Remove any previous selection marker
  if (window.locationMarker) {
    map.removeLayer(window.locationMarker);
  }

  // Add marker at selected location
  window.locationMarker = L.circleMarker([latlng.lat, latlng.lng], {
    radius: 10,
    fillColor: '#0ea5e9',
    color: '#0284c7',
    weight: 3,
    opacity: 0.9,
    fillOpacity: 0.8,
  }).addTo(map);

  window.locationMarker.bindPopup('Your Location Selected').openPopup();

  // Center map on selected location
  map.setView([latlng.lat, latlng.lng], 15);
}

// Contact seller
function contactSeller(id) {
  const listing = foodListings.find((l) => l.id == id);
  if (listing) {
    alert(
      `Contacting: ${listing.contact.name}\nPhone: ${listing.contact.phone}\nEmail: ${listing.contact.email}`
    );
  }
}

// View details
function viewDetails(id) {
  const listing = foodListings.find((l) => l.id == id);
  if (listing) {
    const modal = document.getElementById('detailModal');
    const content = document.getElementById('detailContent');
    const timeLeft = getTimeLeft(listing.expiryDate);

    content.innerHTML = `
            <h2>${listing.name}</h2>
            <div style="background: rgba(30, 41, 59, 0.6); padding: 1.5rem; border-radius: 0.8rem; margin-bottom: 1.5rem;">
                <p><strong>Category:</strong> ${getCategoryLabel(
                  listing.category
                )}</p>
                <p><strong>Quantity:</strong> ${listing.quantity} ${
      listing.unit
    }</p>
                <p><strong>Location:</strong> ${listing.location.address}</p>
                <p><strong>Expires in:</strong> ${timeLeft}</p>
                <p><strong>Description:</strong> ${listing.description}</p>
            </div>
            <h3>Contact Information</h3>
            <div style="background: rgba(30, 41, 59, 0.6); padding: 1.5rem; border-radius: 0.8rem; margin-bottom: 1.5rem;">
                <p><strong>Name:</strong> ${listing.contact.name}</p>
                <p><strong>Phone:</strong> ${listing.contact.phone}</p>
                <p><strong>Email:</strong> ${listing.contact.email}</p>
            </div>
            <button class="btn btn-primary" style="width: 100%;" onclick="openGoogleMaps(${
              listing.location.lat
            }, ${listing.location.lng})">📍 Get Directions</button>
            <button class="btn btn-secondary" style="width: 100%; margin-top: 0.5rem;" onclick="openShareNGOModal('${id}')">🤝 Share to NGO</button>
        `;
    modal.classList.add('show');
  }
}

function openGoogleMaps(lat, lng) {
  const url = `https://maps.google.com/?q=${lat},${lng}`;
  window.open(url, '_blank');
}

function openShareNGOModal(listingId) {
  currentListingToShare = foodListings.find((l) => l.id == listingId);
  if (!currentListingToShare) return;

  selectedNGOsForShare = [];
  const modal = document.getElementById('shareNGOModal');
  const container = document.getElementById('ngoSelectList');

  const ngoData = [
    {
      name: 'Food for All Foundation',
      email: 'foodforall@email.com',
      capacity: 100,
    },
    {
      name: 'Zero Hunger Initiative',
      email: 'zerohunger@email.com',
      capacity: 150,
    },
    { name: 'Waste Warriors', email: 'warriors@email.com', capacity: 200 },
    {
      name: 'Community Kitchen Network',
      email: 'kitchen@email.com',
      capacity: 120,
    },
  ];

  const allNGOs = [...ngoData, ...registeredNGOs];

  container.innerHTML = '';
  allNGOs.forEach((ngo, index) => {
    const item = document.createElement('div');
    item.className = 'ngo-select-item';
    item.innerHTML = `
            <input type="checkbox" id="ngo-${index}" onchange="toggleNGOSelection(${index}, '${
      ngo.name
    }', '${ngo.email || ngo.contact}')">
            <div class="ngo-select-info">
                <h4>${ngo.name}</h4>
                <p>📧 ${ngo.email || ngo.contact}</p>
                <p>📦 Capacity: ${ngo.capacity || ngo.capacity} kg/day</p>
            </div>
        `;
    container.appendChild(item);
  });

  modal.classList.add('show');
}

function toggleNGOSelection(index, ngoName, ngoEmail) {
  const checkbox = document.getElementById(`ngo-${index}`);
  const item = checkbox.parentElement;

  if (checkbox.checked) {
    item.classList.add('checked');
    selectedNGOsForShare.push({ name: ngoName, email: ngoEmail });
  } else {
    item.classList.remove('checked');
    selectedNGOsForShare = selectedNGOsForShare.filter(
      (n) => n.email !== ngoEmail
    );
  }
}

function sendNGONotifications() {
  if (selectedNGOsForShare.length === 0) {
    alert('Please select at least one NGO');
    return;
  }

  if (!currentListingToShare) return;

  const listingDetails = `
Food Item: ${currentListingToShare.name}
Quantity: ${currentListingToShare.quantity} ${currentListingToShare.unit}
Location: ${currentListingToShare.location.address}
Expires in: ${getTimeLeft(currentListingToShare.expiryDate)}
Description: ${currentListingToShare.description}

Contact: ${currentListingToShare.contact.name}
Phone: ${currentListingToShare.contact.phone}
Email: ${currentListingToShare.contact.email}
    `;

  selectedNGOsForShare.forEach((ngo) => {
    // In a real app, this would send emails via a backend
    console.log(`Notification sent to ${ngo.name} (${ngo.email})`);
  });

  alert(
    `✅ Notifications sent to ${selectedNGOsForShare.length} NGO(s)!\n\nNGO representatives will contact the food donor directly for pickup.`
  );
  document.getElementById('shareNGOModal').classList.remove('show');
  selectedNGOsForShare = [];
}

// Local storage functions
function saveToLocalStorage() {
  localStorage.setItem('foodSwapListings', JSON.stringify(foodListings));
  localStorage.setItem('userListings', JSON.stringify(userListings));
}

function loadFromLocalStorage() {
  const saved = localStorage.getItem('foodSwapListings');
  if (saved) {
    foodListings = JSON.parse(saved).map((item) => ({
      ...item,
      expiryDate: new Date(item.expiryDate),
    }));
  }

  const userSaved = localStorage.getItem('userListings');
  if (userSaved) {
    userListings = JSON.parse(userSaved).map((item) => ({
      ...item,
      expiryDate: new Date(item.expiryDate),
    }));
  }
}

// Refresh listings (remove expired ones)
function refreshListings() {
  const now = new Date();
  foodListings = foodListings.filter((listing) => listing.expiryDate > now);
  saveToLocalStorage();
  displayListings(foodListings);
  addMarkersToMap(foodListings);
}

// Refresh listings every minute
setInterval(refreshListings, 60000);

/* --- Foxa Chatbot Implementation --- */
function initFoxa() {
  // Restore chat history
  const saved = localStorage.getItem('foxaChatHistory');
  const chatWindow = document.getElementById('foxaChatWindow');
  if (!chatWindow) return;

  chatWindow.innerHTML = '';
  let history = [];
  if (saved) {
    try {
      history = JSON.parse(saved);
    } catch (e) {
      history = [];
    }
  }

  history.forEach((msg) => appendFoxaMessage(msg.text, msg.sender));

  // Widget toggle
  const toggle = document.getElementById('foxaToggle');
  const modal = document.getElementById('foxaModal');
  const closeBtn = document.getElementById('foxaClose');

  if (toggle)
    toggle.addEventListener('click', () => {
      modal.classList.add('show');
      // scroll to bottom
      setTimeout(() => (chatWindow.scrollTop = chatWindow.scrollHeight), 120);
    });
  if (closeBtn)
    closeBtn.addEventListener('click', () => modal.classList.remove('show'));

  const form = document.getElementById('foxaForm');
  if (form)
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const input = document.getElementById('foxaInput');
      const text = (input && input.value && input.value.trim()) || '';
      if (!text) return;
      appendFoxaMessage(text, 'user');
      saveFoxaMessage(text, 'user');
      input.value = '';

      // Use local rule-based Foxa (no external LLM)
      const resp = generateSimpleResponse(text);
      appendFoxaMessage(resp, 'foxa');
      saveFoxaMessage(resp, 'foxa');
      chatWindow.scrollTop = chatWindow.scrollHeight;
    });
}

function appendFoxaMessage(text, sender) {
  const chatWindow = document.getElementById('foxaChatWindow');
  if (!chatWindow) return;
  const el = document.createElement('div');
  el.className = `foxa-message ${sender === 'user' ? 'user' : 'foxa'}`;
  el.textContent = text;
  chatWindow.appendChild(el);
}

function saveFoxaMessage(text, sender) {
  const key = 'foxaChatHistory';
  let history = [];
  const saved = localStorage.getItem(key);
  if (saved) {
    try {
      history = JSON.parse(saved);
    } catch (e) {
      history = [];
    }
  }
  history.push({ sender, text, ts: Date.now() });
  localStorage.setItem(key, JSON.stringify(history));
}

// Local LLM shim — use the rule-based generator so Foxa runs fully offline
async function callFoxaLLM(prompt) {
  return generateSimpleResponse(prompt);
}

// Fallback: Generate a simple helpful response
function generateSimpleResponse(userText) {
  const t = userText.toLowerCase();

  if (/bread|loaf/.test(t)) {
    return 'Store bread at room temperature in a bread box for 2-3 days. For longer storage, freeze slices in an airtight bag and toast directly from frozen. Avoid refrigeration as it accelerates staling.';
  }
  if (/apple|fruit|berries/.test(t)) {
    return 'Keep apples in the fridge crisper to slow ripening. Store berries in a breathable container with paper towel. For overripe fruit, slice and freeze for smoothies or baking.';
  }
  if (/vegetable|greens|lettuce/.test(t)) {
    return 'Store leafy greens wrapped in paper towel inside a perforated bag. Blanch and freeze surplus vegetables. Keep root vegetables in a cool, dark place away from ethylene-producing fruits.';
  }
  if (/milk|cheese|dairy|yogurt/.test(t)) {
    return 'Keep dairy in the coldest part of your fridge (not the door). For milk nearing expiry, use in cooking or freeze in portions. Hard cheeses last longer wrapped in cheese paper and parchment, not plastic.';
  }
  if (/rice|grain|pasta/.test(t)) {
    return 'Store dried grains in airtight containers in a cool, dry place. Cool cooked rice quickly and refrigerate. Freeze cooked portions in meal-sized bags for quick use.';
  }
  if (/leftover|cooked/.test(t)) {
    return 'Cool leftovers within 2 hours and refrigerate in shallow containers. Consume within 3-4 days or freeze for longer storage. Reheat until steaming hot before eating.';
  }

  return 'Ask me about preserving bread, fruits, vegetables, dairy, grains, or leftovers. I can give you practical food preservation tips!';
}
