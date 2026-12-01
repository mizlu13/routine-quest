const defaultTasks = [
    { id: 1, name: "Вынести мусор", reward: 20, category: "Дом" },
    { id: 2, name: "Помыть посуду", reward: 50, category: "Кухня" }
];

const defaultShop = [
    { id: 1, name: "Посмотреть серию сериала", cost: 150 },
    { id: 2, name: "Съесть шоколадку", cost: 100 }
];

let tasks = JSON.parse(localStorage.getItem('tasks')) || defaultTasks;
let shopItems = JSON.parse(localStorage.getItem('shopItems')) || defaultShop;
let currentUser = localStorage.getItem('currentUser') || 'Михаил';
let lastResetDate = localStorage.getItem('lastResetDate');
let historyLog = JSON.parse(localStorage.getItem('historyLog')) || [];

function checkDailyReset() {
    const now = new Date();
    const krskTime = new Date(now.getTime() + (7 * 60 * 60 * 1000));
    const todayString = krskTime.toISOString().split('T')[0]; 
    if (lastResetDate !== todayString) {
        localStorage.removeItem('doneTasks'); 
        localStorage.setItem('lastResetDate', todayString);
        lastResetDate = todayString;
    }
}
checkDailyReset();

const scoreElement = document.getElementById('score');
const userNameElement = document.getElementById('current-user-name');
const taskListElement = document.getElementById('task-list');
const shopListElement = document.getElementById('shop-list');
const historyPanel = document.getElementById('history-panel');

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

window.setUser = function(user) {
    currentUser = user;
    localStorage.setItem('currentUser', currentUser);
    document.getElementById('btn-me').classList.toggle('active', user === 'Михаил');
    document.getElementById('btn-her').classList.toggle('active', user === 'Аня');
    renderAll();
};

function getScore() {
    const scores = JSON.parse(localStorage.getItem('scores')) || { 'Михаил': 0, 'Аня': 0 };
    return scores[currentUser] || 0;
}
function saveScore(newScore) {
    const scores = JSON.parse(localStorage.getItem('scores')) || { 'Михаил': 0, 'Аня': 0 };
    scores[currentUser] = newScore;
    localStorage.setItem('scores', JSON.stringify(scores));
}
function getDoneTasks() {
    const done = JSON.parse(localStorage.getItem('doneTasks')) || {};
    return done['shared'] || [];
}
function markTaskDone(taskId) {
    const done = JSON.parse(localStorage.getItem('doneTasks')) || {};
    if (!done['shared']) done['shared'] = [];
    done['shared'].push(taskId);
    localStorage.setItem('doneTasks', JSON.stringify(done));
}

function updateScoreDisplay() {
    scoreElement.textContent = getScore();
    userNameElement.textContent = currentUser === 'Михаил' ? 'Михаила' : 'Ани';
}

function renderTasks() {
    taskListElement.innerHTML = '';
    const doneTasks = getDoneTasks();
    tasks.forEach(task => {
        const isDone = doneTasks.includes(task.id);
        const taskOwner = isDone ? (localStorage.getItem(`task_${task.id}_owner`) || '?') : currentUser;
        const icon = taskOwner === 'Михаил' ? '👨' : (taskOwner === 'Аня' ? '👩' : '❓');

        const taskDiv = document.createElement('div');
        taskDiv.className = `task-item ${isDone ? 'done' : ''}`;
        taskDiv.innerHTML = `
            <div class="task-info">
                <span class="task-icon">${icon}</span>
                <span>${task.name}</span>
                <span class="task-category">${task.category || 'Дом'}</span>
                <button class="delete-btn" onclick="deleteTask(${task.id})">✖</button>
            </div>
            <button onclick="completeTask(${task.id}, ${task.reward})" ${isDone ? 'disabled' : ''}>
                ${isDone ? 'Выполнено' : `+${task.reward}`}
            </button>
        `;
        taskListElement.appendChild(taskDiv);
    });
}

function renderShop() {
    shopListElement.innerHTML = '';
    shopItems.forEach(item => {
        const shopDiv = document.createElement('div');
        shopDiv.className = 'shop-item';
        shopDiv.innerHTML = `
            <span>${item.name}</span>
            <div style="display: flex; gap: 5px; align-items: center;">
                <button class="delete-btn" onclick="deleteShopItem(${item.id})">✖</button>
                <button onclick="buyItem(${item.cost})">${item.cost} 💰</button>
            </div>
        `;
        shopListElement.appendChild(shopDiv);
    });
}

window.addNewTask = function() {
    const name = document.getElementById('new-task-name').value.trim();
    const reward = parseInt(document.getElementById('new-task-reward').value);
    const category = document.getElementById('new-task-category').value;

    if (name === "" || isNaN(reward) || reward <= 0) return alert("Введите название и баллы!");
    
    tasks.push({ id: Date.now(), name: name, reward: reward, category: category });
    localStorage.setItem('tasks', JSON.stringify(tasks));
    document.getElementById('new-task-name').value = '';
    document.getElementById('new-task-reward').value = '';
    renderTasks();
};

window.addNewShopItem = function() {
    const name = document.getElementById('new-shop-name').value.trim();
    const cost = parseInt(document.getElementById('new-shop-cost').value);

    if (name === "" || isNaN(cost) || cost <= 0) return alert("Введите название и цену!");
    
    shopItems.push({ id: Date.now(), name: name, cost: cost });
    localStorage.setItem('shopItems', JSON.stringify(shopItems));
    document.getElementById('new-shop-name').value = '';
    document.getElementById('new-shop-cost').value = '';
    renderShop();
};

window.deleteTask = function(taskId) {
    if (confirm("Удалить задачу?")) {
        tasks = tasks.filter(t => t.id !== taskId);
        localStorage.setItem('tasks', JSON.stringify(tasks));
        renderTasks();
    }
};

window.deleteShopItem = function(itemId) {
    if (confirm("Удалить награду?")) {
        shopItems = shopItems.filter(i => i.id !== itemId);
        localStorage.setItem('shopItems', JSON.stringify(shopItems));
        renderShop();
    }
};

window.completeTask = function(taskId, reward) {
    let currentScore = getScore();
    currentScore += reward;
    saveScore(currentScore);
    localStorage.setItem(`task_${taskId}_owner`, currentUser);
    markTaskDone(taskId);
    
    const now = new Date();
    const timeStr = now.toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'});
    const taskName = tasks.find(t => t.id === taskId).name;
    historyLog.push(`${timeStr} - ${currentUser} сделал "${taskName}" (+${reward})`);
    localStorage.setItem('historyLog', JSON.stringify(historyLog));
    
    playSound();
    updateScoreDisplay();
    renderTasks();
    if(historyPanel.style.display !== 'none') renderHistory();
};

window.buyItem = function(cost) {
    let currentScore = getScore();
    if (currentScore >= cost) {
        saveScore(currentScore - cost);
        updateScoreDisplay();
        alert(`Куплено! Потрачено ${cost} баллов.`);
    } else {
        alert("Недостаточно баллов!");
    }
};

window.toggleHistory = function() {
    if (historyPanel.style.display === 'none') {
        renderHistory();
        historyPanel.style.display = 'block';
    } else {
        historyPanel.style.display = 'none';
    }
};

function renderHistory() {
    historyPanel.innerHTML = historyLog.length ? historyLog.slice(-10).reverse().join('<br>') : 'История пуста';
}

function renderAll() {
    updateScoreDisplay();
    renderTasks();
    renderShop();
}

renderAll();

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js');
}