const storeName = 'habits';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('ritmo', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

async function transact(mode, operation) {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = operation(transaction.objectStore(storeName));
      transaction.onabort = () => reject(transaction.error ?? new Error('Transação interrompida.'));
      transaction.oncomplete = () => resolve(request.result);
    });
  } finally {
    database.close();
  }
}

export async function loadHabits() {
  // getAll returns records in primary-key order, which is also their creation order.
  return transact('readonly', (store) => store.getAll());
}

export async function createHabit(name) {
  if (typeof name !== 'string' || !name.trim()) {
    throw new TypeError('Informe um nome para o hábito.');
  }
  return transact('readwrite', (store) => store.add({ name: name.trim(), days: {} }));
}

export async function recordHabit(id, dayKey) {
  const date = new Date(`${dayKey}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dayKey) {
    throw new RangeError('Data inválida.');
  }
  const habit = await transact('readwrite', (store) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const record = request.result;
      if (record) {
        record.days[dayKey] = (record.days[dayKey] ?? 0) + 1;
        store.put(record);
      }
    };
    return request;
  });
  if (!habit) throw new Error('Hábito não encontrado.');
}

export function localDay(date = new Date()) {
  const year = date.getFullYear();
  if (!Number.isFinite(year) || year < 0 || year > 9999) {
    throw new RangeError('Data inválida.');
  }
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${String(year).padStart(4, '0')}-${month}-${day}`;
}
