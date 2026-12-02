import assert from "node:assert/strict";
import test from "node:test";
import { calendarDates, dayCount } from "../public/calendar.js";

test("a semana de segunda a domingo ocupa a última das doze colunas", () => {
  const monday = calendarDates(new Date(2026, 0, 5, 0, 1));
  const sunday = calendarDates(new Date(2026, 0, 11, 23, 59));
  assert.equal(monday.length, 78);
  assert.equal(sunday.length, 84);
  assert.equal(monday[0].toDateString(), new Date(2025, 9, 20).toDateString());
  assert.equal(sunday.at(-1).toDateString(), new Date(2026, 0, 11).toDateString());
  assert.equal(monday.at(-1).toDateString(), new Date(2026, 0, 5).toDateString());
});

test("o calendário inclui cada data local na mudança de horário de verão", () => {
  const keys = calendarDates(new Date(2026, 2, 10, 0, 5))
    .slice(-4)
    .map(date => [date.getMonth() + 1, date.getDate()]);
  assert.deepEqual(keys, [[3, 7], [3, 8], [3, 9], [3, 10]]);
});

test("a Home soma ocorrências repetidas somente da data consultada", () => {
  const habits = [
    { name: "Ler", days: { "2026-01-05": 2, "2026-01-06": 4 } },
    { name: "Caminhar", days: { "2026-01-05": 1 } },
    { name: "Alongar", days: {} }
  ];
  assert.equal(dayCount(habits, "2026-01-05"), 3);
  assert.equal(dayCount([habits[0]], "2026-01-05"), 2);
  assert.equal(dayCount(habits, "2026-01-04"), 0);
});
