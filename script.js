// Dummy Data and Constants
const REGISTRATION_TOKEN = 'Hackathon2025';

let students = JSON.parse(localStorage.getItem('students')) || {
    'S101': {
        name: 'Alice',
        password: '123',
        bookedMeals: { '2025-09-17_Breakfast': true, '2025-09-17_Lunch': true },
        skippedMeals: { '2025-09-16_Dinner': true },
        greenPoints: 50,
        billing: { '2025-09': { meals: 15, cost: 75, paid: false } },
        feedback: []
    },
    'S102': {
        name: 'Bob',
        password: '123',
        bookedMeals: { '2025-09-17_Lunch': true },
        skippedMeals: {},
        greenPoints: 10,
        billing: { '2025-09': { meals: 8, cost: 40, paid: false } },
        feedback: []
    }
};

let manager = JSON.parse(localStorage.getItem('manager')) || {
    'MGR001': { name: 'Admin', password: 'admin' }
};

let menu = JSON.parse(localStorage.getItem('menu')) || {
    'Wednesday': {
        'Breakfast': { name: 'Idli & Sambar', photo: 'https://images.unsplash.com/photo-1628172828608-8a892f392817', category: 'Veg' },
        'Lunch': { name: 'Dal Tadka & Roti', photo: 'https://images.unsplash.com/photo-1594916949392-5668b55d9d73', category: 'Veg' },
        'Dinner': { name: 'Chicken Biryani', photo: 'https://images.unsplash.com/photo-1589302168864-9642a84379dd', category: 'Non-Veg' }
    },
    'Thursday': {
        'Breakfast': { name: 'Poha', photo: 'https://images.unsplash.com/photo-1546069901-ba951f041267', category: 'Veg' },
        'Lunch': { name: 'Rajma Chawal', photo: 'https://images.unsplash.com/photo-1602169736184-e465e921d789', category: 'Veg' },
        'Dinner': { name: 'Mutton Curry', photo: 'https://images.unsplash.com/photo-1626079989506-c87d605c6d3f', category: 'Non-Veg' }
    }
};

let dailyBookingHistory = JSON.parse(localStorage.getItem('dailyBookingHistory')) || {
    '2025-09-16_Dinner': { booked: ['S101', 'S102'], skipped: ['S103'] },
    '2025-09-17_Breakfast': { booked: ['S101'], skipped: ['S102'] },
    '2025-09-17_Lunch': { booked: ['S101', 'S102'], skipped: [] }
};

let feedbacks = JSON.parse(localStorage.getItem('feedbacks')) || [
    { text: 'Food quality was great today!', sentiment: 'Positive' },
    { text: 'The mess hall was a bit dirty.', sentiment: 'Negative' },
    { text: 'Service was okay.', sentiment: 'Neutral' }
];

let currentUser = null;
const mealCost = 5;
const cutoffHour = 9;
const gamificationPoints = 10;
let selectedPhotoBase64 = null;

// PWA-ready check (basic)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js').then(reg => {
            console.log('Service Worker registered!');
        }).catch(err => {
            console.log('Service Worker registration failed:', err);
        });
    });
}

// Global page handler
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
    
    // Additional setup for dashboards when a user logs in
    if (pageId === 'student-dashboard') {
        updateStudentDashboard();
        updateStudentSections();
    } else if (pageId === 'manager-dashboard') {
        updateManagerDashboard();
        updateManagerSections();
    }
}

// Registration Functions
function showRegistrationForm(userType) {
    document.querySelectorAll('.registration-form').forEach(form => form.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`${userType}-registration-form`).classList.add('active');
    document.querySelector(`.tab-btn[onclick*='${userType}']`).classList.add('active');
    document.getElementById('registration-status').textContent = '';
}

// Login & Logout
document.getElementById('student-login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const studentId = document.getElementById('student-id').value.toUpperCase();
    const password = document.getElementById('student-password').value;
    if (students[studentId] && students[studentId].password === password) {
        currentUser = studentId;
        localStorage.setItem('currentUser', currentUser);
        showPage('student-dashboard');
    } else {
        alert('Invalid Student ID or password.');
    }
});

document.getElementById('manager-login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const managerId = document.getElementById('manager-id').value.toUpperCase();
    const password = document.getElementById('manager-password').value;
    if (manager[managerId] && manager[managerId].password === password) {
        currentUser = managerId;
        localStorage.setItem('currentUser', currentUser);
        showPage('manager-dashboard');
    } else {
        alert('Invalid Manager ID or password.');
    }
});

function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    showPage('landing-page');
}

// Student Dashboard Functions
function updateStudentDashboard() {
    const student = students[currentUser];
    document.getElementById('student-welcome-msg').textContent = `Welcome, ${student.name}! 👋`;
    displayDailyMenu();
    updateLiveBill();
    updateGamification();
}

function updateStudentSections() {
    document.querySelectorAll('#student-dashboard .nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('#student-dashboard .content-section').forEach(section => section.classList.remove('active'));
            document.querySelectorAll('#student-dashboard .nav-item').forEach(nav => nav.classList.remove('active'));
            const target = e.currentTarget.getAttribute('data-target');
            document.getElementById(target).classList.add('active');
            e.currentTarget.classList.add('active');
        });
    });
}

function displayDailyMenu() {
    const menuContainer = document.getElementById('menu-container');
    menuContainer.innerHTML = '';
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const dailyMenu = menu[today] || {};
    const mealTypes = ['Breakfast', 'Lunch', 'Dinner'];
    const now = new Date();
    const todayStr = new Date().toISOString().slice(0, 10);

    mealTypes.forEach(type => {
        const meal = dailyMenu[type] || { name: 'No menu available', photo: 'https://images.unsplash.com/photo-1546069901-ba951f041267', category: 'N/A' };
        const mealKey = `${todayStr}_${type}`;
        const isBooked = students[currentUser].bookedMeals[mealKey];
        const isSkipped = students[currentUser].skippedMeals[mealKey];
        const isCutoffPassed = (now.getHours() >= cutoffHour && type === 'Breakfast') || (now.getHours() >= cutoffHour + 4 && type === 'Lunch') || (now.getHours() >= cutoffHour + 8 && type === 'Dinner');

        const card = document.createElement('div');
        card.className = 'card menu-card';
        card.innerHTML = `
            <img src="${meal.photo}" alt="${meal.name}">
            <div class="meal-info">
                <h3>${type}</h3>
                <p><strong>${meal.name}</strong></p>
                <p class="meal-category ${meal.category.toLowerCase()}">${meal.category}</p>
            </div>
            <div class="meal-actions">
                ${isBooked ? `<button class="btn secondary-btn" onclick="skipMeal('${type}')" ${isCutoffPassed ? 'disabled' : ''}>Skip</button>` :
                (isSkipped ? `<p>Skipped</p>` : `<button class="btn primary-btn" onclick="bookMeal('${type}')">Book</button>`)}
            </div>
        `;
        menuContainer.appendChild(card);
    });
}

function bookMeal(mealType) {
    const todayStr = new Date().toISOString().slice(0, 10);
    const mealKey = `${todayStr}_${mealType}`;
    
    if (students[currentUser].skippedMeals[mealKey]) {
        delete students[currentUser].skippedMeals[mealKey];
    }
    students[currentUser].bookedMeals[mealKey] = true;
    updateData();
    updateLiveBill();
    displayDailyMenu();
}

function skipMeal(mealType) {
    const now = new Date();
    if ((now.getHours() >= cutoffHour && mealType === 'Breakfast') || (now.getHours() >= cutoffHour + 4 && mealType === 'Lunch') || (now.getHours() >= cutoffHour + 8 && mealType === 'Dinner')) {
        alert('Cut-off time for skipping this meal has passed!');
        return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const mealKey = `${todayStr}_${mealType}`;
    
    if (students[currentUser].bookedMeals[mealKey]) {
        delete students[currentUser].bookedMeals[mealKey];
        students[currentUser].skippedMeals[mealKey] = true;
        students[currentUser].greenPoints += gamificationPoints;
        updateData();
        updateLiveBill();
        updateGamification();
        displayDailyMenu();
    }
}

function updateLiveBill() {
    const student = students[currentUser];
    const totalMeals = Object.keys(student.bookedMeals).length;
    const currentBill = totalMeals * mealCost;
    document.getElementById('current-bill').textContent = currentBill.toFixed(2);
}

function updateGamification() {
    const student = students[currentUser];
    const skippedCount = Object.keys(student.skippedMeals).length;
    const foodSaved = (skippedCount * 0.5).toFixed(2);
    const co2Reduced = (skippedCount * 0.2).toFixed(2);
    const waterSaved = (skippedCount * 10).toFixed(2);

    document.getElementById('green-points').textContent = student.greenPoints;
    document.getElementById('food-saved').textContent = `${foodSaved} kg`;
    document.getElementById('co2-reduced').textContent = `${co2Reduced} kg`;
    document.getElementById('water-saved').textContent = `${waterSaved} L`;
}

document.getElementById('feedback-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const feedbackText = document.getElementById('feedback-text').value;
    const sentiment = analyzeSentiment(feedbackText);
    feedbacks.push({ text: feedbackText, sentiment: sentiment });
    students[currentUser].feedback.push(feedbackText);
    updateData();
    document.getElementById('feedback-status').innerHTML = `<p class="alert success">Feedback submitted successfully! We tagged it as: <strong>${sentiment}</strong></p>`;
    document.getElementById('feedback-form').reset();
    updateManagerDashboard();
});

// Manager Dashboard Functions
function updateManagerDashboard() {
    const managerUser = manager[currentUser];
    if (managerUser) {
        document.getElementById('manager-welcome-msg').textContent = `Welcome, ${managerUser.name}! 👋`;
        displayWeeklyMenuPreview();
        displayTodayMenuLive();
        updateReports();
        displayRecentFeedback();
    }
}

function updateManagerSections() {
    document.querySelectorAll('#manager-dashboard .nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('#manager-dashboard .content-section').forEach(section => section.classList.remove('active'));
            document.querySelectorAll('#manager-dashboard .nav-item').forEach(nav => nav.classList.remove('active'));
            const target = e.currentTarget.getAttribute('data-target');
            document.getElementById(target).classList.add('active');
            e.currentTarget.classList.add('active');
        });
    });
}

function displayTodayMenuLive() {
    const container = document.getElementById('today-menu-live-container');
    container.innerHTML = '';
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const dailyMenu = menu[today] || {};
    const mealTypes = ['Breakfast', 'Lunch', 'Dinner'];

    mealTypes.forEach(type => {
        const meal = dailyMenu[type] || { name: 'No menu available', photo: 'https://images.unsplash.com/photo-1546069901-ba951f041267', category: 'N/A' };
        const card = document.createElement('div');
        card.className = 'card menu-card';
        card.innerHTML = `
            <img src="${meal.photo}" alt="${meal.name}">
            <div class="meal-info">
                <h3>${type}</h3>
                <p><strong>${meal.name}</strong></p>
                <p class="meal-category ${meal.category.toLowerCase()}">${meal.category}</p>
            </div>
        `;
        container.appendChild(card);
    });
}

// Image preview logic for manager upload
document.getElementById('meal-photo-upload').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            selectedPhotoBase64 = event.target.result;
            const previewContainer = document.getElementById('photo-preview-container');
            previewContainer.innerHTML = `<img src="${selectedPhotoBase64}" alt="Photo Preview">`;
        };
        reader.readAsDataURL(file);
    }
});

// Menu form submission to use the uploaded image
document.getElementById('menu-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const day = document.getElementById('menu-day').value;
    const type = document.getElementById('meal-type').value;
    const name = document.getElementById('meal-name').value;
    const photo = selectedPhotoBase64 || 'https://images.unsplash.com/photo-1546069901-ba951f041267';
    const category = document.querySelector('input[name="meal-category"]:checked').value;
    
    if (!menu[day]) menu[day] = {};
    menu[day][type] = { name, photo, category };
    updateData();
    displayWeeklyMenuPreview();
    displayTodayMenuLive();
    selectedPhotoBase64 = null;
    document.getElementById('photo-preview-container').innerHTML = '';
    document.getElementById('menu-form').reset();
});

function displayWeeklyMenuPreview() {
    const previewContainer = document.getElementById('menu-preview-container');
    previewContainer.innerHTML = '';
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    days.forEach(day => {
        const dailyMenu = menu[day] || {};
        const card = document.createElement('div');
        card.className = 'card menu-card';
        card.innerHTML = `
            <h3>${day}</h3>
            ${Object.keys(dailyMenu).map(type => `
                <div class="meal-info">
                    <img src="${dailyMenu[type].photo}" alt="${dailyMenu[type].name}" style="width: 100px; height: auto; border-radius: 8px;">
                    <p><strong>${type}:</strong> ${dailyMenu[type].name}</p>
                </div>
            `).join('')}
        `;
        previewContainer.appendChild(card);
    });
}

function updateReports() {
    const bookingChartCanvas = document.getElementById('bookingChart');
    if (Chart.getChart(bookingChartCanvas)) {
        Chart.getChart(bookingChartCanvas).destroy();
    }
    const wastageChartCanvas = document.getElementById('wastageChart');
    if (Chart.getChart(wastageChartCanvas)) {
        Chart.getChart(wastageChartCanvas).destroy();
    }
    const sentimentChartCanvas = document.getElementById('sentimentChart');
    if (Chart.getChart(sentimentChartCanvas)) {
        Chart.getChart(sentimentChartCanvas).destroy();
    }

    const bookingsData = {
        labels: Object.keys(dailyBookingHistory),
        datasets: [{
            label: 'Booked Meals',
            data: Object.values(dailyBookingHistory).map(day => day.booked.length),
            borderColor: '#4CAF50',
            tension: 0.1
        },
        {
            label: 'Skipped Meals',
            data: Object.values(dailyBookingHistory).map(day => day.skipped.length),
            borderColor: '#ff9800',
            tension: 0.1
        }]
    };
    new Chart(bookingChartCanvas, { type: 'line', data: bookingsData });
    
    const wastageData = {
        labels: Object.keys(dailyBookingHistory),
        datasets: [{
            label: 'Food Prepared (Est.)',
            data: Object.values(dailyBookingHistory).map(day => day.booked.length + day.skipped.length),
            backgroundColor: '#4CAF50'
        },
        {
            label: 'Food Wasted (Est.)',
            data: Object.values(dailyBookingHistory).map(day => day.skipped.length),
            backgroundColor: '#D32F2F'
        }]
    };
    new Chart(wastageChartCanvas, { type: 'bar', data: wastageData });

    const today = new Date().toISOString().slice(0, 10);
    const todayBookings = Object.keys(students).reduce((sum, id) => {
        return sum + Object.keys(students[id].bookedMeals).filter(key => key.startsWith(today)).length;
    }, 0);
    const todaySkipped = Object.keys(students).reduce((sum, id) => {
        return sum + Object.keys(students[id].skippedMeals).filter(key => key.startsWith(today)).length;
    }, 0);
    const totalUnpaid = Object.keys(students).reduce((sum, id) => {
        const month = new Date().getFullYear() + '-' + (new Date().getMonth() + 1).toString().padStart(2, '0');
        const bill = students[id].billing[month];
        return sum + (bill && !bill.paid ? bill.cost : 0);
    }, 0);

    document.getElementById('total-booked').textContent = todayBookings;
    document.getElementById('total-skipped').textContent = todaySkipped;
    document.getElementById('total-unpaid').textContent = totalUnpaid.toFixed(2);
    
    predictFoodRequirement();
}

function predictFoodRequirement() {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDay = tomorrow.toLocaleDateString('en-US', { weekday: 'long' });

    const recentBookings = Object.values(dailyBookingHistory).slice(-7).reduce((acc, curr) => {
        acc += curr.booked.length;
        return acc;
    }, 0);
    const avgBooking = recentBookings / 7;

    const predictionMsg = document.getElementById('prediction-msg');
    predictionMsg.innerHTML = `Based on past week's average, we predict **${Math.round(avgBooking)}** meals for ${tomorrowDay}. Adjust accordingly.`;
}

function analyzeSentiment(text) {
    text = text.toLowerCase();
    const positiveWords = ['good', 'great', 'excellent', 'delicious', 'clean', 'hygienic', 'amazing', 'happy', 'satisfied', 'love', 'fresh'];
    const negativeWords = ['bad', 'poor', 'dirty', 'unhygienic', 'terrible', 'awful', 'disappointed', 'waste', 'spoiled', 'unpleasant'];
    
    let score = 0;
    positiveWords.forEach(word => {
        if (text.includes(word)) score++;
    });
    negativeWords.forEach(word => {
        if (text.includes(word)) score--;
    });
    
    if (score > 0) return 'Positive';
    if (score < 0) return 'Negative';
    return 'Neutral';
}

function displayRecentFeedback() {
    const feedbackList = document.getElementById('feedback-list');
    feedbackList.innerHTML = '';
    const sentimentCounts = { Positive: 0, Neutral: 0, Negative: 0 };
    
    feedbacks.slice(-5).forEach(f => {
        const item = document.createElement('div');
        item.className = 'feedback-item';
        item.innerHTML = `<p>"${f.text}"</p><p class="sentiment ${f.sentiment.toLowerCase()}">Sentiment: ${f.sentiment}</p>`;
        feedbackList.appendChild(item);
        sentimentCounts[f.sentiment]++;
    });
    
    const sentimentChartCanvas = document.getElementById('sentimentChart');
    if (Chart.getChart(sentimentChartCanvas)) {
        Chart.getChart(sentimentChartCanvas).destroy();
    }
    const sentimentData = {
        labels: ['Positive', 'Neutral', 'Negative'],
        datasets: [{
            data: [sentimentCounts.Positive, sentimentCounts.Neutral, sentimentCounts.Negative],
            backgroundColor: ['#4CAF50', '#FFA500', '#D32F2F']
        }]
    };
    new Chart(sentimentChartCanvas, { type: 'pie', data: sentimentData });
}

function checkInQR() {
    const studentId = document.getElementById('qr-input').value.toUpperCase();
    const todayStr = new Date().toISOString().slice(0, 10);
    const mealKey = `${todayStr}_Lunch`;
    
    if (students[studentId] && students[studentId].bookedMeals[mealKey]) {
        document.getElementById('qr-status').innerHTML = `<p class="alert success">Checked in ${studentId} for Lunch.</p>`;
    } else {
        document.getElementById('qr-status').innerHTML = `<p class="alert error">Student ${studentId} has not booked this meal.</p>`;
    }
}

function downloadBill() {
    const student = students[currentUser];
    const month = new Date().getFullYear() + '-' + (new Date().getMonth() + 1).toString().padStart(2, '0');
    const bill = student.billing[month] || { meals: 0, cost: 0 };
    const billText = `--- Mess Bill for ${student.name} (${month}) ---\n\n` +
                     `Total Meals: ${bill.meals}\n` +
                     `Total Cost: $${bill.cost.toFixed(2)}\n\n` +
                     `--- Thank you for your payment! ---`;
    
    const blob = new Blob([billText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Mess_Bill_${student.name}_${month}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Event Listeners for Registration Forms
document.getElementById('student-registration-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('reg-student-id').value.toUpperCase();
    const name = document.getElementById('reg-student-name').value;
    const email = document.getElementById('reg-student-email').value;
    const password = document.getElementById('reg-student-password').value;
    const passwordConfirm = document.getElementById('reg-student-password-confirm').value;
    const room = document.getElementById('reg-student-room').value;
    const status = document.getElementById('registration-status');

    if (password !== passwordConfirm) {
        status.textContent = 'Passwords do not match!';
        status.className = 'alert error';
        return;
    }
    if (students[id]) {
        status.textContent = 'Student ID already exists!';
        status.className = 'alert error';
        return;
    }

    students[id] = { name, email, password, room, bookedMeals: {}, skippedMeals: {}, greenPoints: 0, billing: {}, feedback: [] };
    updateData();
    status.textContent = 'Student account created successfully! You can now log in.';
    status.className = 'alert success';
    document.getElementById('student-registration-form').reset();
});

document.getElementById('manager-registration-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('reg-manager-id').value.toUpperCase();
    const name = document.getElementById('reg-manager-name').value;
    const password = document.getElementById('reg-manager-password').value;
    const passwordConfirm = document.getElementById('reg-manager-password-confirm').value;
    const token = document.getElementById('reg-manager-token').value;
    const status = document.getElementById('registration-status');

    if (password !== passwordConfirm) {
        status.textContent = 'Passwords do not match!';
        status.className = 'alert error';
        return;
    }
    if (token !== REGISTRATION_TOKEN) {
        status.textContent = 'Invalid registration token!';
        status.className = 'alert error';
        return;
    }
    if (manager[id]) {
        status.textContent = 'Manager ID already exists!';
        status.className = 'alert error';
        return;
    }

    manager[id] = { name, password };
    updateData();
    status.textContent = 'Manager account created successfully! You can now log in.';
    status.className = 'alert success';
    document.getElementById('manager-registration-form').reset();
});

// Helper to save data to localStorage
function updateData() {
    localStorage.setItem('students', JSON.stringify(students));
    localStorage.setItem('manager', JSON.stringify(manager));
    localStorage.setItem('menu', JSON.stringify(menu));
    localStorage.setItem('dailyBookingHistory', JSON.stringify(dailyBookingHistory));
    localStorage.setItem('feedbacks', JSON.stringify(feedbacks));
}

// Initial setup
document.addEventListener('DOMContentLoaded', () => {
    const lastUser = localStorage.getItem('currentUser');
    if (lastUser) {
        if (students[lastUser]) {
            currentUser = lastUser;
            showPage('student-dashboard');
        } else if (manager[lastUser]) {
            currentUser = lastUser;
            showPage('manager-dashboard');
        }
    } else {
        showPage('landing-page');
    }
});