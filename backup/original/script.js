const STORAGE_KEY = "todos";

let todos = [];
let currentFilter = "all";
let editingId = null;

const todoListEl = document.getElementById("todoList");
const emptyMessageEl = document.getElementById("emptyMessage");
const progressFillEl = document.getElementById("progressFill");
const progressTextEl = document.getElementById("progressText");
const todoInputEl = document.getElementById("todoInput");
const categorySelectEl = document.getElementById("categorySelect");
const addBtnEl = document.getElementById("addBtn");
const filterButtons = document.querySelectorAll(".filter-btn");

function loadTodos() {
  const raw = localStorage.getItem(STORAGE_KEY);
  todos = raw ? JSON.parse(raw) : [];
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function addTodo(title, category) {
  todos.push({
    id: Date.now().toString(),
    title,
    category,
    completed: false,
    createdAt: new Date().toISOString(),
  });
  saveTodos();
  render();
}

function toggleTodo(id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;
  todo.completed = !todo.completed;
  saveTodos();
  render();
}

function deleteTodo(id) {
  todos = todos.filter((t) => t.id !== id);
  if (editingId === id) editingId = null;
  saveTodos();
  render();
}

function updateTodo(id, title, category) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;
  todo.title = title;
  todo.category = category;
  saveTodos();
  editingId = null;
  render();
}

function getFilteredTodos() {
  if (currentFilter === "active") {
    return todos.filter((t) => !t.completed);
  }
  if (currentFilter === "completed") {
    return todos.filter((t) => t.completed);
  }
  return todos;
}

function renderProgress() {
  const total = todos.length;
  const completed = todos.filter((t) => t.completed).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  progressFillEl.style.width = percent + "%";
  progressTextEl.textContent = `완료율: ${percent}% (${completed}/${total})`;
}

function createTodoItem(todo) {
  const li = document.createElement("li");
  li.className = "todo-item" + (todo.completed ? " completed" : "");
  li.dataset.id = todo.id;

  if (editingId === todo.id) {
    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "todo-edit-input";
    editInput.value = todo.title;
    editInput.maxLength = 100;

    const editCategory = document.createElement("select");
    ["업무", "개인", "공부"].forEach((cat) => {
      const option = document.createElement("option");
      option.value = cat;
      option.textContent = cat;
      if (cat === todo.category) option.selected = true;
      editCategory.appendChild(option);
    });

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.textContent = "저장";
    saveBtn.addEventListener("click", () => {
      const newTitle = editInput.value.trim();
      if (!newTitle) {
        editInput.focus();
        return;
      }
      updateTodo(todo.id, newTitle, editCategory.value);
    });

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.textContent = "취소";
    cancelBtn.addEventListener("click", () => {
      editingId = null;
      render();
    });

    editInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") saveBtn.click();
      if (e.key === "Escape") cancelBtn.click();
    });

    li.appendChild(editInput);
    li.appendChild(editCategory);

    const actions = document.createElement("div");
    actions.className = "todo-actions";
    actions.appendChild(saveBtn);
    actions.appendChild(cancelBtn);
    li.appendChild(actions);

    return li;
  }

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "todo-checkbox";
  checkbox.checked = todo.completed;
  checkbox.addEventListener("change", () => toggleTodo(todo.id));

  const categoryTag = document.createElement("span");
  categoryTag.className = `todo-category cat-${todo.category}`;
  categoryTag.textContent = todo.category;

  const title = document.createElement("span");
  title.className = "todo-title";
  title.textContent = todo.title;

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.textContent = "수정";
  editBtn.addEventListener("click", () => {
    editingId = todo.id;
    render();
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "delete-btn";
  deleteBtn.textContent = "삭제";
  deleteBtn.addEventListener("click", () => deleteTodo(todo.id));

  const actions = document.createElement("div");
  actions.className = "todo-actions";
  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  li.appendChild(checkbox);
  li.appendChild(categoryTag);
  li.appendChild(title);
  li.appendChild(actions);

  return li;
}

function renderList() {
  const filtered = getFilteredTodos();
  todoListEl.innerHTML = "";

  if (filtered.length === 0) {
    emptyMessageEl.classList.add("show");
  } else {
    emptyMessageEl.classList.remove("show");
    filtered.forEach((todo) => {
      todoListEl.appendChild(createTodoItem(todo));
    });
  }
}

function render() {
  renderList();
  renderProgress();
}

function handleAdd() {
  const title = todoInputEl.value.trim();
  if (!title) {
    todoInputEl.focus();
    return;
  }
  addTodo(title, categorySelectEl.value);
  todoInputEl.value = "";
  todoInputEl.focus();
}

addBtnEl.addEventListener("click", handleAdd);
todoInputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleAdd();
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderList();
  });
});

loadTodos();
render();
