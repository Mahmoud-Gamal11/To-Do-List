let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentView = 'planned';
let editingTaskId = null;

const views = {
    'my-day': { icon: '☀️', title: 'My Day', subtitle: () => new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) },
    'important': { icon: '⭐', title: 'Important', subtitle: () => `${tasks.filter(t => t.important && !t.completed).length} tasks starred` },
    'planned': { icon: '📅', title: 'Planned', subtitle: () => `${tasks.filter(t => t.dueDate && !t.completed).length} tasks scheduled` },
    'all-tasks': { icon: '✅', title: 'All Tasks', subtitle: () => `${tasks.length} total · ${tasks.filter(t => t.completed).length} completed` }
};

function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function renderView() {
    const viewConfig = views[currentView];
    document.querySelector('.view-icon').textContent = viewConfig.icon;
    document.querySelector('.view-title h2').textContent = viewConfig.title;
    document.querySelector('.view-subtitle').textContent = viewConfig.subtitle();

    const taskList = document.querySelector('.task-list');
    taskList.innerHTML = '';

    if (currentView === 'planned') {
        renderPlanned();
    }
}

function createTaskElement(task) {
    const div = document.createElement('div');
    div.className = `task-item ${task.completed ? 'completed' : ''}`;
    div.innerHTML = `
        <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} onchange="toggleComplete('${task.id}')">
        <div class="task-content">
            <p class="title">${task.title}</p>
            <p class="sub-info ${isOverdue(task.dueDate) ? 'overdue' : ''}">${task.category} · ${formatDate(task.dueDate)}</p>
        </div>
        <span class="star ${task.important ? '' : 'inactive'}" onclick="toggleStar('${task.id}')">⭐</span>
    `;
    return div;
}

function renderPlanned() {
    const plannedTasks = tasks.filter(t => t.dueDate && !t.completed).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    const groups = {
        overdue: [],
        today: [],
        tomorrow: [],
        thisWeek: [],
        later: []
    };

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const endOfWeek = new Date(today);
    endOfWeek.setDate(endOfWeek.getDate() + (7 - today.getDay()));

    plannedTasks.forEach(task => {
        const due = new Date(task.dueDate);
        if (due < today) groups.overdue.push(task);
        else if (due.toDateString() === today.toDateString()) groups.today.push(task);
        else if (due.toDateString() === tomorrow.toDateString()) groups.tomorrow.push(task);
        else if (due <= endOfWeek) groups.thisWeek.push(task);
        else groups.later.push(task);
    });

    const taskList = document.querySelector('.task-list');
    Object.entries(groups).forEach(([key, taskGroup]) => {
        if (taskGroup.length > 0) {
            const groupDiv = document.createElement('div');
            groupDiv.className = 'task-group';
            groupDiv.innerHTML = `<h3>${key.charAt(0).toUpperCase() + key.slice(1)} ${taskGroup.length}</h3>`;
            taskGroup.forEach(task => groupDiv.appendChild(createTaskElement(task)));
            taskList.appendChild(groupDiv);
        }
    });
}

function toggleComplete(id) {
    const task = tasks.find(t => t.id === id);
    task.completed = !task.completed;
    saveTasks();
    renderView();
}

function toggleStar(id) {
    const task = tasks.find(t => t.id === id);
    task.important = !task.important;
    saveTasks();
    renderView();
}

function isOverdue(date) {
    if (!date) return false;
    return new Date(date) < new Date(new Date().toDateString());
}

function formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

document.addEventListener('DOMContentLoaded', () => {
    renderView();

    document.querySelectorAll('.sidebar nav li').forEach(li => {
        li.addEventListener('click', () => {
            document.querySelector('.sidebar nav li.active').classList.remove('active');
            li.classList.add('active');
            currentView = li.id;
            window.location.href = `${li.id}.html`;
        });
    });

    const modal = document.getElementById('add-task-modal');
    const addBtn = document.querySelector('.add-task-btn');
    const closeBtn = document.querySelector('.close');
    const form = document.getElementById('task-form');

    addBtn.onclick = () => {
        editingTaskId = null;
        form.reset();
        document.querySelector('.priority-options button.active').classList.remove('active');
        document.querySelector('[data-priority="medium"]').classList.add('active');
        document.querySelector('.tag-list').innerHTML = '';
        modal.style.display = 'block';
    };

    closeBtn.onclick = () => modal.style.display = 'none';
    document.querySelector('.cancel-btn').onclick = () => modal.style.display = 'none';

    window.onclick = (event) => {
        if (event.target === modal) modal.style.display = 'none';
    };

    document.querySelectorAll('.quick-dates button').forEach(btn => {
        btn.addEventListener('click', () => {
            const dateInput = document.getElementById('due-date');
            const today = new Date();
            if (btn.dataset.date === 'today') {
                dateInput.value = today.toISOString().split('T')[0];
            } else {
                today.setDate(today.getDate() + 1);
                dateInput.value = today.toISOString().split('T')[0];
            }
        });
    });

    document.querySelectorAll('.priority-options button').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelector('.priority-options button.active').classList.remove('active');
            btn.classList.add('active');
        });
    });

    const tagsInput = document.getElementById('tags');
    const tagList = document.querySelector('.tag-list');
    tagsInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && tagsInput.value.trim() && tagList.children.length < 6) {
            e.preventDefault();
            const tag = document.createElement('div');
            tag.className = 'tag';
            tag.textContent = tagsInput.value.trim();
            tagList.appendChild(tag);
            tagsInput.value = '';
        }
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('title').value;
        const description = document.getElementById('description').value;
        const dueDate = document.getElementById('due-date').value;
        const priority = document.querySelector('.priority-options button.active').dataset.priority;
        const tags = Array.from(tagList.children).map(t => t.textContent);
        const category = document.getElementById('category').value;
        const status = document.getElementById('status').value;

        if (editingTaskId) {
            const task = tasks.find(t => t.id === editingTaskId);
            task.title = title;
            task.description = description;
            task.dueDate = dueDate;
            task.priority = priority;
            task.tags = tags;
            task.category = category;
            task.status = status;
        } else {
            tasks.push({
                id: Date.now().toString(),
                title,
                description,
                dueDate,
                priority,
                tags,
                category,
                status,
                important: false,
                completed: false
            });
        }

        saveTasks();
        modal.style.display = 'none';
        renderView();
    });
});