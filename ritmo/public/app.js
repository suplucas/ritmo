import { calendarDates, dayCount } from "./calendar.js";
import { createHabit, loadHabits, localDay, recordHabit } from "./store.js";

const byId = id => document.getElementById(id);
const main = document.querySelector("main");
const panel = byId("calendar-panel");
const weeks = byId("weeks");
const form = byId("creation");
const nameInput = byId("habit-name");
const shortDate = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });
const fullDate = new Intl.DateTimeFormat("pt-BR", { dateStyle: "full" });
const headerDate = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short" });
const countLabel = count => count === 1 ? "1 registro" : count + " registros";

let habits = [];
let loaded = false;
let individual = false;
let habitId = null;
let today = localDay();
let selected = today;
let dates = calendarDates(new Date());
let request = 0;
let opener = null;

function showError(message, retryRead = false) {
  byId("error").hidden = false;
  byId("error-message").textContent = message;
  byId("retry").hidden = !retryRead;
}

function updateDate(now) {
  const key = localDay(now);
  if (today !== key) {
    dates = calendarDates(now);
    if (selected === today || selected < localDay(dates[0]) || selected > key) selected = key;
    today = key;
  }
  byId("header-date").dateTime = key;
  byId("header-date").textContent = headerDate.format(now);
}

function drawCalendar(visibleHabits, habit) {
  const focusedDay = weeks.contains(document.activeElement);
  const selectedDate = dates.find(date => localDay(date) === selected);
  const cells = dates.map(date => {
    const key = localDay(date);
    const count = dayCount(visibleHabits, key);
    const cell = document.createElement("button");
    cell.className = "cell";
    cell.dataset.day = key;
    cell.dataset.level = String(Math.min(4, count));
    cell.tabIndex = key === selected ? 0 : -1;
    cell.setAttribute("aria-pressed", String(key === selected));
    cell.title = fullDate.format(date) + ", " + countLabel(count);
    cell.setAttribute("aria-label", cell.title);
    return cell;
  });
  weeks.replaceChildren(...cells);
  if (focusedDay) weeks.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  byId("range").textContent = shortDate.format(dates[0]) + " a " + shortDate.format(dates.at(-1)) + " · 12 semanas";
  byId("day").textContent = selected === today ? "Hoje" : shortDate.format(selectedDate);
  byId("total").textContent = countLabel(dayCount(visibleHabits, selected));
  byId("breakdown").textContent = habit ? habit.name : visibleHabits
    .filter(item => item.days[selected] > 0)
    .map(item => item.name + " × " + item.days[selected])
    .join(" · ") || "Nenhum hábito registrado";
}

function render() {
  updateDate(new Date());
  const index = Math.max(0, habits.findIndex(habit => habit.id === habitId));
  const habit = habits[index];
  habitId = habit?.id ?? null;
  const individualMap = individual && Boolean(habit);
  main.dataset.tone = individualMap ? ["teal", "plum", "blue"][index % 3] : "blue";
  const activeTab = byId(individual ? "habits-tab" : "home-tab");
  const inactiveTab = byId(individual ? "home-tab" : "habits-tab");
  activeTab.setAttribute("aria-current", "page");
  inactiveTab.removeAttribute("aria-current");
  byId("pager").hidden = !loaded || !individualMap;
  byId("new-habit").hidden = !form.hidden;
  byId("previous").disabled = index === 0;
  byId("next").disabled = index >= habits.length - 1;
  byId("position").textContent = (index + 1) + " de " + habits.length;
  byId("empty").hidden = !loaded || Boolean(habit) || !form.hidden;
  byId("empty-title").hidden = !individual;
  panel.hidden = !loaded || (individual && !habit);
  byId("record-row").hidden = !individualMap;
  if (panel.hidden) return;
  byId("title").textContent = individualMap ? habit.name : "Seu ritmo";
  if (individualMap) byId("today-count").textContent = countLabel(habit.days[today] ?? 0) + " hoje";
  drawCalendar(individualMap ? [habit] : habits, individualMap ? habit : null);
}

async function refresh() {
  const current = ++request;
  try {
    const snapshot = await loadHabits();
    if (current !== request) return;
    habits = snapshot;
    loaded = true;
    if (!byId("retry").hidden) byId("error").hidden = true;
  } catch {
    if (current !== request) return;
    showError("Não foi possível carregar os hábitos deste navegador.", true);
  }
  byId("loading").hidden = true;
  render();
}

let channel;
try {
  channel = new BroadcastChannel("ritmo-habitos");
  channel.onmessage = refresh;
} catch {
  window.addEventListener("storage", event => {
    if (event.key === "ritmo-habitos") refresh();
  });
}
function notifyTabs() {
  if (channel) {
    channel.postMessage("atualizado");
    return;
  }
  try {
    localStorage.setItem("ritmo-habitos", Date.now() + "-" + Math.random());
  } catch {
    // Browsers that block storage notifications still refresh when focused.
  }
}

function openTab(showIndividual) {
  individual = showIndividual;
  selected = localDay();
  form.hidden = true;
  form.reset();
  nameInput.setCustomValidity("");
  render();
}
byId("home-tab").onclick = () => openTab(false);
byId("habits-tab").onclick = () => openTab(true);

function openForm(event) {
  opener = event.currentTarget;
  individual = true;
  form.hidden = false;
  render();
  nameInput.focus();
}
byId("new-habit").onclick = openForm;
byId("first-habit").onclick = openForm;
function cancelForm() {
  form.hidden = true;
  form.reset();
  nameInput.setCustomValidity("");
  render();
  (opener?.getClientRects().length ? opener : byId("habits-tab")).focus();
}
byId("cancel").onclick = cancelForm;
nameInput.oninput = () => nameInput.setCustomValidity("");
form.onsubmit = async event => {
  event.preventDefault();
  if (byId("save").disabled) return;
  const name = nameInput.value.trim();
  if (!name) {
    nameInput.setCustomValidity("Informe o nome do hábito.");
    nameInput.reportValidity();
    return;
  }
  byId("save").disabled = true;
  try {
    const id = await createHabit(name);
    byId("error").hidden = true;
    form.reset();
    form.hidden = true;
    habitId = id;
    selected = localDay();
    notifyTabs();
    await refresh();
    if (individual && habitId === id) byId("record").focus();
  } catch {
    showError("Não foi possível criar o hábito. Tente novamente.");
  } finally {
    byId("save").disabled = false;
  }
};

byId("record").onclick = async () => {
  const id = habitId;
  const day = localDay();
  try {
    await recordHabit(id, day);
    byId("error").hidden = true;
    if (individual && habitId === id) selected = day;
    notifyTabs();
    await refresh();
  } catch {
    showError("Não foi possível salvar este registro. Tente novamente.");
  }
};
byId("retry").onclick = refresh;

function moveHabit(delta) {
  const index = habits.findIndex(habit => habit.id === habitId);
  const next = habits[index + delta];
  if (!individual || !form.hidden || !next) return;
  habitId = next.id;
  selected = localDay();
  render();
}
byId("previous").onclick = () => moveHabit(-1);
byId("next").onclick = () => moveHabit(1);

weeks.onclick = event => {
  const key = event.target.closest("button")?.dataset.day;
  if (key) {
    selected = key;
    render();
  }
};
document.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!form.hidden) {
    if (event.key === "Escape") cancelForm();
    return;
  }
  if (weeks.contains(event.target)) {
    const steps = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
    const dayIndex = dates.findIndex(date => localDay(date) === selected);
    let next = dayIndex + steps[event.key];
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = dates.length - 1;
    if (!Number.isFinite(next)) return;
    event.preventDefault();
    selected = localDay(dates[Math.max(0, Math.min(dates.length - 1, next))]);
    render();
  } else if (individual && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
    event.preventDefault();
    moveHabit(event.key === "ArrowLeft" ? -1 : 1);
  }
});

let touchStart = null;
panel.addEventListener("touchstart", event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
panel.addEventListener("touchcancel", () => { touchStart = null; });
panel.addEventListener("touchend", event => {
  if (touchStart && individual) {
    const end = event.changedTouches[0];
    const dx = end.clientX - touchStart.clientX;
    const dy = end.clientY - touchStart.clientY;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (event.cancelable) event.preventDefault();
      moveHabit(dx < 0 ? 1 : -1);
    }
  }
  touchStart = null;
}, { passive: false });

function scheduleMidnight() {
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  window.setTimeout(() => {
    render();
    refresh();
    scheduleMidnight();
  }, midnight - now + 25);
}
window.addEventListener("focus", refresh);
window.addEventListener("pageshow", event => { if (event.persisted) refresh(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });

render();
refresh();
scheduleMidnight();

if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("./sw.js").catch(() => {
    showError("O modo offline está indisponível. Recarregue a página com conexão para tentar novamente.");
  });
}
