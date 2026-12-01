import { getDatabase, ref, set, onValue, push, remove, update } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const db = window.db;
const tasksRef = ref(db, 'tasks');
const shopRef = ref(db, 'shop');
const stateRef = ref(db, 'state'); // Здесь хранятся баллы и выполненные задачи

let tasks = [];
let shopItems = [];
let appState = { scores: { 'Михаил': 0, 'Аня': 0 }, doneTasks: [] };
let currentUser = localStorage.getItem('currentUser') || 'Михаил';

// --- Подписка на данные из Firebase ---
onValue(tasksRef, (snapshot) => {
    tasks = snapshot.val() || {};
    renderTasks();
});
onValue(shopRef, (snapshot) => {
    shopItems = snapshot.val() || {};
    renderShop();
});
onValue(stateRef, (snapshot) => {
    appState = snapshot.val() || { scores: { 'Михаил': 0, 'Аня': 0 }, doneTasks: [] };
    updateScoreDisplay();
    renderTasks();
});

// --- Инициализация интерфейса ---
const scoreElement = document.getElementById('score');
const userNameElement = document.getElementById('current-user-name');
const taskListElement = document.getElementById('task-list');
const shopListElement = document.getElementById('shop-list');
const historyPanel = document.getElementById('history-panel');

window.setUser = function(user) {
    currentUser = user;
    localStorage.setItem('currentUser', currentUser);
    document.getElementById('btn-me').classList.toggle('active', user === 'Михаил');
    document.getElementById('btn-her').classList.toggle('active', user === 'Аня');
    updateScoreDisplay();
};

function updateScoreDisplay() {
    scoreElement.textContent = appState.scores[currentUser] || 0;
    userNameElement.textContent = currentUser === 'Михаил' ? 'Михаила' : 'Ани';
}

// --- Отрисовка (адаптирована под объекты Firebase) ---
function renderTasks() {
    taskListElement.innerHTML = '';
    Object.keys(tasks).forEach(key => {
        const task = tasks[key];
        const isDone = appState.doneTasks && appState.doneTasks.includes(key);
        const taskOwner = isDone && task.owner ? task.owner : (isDone ? '?' : currentUser);
        const icon = taskOwner === 'Михаил' ? '👨' : (taskOwner === 'Аня' ? '👩' : '❓');

        const taskDiv = document.createElement('div');
        taskDiv.className = `task-item ${isDone ? 'done' : ''}`;
        taskDiv.innerHTML = `
            <div class="task-info">
                <span class="task-icon">${icon}</span>
                <span>${task.name}</span>
                <span class="task-category">${task.category || 'Дом'}</span>
                <button class="delete-btn" onclick="deleteTask('${key}')">✖</button>
            </div>
            <button onclick="completeTask('${key}', ${task.reward})" ${isDone ? 'disabled' : ''}>
                ${isDone ? 'Выполнено' : `+${task.reward}`}
            </button>
        `;
        taskListElement.appendChild(taskDiv);
    });
}

function renderShop() {
    shopListElement.innerHTML = '';
    Object.keys(shopItems).forEach(key => {
        const item = shopItems[key];
        const shopDiv = document.createElement('div');
        shopDiv.className = 'shop-item';
        shopDiv.innerHTML = `
            <span>${item.name}</span>
            <div style="display: flex; gap: 5px; align-items: center;">
                <button class="delete-btn" onclick="deleteShopItem('${key}')">✖</button>
                <button onclick="buyItem(${item.cost})">${item.cost} 💰</button>
            </div>
        `;
        shopListElement.appendChild(shopDiv);
    });
}

// --- Добавление ---
window.addNewTask = function() {
    const name = document.getElementById('new-task-name').value.trim();
    const reward = parseInt(document.getElementById('new-task-reward').value);
    const category = document.getElementById('new-task-category').value;

    if (name === "" || isNaN(reward) || reward <= 0) return alert("Введите название и баллы!");
    
    set(push(tasksRef), { name, reward, category });
    document.getElementById('new-task-name').value = '';
    document.getElementById('new-task-reward').value = '';
};

window.addNewShopItem = function() {
    const name = document.getElementById('new-shop-name').value.trim();
    const cost = parseInt(document.getElementById('new-shop-cost').value);

    if (name === "" || isNaN(cost) || cost <= 0) return alert("Введите название и цену!");
    
    set(push(shopRef), { name, cost });
    document.getElementById('new-shop-name').value = '';
    document.getElementById('new-shop-cost').value = '';
};

// --- Удаление ---
window.deleteTask = function(key) {
    if (confirm("Удалить задачу?")) remove(ref(db, `tasks/${key}`));
};
window.deleteShopItem = function(key) {
    if (confirm("Удалить награду?")) remove(ref(db, `shop/${key}`));
};

// --- Выполнение и покупки ---
window.completeTask = function(key, reward) {
    const newScore = (appState.scores[currentUser] || 0) + reward;
    const newDone = appState.doneTasks ? [...appState.doneTasks, key] : [key];
    
    update(ref(db, 'state'), {
        [`scores/${currentUser}`]: newScore,
        doneTasks: newDone,
        [`tasks/${key}/owner`]: currentUser
    });
    playSound();
};

window.buyItem = function(cost) {
    const currentScore = appState.scores[currentUser] || 0;
    if (currentScore >= cost) {
        update(ref(db, 'state'), {
            [`scores/${currentUser}`]: currentScore - cost
        });
        alert(`Куплено! Потрачено ${cost} баллов.`);
    } else {
        alert("Недостаточно баллов!");
    }
};

function playSound() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.1);
    } catch(e) { console.log("Звук не поддерживается"); }
}

// --- История (упрощена для Firebase) ---
window.toggleHistory = function() {
    if (historyPanel.style.display === 'none') {
        historyPanel.innerHTML = "История будет добавлена позже (сейчас данные синхронизируются).";
        historyPanel.style.display = 'block';
    } else {
        historyPanel.style.display = 'none';
    }
};

// Первый запуск
document.getElementById('btn-me').classList.toggle('active', currentUser === 'Михаил');
document.getElementById('btn-her').classList.toggle('active', currentUser === 'Аня');
