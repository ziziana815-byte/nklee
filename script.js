const STORAGE_KEY = "todos";

let todos = [];
let statusFilter = "all";     // all | active | completed
let categoryFilter = "all";   // all | 업무 | 개인 | 공부
let searchTerm = "";
let sortMode = "createdDesc"; // createdDesc | createdAsc | dueAsc | titleAsc
let editingId = null;

const todoListEl = document.getElementById("todoList");
const emptyMessageEl = document.getElementById("emptyMessage");
const resultCountEl = document.getElementById("resultCount");

const totalCountEl = document.getElementById("totalCount");
const activeCountEl = document.getElementById("activeCount");
const completedCountEl = document.getElementById("completedCount");
const progressFillEl = document.getElementById("progressFill");
const progressTextEl = document.getElementById("progressText");

const todoInputEl = document.getElementById("todoInput");
const categorySelectEl = document.getElementById("categorySelect");
const dueDateInputEl = document.getElementById("dueDateInput");
const addBtnEl = document.getElementById("addBtn");

const searchInputEl = document.getElementById("searchInput");
const sortSelectEl = document.getElementById("sortSelect");
const todayLabelEl = document.getElementById("todayLabel");

const statusNavButtons = document.querySelectorAll(".nav-item[data-filter]");
const categoryNavButtons = document.querySelectorAll(".nav-item[data-category]");

function todayStr() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function loadTodos() {
  const raw = localStorage.getItem(STORAGE_KEY);
  todos = raw ? JSON.parse(raw) : [];
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function addTodo(title, category, dueDate) {
  todos.push({
    id: Date.now().toString(),
    title,
    category,
    dueDate: dueDate || "",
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

function updateTodo(id, title, category, dueDate) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;
  todo.title = title;
  todo.category = category;
  todo.dueDate = dueDate || "";
  saveTodos();
  editingId = null;
  render();
}

function getVisibleTodos() {
  let list = todos.slice();

  if (statusFilter === "active") {
    list = list.filter((t) => !t.completed);
  } else if (statusFilter === "completed") {
    list = list.filter((t) => t.completed);
  }

  if (categoryFilter !== "all") {
    list = list.filter((t) => t.category === categoryFilter);
  }

  if (searchTerm.trim()) {
    const term = searchTerm.trim().toLowerCase();
    list = list.filter((t) => t.title.toLowerCase().includes(term));
  }

  list.sort((a, b) => {
    if (sortMode === "createdAsc") {
      return a.createdAt.localeCompare(b.createdAt);
    }
    if (sortMode === "dueAsc") {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }
    if (sortMode === "titleAsc") {
      return a.title.localeCompare(b.title, "ko");
    }
    // createdDesc (기본)
    return b.createdAt.localeCompare(a.createdAt);
  });

  return list;
}

function renderSummary() {
  const total = todos.length;
  const completed = todos.filter((t) => t.completed).length;
  const active = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  totalCountEl.textContent = total;
  activeCountEl.textContent = active;
  completedCountEl.textContent = completed;
  progressFillEl.style.width = percent + "%";
  progressTextEl.textContent = `완료율: ${percent}% (${completed}/${total})`;
}

function formatDue(dueDate, completed) {
  if (!dueDate) return { text: "-", cls: "" };
  const today = todayStr();
  if (!completed && dueDate < today) return { text: dueDate, cls: "overdue" };
  if (dueDate === today) return { text: dueDate, cls: "due-today" };
  return { text: dueDate, cls: "" };
}

function createTodoRow(todo) {
  const tr = document.createElement("tr");
  tr.className = "todo-row" + (todo.completed ? " completed" : "");
  tr.dataset.id = todo.id;

  if (editingId === todo.id) {
    tr.innerHTML = `
      <td></td>
      <td><input type="text" class="todo-edit-input edit-title" value="${escapeHtml(todo.title)}" maxlength="100"></td>
      <td>
        <select class="todo-edit-input edit-category">
          ${["업무", "개인", "공부"].map((c) => `<option value="${c}" ${c === todo.category ? "selected" : ""}>${c}</option>`).join("")}
        </select>
      </td>
      <td><input type="date" class="todo-edit-input edit-due" value="${todo.dueDate || ""}"></td>
      <td></td>
      <td>
        <div class="row-actions">
          <button type="button" class="save-btn">저장</button>
          <button type="button" class="cancel-btn">취소</button>
        </div>
      </td>
    `;

    tr.querySelector(".save-btn").addEventListener("click", () => {
      const newTitle = tr.querySelector(".edit-title").value.trim();
      if (!newTitle) {
        tr.querySelector(".edit-title").focus();
        return;
      }
      const newCategory = tr.querySelector(".edit-category").value;
      const newDue = tr.querySelector(".edit-due").value;
      updateTodo(todo.id, newTitle, newCategory, newDue);
    });

    tr.querySelector(".cancel-btn").addEventListener("click", () => {
      editingId = null;
      render();
    });

    tr.querySelector(".edit-title").addEventListener("keydown", (e) => {
      if (e.key === "Enter") tr.querySelector(".save-btn").click();
      if (e.key === "Escape") tr.querySelector(".cancel-btn").click();
    });

    return tr;
  }

  const due = formatDue(todo.dueDate, todo.completed);

  tr.innerHTML = `
    <td><input type="checkbox" class="todo-checkbox" ${todo.completed ? "checked" : ""}></td>
    <td class="todo-title">${escapeHtml(todo.title)}</td>
    <td><span class="category-tag cat-${todo.category}">${todo.category}</span></td>
    <td><span class="due-date ${due.cls}">${due.text}</span></td>
    <td><span class="status-badge ${todo.completed ? "completed" : ""}">${todo.completed ? "완료" : "진행 중"}</span></td>
    <td>
      <div class="row-actions">
        <button type="button" class="edit-btn">수정</button>
        <button type="button" class="delete-btn">삭제</button>
      </div>
    </td>
  `;

  tr.querySelector(".todo-checkbox").addEventListener("change", () => toggleTodo(todo.id));
  tr.querySelector(".edit-btn").addEventListener("click", () => {
    editingId = todo.id;
    render();
  });
  tr.querySelector(".delete-btn").addEventListener("click", () => deleteTodo(todo.id));

  return tr;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function renderTable() {
  const visible = getVisibleTodos();
  todoListEl.innerHTML = "";

  if (visible.length === 0) {
    emptyMessageEl.classList.add("show");
  } else {
    emptyMessageEl.classList.remove("show");
    visible.forEach((todo) => {
      todoListEl.appendChild(createTodoRow(todo));
    });
  }

  resultCountEl.textContent = `${visible.length}개 표시 중 (전체 ${todos.length}개)`;
}

function render() {
  renderTable();
  renderSummary();
}

function handleAdd() {
  const title = todoInputEl.value.trim();
  if (!title) {
    todoInputEl.focus();
    return;
  }
  addTodo(title, categorySelectEl.value, dueDateInputEl.value);
  todoInputEl.value = "";
  dueDateInputEl.value = "";
  todoInputEl.focus();
}

addBtnEl.addEventListener("click", handleAdd);
todoInputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleAdd();
});

statusNavButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    statusFilter = btn.dataset.filter;
    statusNavButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderTable();
  });
});

categoryNavButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    categoryFilter = btn.dataset.category;
    categoryNavButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderTable();
  });
});

searchInputEl.addEventListener("input", () => {
  searchTerm = searchInputEl.value;
  renderTable();
});

sortSelectEl.addEventListener("change", () => {
  sortMode = sortSelectEl.value;
  renderTable();
});

todayLabelEl.textContent = new Date().toLocaleDateString("ko-KR", {
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
});

loadTodos();
render();
