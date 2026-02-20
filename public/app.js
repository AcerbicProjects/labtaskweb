// Elements
const signInOverlay = document.getElementById('signInOverlay');
const usernameInput = document.getElementById('usernameInput');
const signInBtn = document.getElementById('signInBtn');
const mainHeader = document.getElementById('mainHeader');
const logoutBtn = document.getElementById('logoutBtn');
const userInfoNames = document.querySelectorAll('#userName');

const navBtns = document.querySelectorAll('.nav-btn');
const views = document.querySelectorAll('.view-section');

// Action Buttons
// Seed button is now in the overlay
const seedBtn = document.getElementById('seedBtn');
// Dashboard specific buttons
const analyticsBtn = document.getElementById('analyticsBtn');
const mealPlanBtn = document.getElementById('mealPlanBtn');

// Result Containers
const analyticsResult = document.getElementById('analyticsResult');
const mealPlanResult = document.getElementById('mealPlanResult');
const inventoryTableBody = document.querySelector('#inventoryTable tbody');
const wasteTableBody = document.querySelector('#wasteTable tbody');
const mealsTableBody = document.querySelector('#mealsTable tbody');
const profileCard = document.getElementById('profileCard');

let currentUser = null;

// --- Initialization ---

// Check if user is already "logged in" (simulated via seed for now, or could store in localStorage)
// For this demo, we require explicit sign-in every reload or seed.

// --- Event Listeners ---

// Auto-Initialize on Load
window.addEventListener('DOMContentLoaded', async () => {
    // Hide overlay immediately
    signInOverlay.style.display = 'none';

    // Show loading toast
    showToast('Auto-initializing environment...', 'success');

    try {
        // 1. Seed Data
        await fetch('/api/seed', { method: 'POST' });

        // 2. Auto Login
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Demo User' })
        });
        const data = await res.json();

        if (res.ok) {
            login(data);
        } else {
            // Fallback if seeded user name is different
            login({ name: 'Demo User', _id: 'temp_id' });
        }

    } catch (err) {
        showToast('Init error: ' + err.message, 'error');
    }
});

// Logout
logoutBtn.addEventListener('click', () => {
    currentUser = null;
    signInOverlay.style.display = 'flex';
    mainHeader.style.display = 'none';
    usernameInput.value = '';
    showToast('Logged out');
});

// Navigation
// Navigation
navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // 1. Update Nav UI
        navBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // 2. Hide all views
        views.forEach(v => {
            v.style.display = 'none';
            v.style.opacity = '0'; // Reset opacity for fade in
        });

        // 3. Show Target View
        const viewId = btn.dataset.view;
        const targetView = document.getElementById(viewId + 'View');
        if (targetView) {
            targetView.style.display = 'block';

            // Trigger reflow to enable transition
            void targetView.offsetWidth;
            targetView.style.opacity = '1';

            // Special case for dashboard grid
            if (viewId === 'dashboard') {
                const grid = document.getElementById('dashboard');
                grid.style.display = 'grid';
                setTimeout(() => grid.style.opacity = '1', 50);
            }
        }

        // 4. Fetch Data if needed
        if (viewId === 'inventory') fetchInventory();
        if (viewId === 'waste') fetchWasteLogs();
        if (viewId === 'meals') fetchMeals();
        if (viewId === 'profile') renderProfile();
    });
});

// Seed Data (Now in Overlay)
seedBtn.addEventListener('click', async () => {
    setLoading(seedBtn, 'Initializng...');
    try {
        const res = await fetch('/api/seed', { method: 'POST' });
        const data = await res.json();

        if (res.ok) {
            showToast('Data seeded! signing in as "Jane Doe"...', 'success');
            usernameInput.value = 'Jane Doe';
            // Auto sign-in convenience
            setTimeout(() => signInBtn.click(), 1000);
        } else {
            showToast('Error seeding: ' + data.error, 'error');
        }
    } catch (err) {
        showToast('Network error: ' + err.message, 'error');
    } finally {
        setLoading(seedBtn, 'Initialize / Seed Data', false);
    }
});

analyticsBtn.addEventListener('click', async () => {
    setLoading(analyticsBtn, 'Checking...');
    try {
        // 1. Seed Data functionality as requested ("would seed data")
        // NOTE: In a real app this might be destructive, but per user request for this feature:
        await fetch('/api/seed', { method: 'POST' });

        // 2. Run Analytics
        const res = await fetch('/api/analytics', { method: 'POST' });
        const data = await res.json();
        if (res.ok) renderAnalytics(data);
        else showToast('Error: ' + data.message, 'error');
    } catch (err) {
        showToast('Network error: ' + err.message, 'error');
    } finally {
        setLoading(analyticsBtn, 'Run Check', false);
    }
});


// ... (middle of file unchanged) ...


function renderAnalytics(data) {
    const summary = data.summary;
    const forgotten = data.data.forgottenItems;
    const donated = data.data.donatedItems;

    // 1. Descriptive Text
    let html = `
        <div class="analytics-intro">
            <p class="highlight-text">This feature analyzes grocery usage to identify waste patterns and suggest corrective actions.</p>
            
            <div class="feature-explanation">
                <h5>Forgotten Item Detection</h5>
                <ul>
                    <li>Identifies items past expiry with zero consumption</li>
                    <li>Automatically marks them as expired</li>
                    <li>Creates a waste log with reason “forgotten”</li>
                </ul>
            </div>

            <div class="feature-explanation">
                <h5>Smart Donation Suggestions</h5>
                <ul>
                    <li>Detects items expiring within 2 days</li>
                    <li>Excludes frozen items</li>
                    <li>Marks items as donated without deletion</li>
                </ul>
            </div>
        </div>
    `;

    // 2. Graph Container
    html += `
        <div class="chart-container">
            <canvas id="analyticsChart"></canvas>
        </div>
    `;

    // 3. Detailed Lists
    if (forgotten.length > 0) {
        html += `<h5 style="margin-top: 1.5rem">⚠️ Expired & Wasted</h5><ul class="list-group">`;
        forgotten.forEach(item => {
            html += `<li class="list-item">
                <span>${item.name}</span>
                <span class="badge badge-warning">Expired</span>
            </li>`;
        });
        html += `</ul>`;
    }

    if (donated.length > 0) {
        html += `<h5 style="margin-top: 1rem">🤝 Donated to Charity</h5><ul class="list-group">`;
        donated.forEach(item => {
            html += `<li class="list-item">
                <span>${item.name}</span>
                <span class="badge badge-success">Donated</span>
            </li>`;
        });
        html += `</ul>`;
    }

    analyticsResult.innerHTML = html;

    // 4. Render Chart
    const ctx = document.getElementById('analyticsChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Waste Items', 'Donated Items'],
            datasets: [{
                label: 'Items Count',
                data: [summary.forgottenItemsCount, summary.donatedItemsCount],
                backgroundColor: [
                    'rgba(239, 68, 68, 0.7)', // Red for Waste
                    'rgba(16, 185, 129, 0.7)' // Green for Donated
                ],
                borderColor: [
                    'rgba(239, 68, 68, 1)',
                    'rgba(16, 185, 129, 1)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: '#94a3b8' },
                    grid: { color: 'rgba(255, 255, 255, 0.05)' }
                },
                x: {
                    ticks: { color: '#94a3b8' },
                    grid: { display: false }
                }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });
}

mealPlanBtn.addEventListener('click', async () => {
    setLoading(mealPlanBtn, 'Generating...');
    try {
        const res = await fetch('/api/meal-plan', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser._id })
        });
        const data = await res.json();
        if (res.ok) renderMealPlan(data);
        else showToast('Error: ' + data.message, 'error');
    } catch (err) {
        showToast('Network error: ' + err.message, 'error');
    } finally {
        setLoading(mealPlanBtn, 'Generate Plan', false);
    }
});


// --- Functions ---

function login(user) {
    currentUser = user;
    userInfoNames.forEach(el => el.textContent = user.name);

    // UI Transition
    signInOverlay.style.display = 'none';
    mainHeader.style.display = 'flex'; // Show header
    document.getElementById('dashboardView').style.display = 'block'; // Show dashboard
    document.getElementById('dashboard').style.display = 'grid'; // Ensure grid is visible
    document.getElementById('dashboard').style.opacity = '1';

    showToast(`Welcome back, ${user.name}!`);
}

async function fetchInventory() {
    try {
        const res = await fetch('/api/grocery-items');
        const items = await res.json();

        inventoryTableBody.innerHTML = items.map(item => `
            <tr>
                <td>${item.name}</td>
                <td>${item.category}</td>
                <td>${item.quantity} ${item.unit}</td>
                <td>${new Date(item.expiryDate).toLocaleDateString()}</td>
                <td><span class="badge ${getStatusBadge(item.status)}">${item.status}</span></td>
            </tr>
        `).join('');
    } catch (err) {
        console.error(err);
    }
}

async function fetchWasteLogs() {
    try {
        const res = await fetch('/api/waste-logs');
        const logs = await res.json();

        wasteTableBody.innerHTML = logs.map(log => `
            <tr>
                <td>${log.groceryItem ? log.groceryItem.name : 'Unknown Item'}</td>
                <td>${log.reason}</td>
                <td>${log.wastedQuantity}</td>
                <td>${new Date(log.date).toLocaleDateString()}</td>
            </tr>
        `).join('');
    } catch (err) {
        console.error(err);
    }
}

async function fetchMeals() {
    try {
        const res = await fetch('/api/meals');
        const meals = await res.json();

        mealsTableBody.innerHTML = meals.map(meal => `
            <tr>
                <td>${meal.name}</td>
                <td><span class="badge badge-success">${meal.mealType}</span></td>
                <td>${Math.round(meal.totalCalories)} kcal</td>
                <td>${new Date(meal.plannedDate).toLocaleDateString()}</td>
            </tr>
        `).join('');
    } catch (err) {
        console.error(err);
    }
}

function renderProfile() {
    if (!currentUser) return;
    updateProfileCard(currentUser);
}

function updateProfileCard(user) {
    profileCard.innerHTML = `
        <div class="profile-detail-row"><span class="profile-label">Name</span><span class="profile-value">${user.name}</span></div>
        <div class="profile-detail-row"><span class="profile-label">Location</span><span class="profile-value">${user.location || 'N/A'}</span></div>
        <div class="profile-detail-row"><span class="profile-label">Household Size</span><span class="profile-value">${user.householdSize}</span></div>
        <div class="profile-detail-row"><span class="profile-label">Dietary Restrictions</span><span class="profile-value">${user.dietaryRestrictions.join(', ') || 'None'}</span></div>
        <div class="profile-detail-row"><span class="profile-label">Height / Weight</span><span class="profile-value">${user.height}cm / ${user.weight}kg</span></div>
    `;
}

// --- Helpers ---

function getStatusBadge(status) {
    if (status === 'expired') return 'badge-warning';
    if (status === 'donated') return 'badge-success';
    if (status === 'consumed') return 'badge-success'; // Reuse success for now
    return 'badge-success'; // Default
}

function setLoading(btn, text, isLoading = true) {
    if (isLoading) {
        btn.dataset.original = btn.innerText;
        btn.innerText = text;
        btn.disabled = true;
        btn.style.opacity = 0.7;
    } else {
        btn.innerText = btn.dataset.original || text;
        btn.disabled = false;
        btn.style.opacity = 1;
    }
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.style.borderLeftColor = type === 'error' ? 'var(--danger)' : 'var(--success)';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}




function renderMealPlan(data) {
    const meals = data.meals;
    const totalCal = Math.round(data.totalPlanned);

    let html = `
        <div class="stat-group">
            <div class="stat-item">
                <span class="stat-value">${totalCal}</span>
                <span class="stat-label">Total Calories</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${meals.length}</span>
                <span class="stat-label">Meals</span>
            </div>
        </div>
    `;

    meals.forEach(meal => {
        html += `
        <div class="meal-group">
            <div class="meal-title">${meal.name} (${Math.round(meal.totalCalories)} kcal)</div>
            <div class="list-item">
                <span>Ingredients IDs: ${meal.ingredients.length} items</span>
                 <span class="badge badge-success">Ready</span>
            </div> 
        </div>`;
    });

    // Note: In a real app we would populate ingredient names by fetching them or responding with names from backend.
    // For now we show the count as per the data available in the current response structure unless we modify backend.

    mealPlanResult.innerHTML = html;
}
