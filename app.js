const STORAGE_KEY = 'automuseum-dnd-tasks';

const STATUSES = [
    { id: 'candidates', title: 'Кандидаты на выставку' },
    { id: 'research', title: 'Сбор информации' },
    { id: 'description', title: 'Подготовка описания' },
    { id: 'ready', title: 'Готово к публикации' }
];

const defaultTasks = [
    {
        id: 'task-1',
        title: 'Добавить историю Ferrari F40',
        status: 'candidates',
        createdAt: 1
    },
    {
        id: 'task-2',
        title: 'Найти фото Toyota Supra',
        status: 'research',
        createdAt: 2
    },
    {
        id: 'task-3',
        title: 'Проверить характеристики Lamborghini Countach',
        status: 'description',
        createdAt: 3
    },
    {
        id: 'task-4',
        title: 'Подготовить карточку Porsche 911',
        status: 'ready',
        createdAt: 4
    }
];

let tasks = loadTasks();

const taskForm = document.getElementById('task-form');
const taskIdInput = document.getElementById('task-id');
const taskTitleInput = document.getElementById('task-title');
const taskStatusSelect = document.getElementById('task-status');
const submitButton = document.getElementById('submit-button');
const cancelEditButton = document.getElementById('cancel-edit');
const statusFilter = document.getElementById('status-filter');
const sortOrder = document.getElementById('sort-order');
const taskCounter = document.getElementById('task-counter');
const notice = document.getElementById('notice');

function loadTasks() {
    const savedTasks = localStorage.getItem(STORAGE_KEY);

    if (!savedTasks) {
        return defaultTasks;
    }

    try {
        return JSON.parse(savedTasks);
    } catch (error) {
        return defaultTasks;
    }
}

function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function escapeHtml(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function createTaskId() {
    return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getStatusTitle(statusId) {
    const status = STATUSES.find((item) => item.id === statusId);
    return status ? status.title : '';
}

function showNotice(message) {
    notice.textContent = message;
}

function getSortedTasks() {
    const sortedTasks = [...tasks];

    if (sortOrder.value === 'old') {
        return sortedTasks.sort((a, b) => a.createdAt - b.createdAt);
    }

    if (sortOrder.value === 'title') {
        return sortedTasks.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
    }

    return sortedTasks.sort((a, b) => b.createdAt - a.createdAt);
}

function renderBoard() {
    const selectedStatus = statusFilter.value;
    const sortedTasks = getSortedTasks();

    STATUSES.forEach((status) => {
        const list = document.querySelector(`.task-list[data-status="${status.id}"]`);
        const counter = document.querySelector(`.column-counter[data-count="${status.id}"]`);
        const statusTasks = tasks.filter((task) => task.status === status.id);
        const visibleTasks = sortedTasks.filter((task) => {
            const statusMatches = selectedStatus === 'all' || task.status === selectedStatus;
            return task.status === status.id && statusMatches;
        });

        counter.textContent = statusTasks.length;

        if (visibleTasks.length === 0) {
            list.innerHTML = '<p class="empty-column">Нет задач</p>';
            return;
        }

        list.innerHTML = visibleTasks.map((task) => `
            <div class="task-card" draggable="true" data-id="${escapeHtml(task.id)}">
                <div class="task-title">${escapeHtml(task.title)}</div>
                <div class="task-actions">
                    <button type="button" data-action="edit" data-id="${escapeHtml(task.id)}">Редактировать</button>
                    <button type="button" class="delete-button" data-action="delete" data-id="${escapeHtml(task.id)}">Удалить</button>
                </div>
            </div>
        `).join('');
    });

    taskCounter.textContent = `Всего задач: ${tasks.length}`;
}

function resetForm() {
    taskForm.reset();
    taskIdInput.value = '';
    submitButton.textContent = 'Добавить';
    cancelEditButton.hidden = true;
    taskStatusSelect.value = 'candidates';
}

function handleFormSubmit(event) {
    event.preventDefault();

    const title = taskTitleInput.value.trim();
    const status = taskStatusSelect.value;
    const editingId = taskIdInput.value;

    if (!title) {
        showNotice('Введите название задачи.');
        return;
    }

    if (editingId) {
        tasks = tasks.map((task) => task.id === editingId
            ? { ...task, title, status }
            : task
        );
        showNotice('Задача отредактирована.');
    } else {
        tasks.push({
            id: createTaskId(),
            title,
            status,
            createdAt: Date.now()
        });
        showNotice('Задача добавлена.');
    }

    saveTasks();
    resetForm();
    renderBoard();
}

function editTask(taskId) {
    const task = tasks.find((item) => item.id === taskId);

    if (!task) return;

    taskIdInput.value = task.id;
    taskTitleInput.value = task.title;
    taskStatusSelect.value = task.status;
    submitButton.textContent = 'Сохранить';
    cancelEditButton.hidden = false;
    taskTitleInput.focus();
    showNotice('Редактирование задачи.');
}

function deleteTask(taskId) {
    tasks = tasks.filter((task) => task.id !== taskId);
    saveTasks();
    resetForm();
    renderBoard();
    showNotice('Задача удалена.');
}

function moveTask(taskId, nextStatus) {
    let movedTask = null;

    tasks = tasks.map((task) => {
        if (task.id !== taskId) {
            return task;
        }

        movedTask = task;
        return { ...task, status: nextStatus };
    });

    if (!movedTask) return;

    saveTasks();
    renderBoard();
    showNotice(`Задача перенесена в колонку "${getStatusTitle(nextStatus)}".`);
}

function clearDragState() {
    document.querySelectorAll('.board-column').forEach((column) => {
        column.classList.remove('is-over');
    });
}

taskForm.addEventListener('submit', handleFormSubmit);

cancelEditButton.addEventListener('click', () => {
    resetForm();
    showNotice('Редактирование отменено.');
});

statusFilter.addEventListener('change', renderBoard);
sortOrder.addEventListener('change', renderBoard);

document.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');

    if (!button) return;

    const taskId = button.dataset.id;

    if (button.dataset.action === 'edit') {
        editTask(taskId);
    }

    if (button.dataset.action === 'delete') {
        deleteTask(taskId);
    }
});

document.addEventListener('dragstart', (event) => {
    const card = event.target.closest('.task-card');

    if (!card) return;

    event.dataTransfer.setData('text/plain', card.dataset.id);
    event.dataTransfer.effectAllowed = 'move';

    requestAnimationFrame(() => {
        card.classList.add('is-dragging');
    });
});

document.addEventListener('dragend', (event) => {
    const card = event.target.closest('.task-card');

    if (card) {
        card.classList.remove('is-dragging');
    }

    clearDragState();
});

document.querySelectorAll('.task-list').forEach((list) => {
    list.addEventListener('dragover', (event) => {
        event.preventDefault();
        list.closest('.board-column').classList.add('is-over');
    });

    list.addEventListener('dragleave', (event) => {
        const column = list.closest('.board-column');

        if (!column.contains(event.relatedTarget)) {
            column.classList.remove('is-over');
        }
    });

    list.addEventListener('drop', (event) => {
        event.preventDefault();

        const taskId = event.dataTransfer.getData('text/plain');
        const nextStatus = list.dataset.status;

        clearDragState();
        moveTask(taskId, nextStatus);
    });
});

renderBoard();
saveTasks();
