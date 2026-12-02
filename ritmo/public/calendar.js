export function calendarDates(today) {
  const weekday = (today.getDay() + 6) % 7;
  const lookback = 11 * 7 + weekday;
  return Array.from({ length: lookback + 1 }, (_, index) =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate() - lookback + index, 12)
  );
}

export function dayCount(habits, day) {
  return habits.reduce((total, habit) => total + (habit.days[day] ?? 0), 0);
}
