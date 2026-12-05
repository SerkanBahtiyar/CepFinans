import * as SQLite from 'expo-sqlite';

export type TransactionType = 'income' | 'expense';

export type Transaction = {
  id: string;
  type: TransactionType;
  title: string;
  amount: number;
  category: string;
  note: string;
  date: string;
};

export type Budget = {
  id: string;
  category: string;
  amount: number;
  month: string;
  created_at?: string;
};

export type BudgetNotification = {
  id: string;
  budget_id: string;
  category: string;
  threshold: number;
  month: string;
  message: string;
  is_read: number;
  created_at: string;
};

export type CategoryExpense = {
  category: string;
  total: number;
};

type TransactionRow = {
  id: string;
  type: string;
  title: string;
  amount: number;
  category: string;
  note: string | null;
  transaction_date: string | null;
  date: string | null;
};

const databasePromise = SQLite.openDatabaseAsync('cepfinans.db');

function getCurrentMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  return `${year}-${month}`;
}

async function addMissingColumns(
  db: SQLite.SQLiteDatabase,
  table: string,
  migrations: [string, string][]
) {
  const columns = await db.getAllAsync<{ name: string }>(
    `PRAGMA table_info(${table})`
  );

  const existingColumns = new Set(
    columns.map((column) => column.name)
  );

  for (const [columnName, sql] of migrations) {
    if (!existingColumns.has(columnName)) {
      await db.execAsync(sql);
    }
  }
}

async function migrateBudgetNotifications(db: SQLite.SQLiteDatabase) {
  const tableExists = await db.getFirstAsync<{ name: string }>(
    `SELECT name
     FROM sqlite_master
     WHERE type = 'table'
       AND name = 'budget_notifications'`
  );

  if (!tableExists) {
    await db.execAsync(`
      CREATE TABLE budget_notifications (
        id TEXT PRIMARY KEY NOT NULL,
        budget_id TEXT NOT NULL,
        category TEXT NOT NULL,
        threshold INTEGER NOT NULL DEFAULT 0,
        month TEXT NOT NULL,
        message TEXT NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    return;
  }

  const columns = await db.getAllAsync<{
    name: string;
    type: string;
  }>('PRAGMA table_info(budget_notifications)');

  const columnMap = new Map(
    columns.map((column) => [
      column.name,
      column.type.toUpperCase(),
    ])
  );

  const needsMigration =
    columnMap.get('id') !== 'TEXT' ||
    columnMap.get('budget_id') !== 'TEXT' ||
    columnMap.has('type') ||
    columnMap.has('updated_at');

  if (!needsMigration) {
    await addMissingColumns(db, 'budget_notifications', [
      ['threshold', 'ALTER TABLE budget_notifications ADD COLUMN threshold INTEGER NOT NULL DEFAULT 0'],
      ['message', "ALTER TABLE budget_notifications ADD COLUMN message TEXT NOT NULL DEFAULT ''"],
      ['is_read', 'ALTER TABLE budget_notifications ADD COLUMN is_read INTEGER NOT NULL DEFAULT 0'],
      ['created_at', 'ALTER TABLE budget_notifications ADD COLUMN created_at TEXT'],
    ]);

    return;
  }

  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DROP TABLE IF EXISTS budget_notifications_new;

      CREATE TABLE budget_notifications_new (
        id TEXT PRIMARY KEY NOT NULL,
        budget_id TEXT NOT NULL,
        category TEXT NOT NULL,
        threshold INTEGER NOT NULL DEFAULT 0,
        month TEXT NOT NULL,
        message TEXT NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      INSERT OR IGNORE INTO budget_notifications_new (
        id,
        budget_id,
        category,
        threshold,
        month,
        message,
        is_read,
        created_at
      )
      SELECT
        'legacy-' || CAST(id AS TEXT),
        CAST(budget_id AS TEXT),
        category,
        COALESCE(threshold, 0),
        month,
        message,
        COALESCE(is_read, 0),
        COALESCE(created_at, CURRENT_TIMESTAMP)
      FROM budget_notifications;

      DROP TABLE budget_notifications;

      ALTER TABLE budget_notifications_new
      RENAME TO budget_notifications;
    `);
  });
}

async function ensureDatabaseSchema() {
  const db = await databasePromise;

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      note TEXT DEFAULT '',
      transaction_date TEXT,
      date TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await addMissingColumns(db, 'transactions', [
    ['note', "ALTER TABLE transactions ADD COLUMN note TEXT DEFAULT ''"],
    ['transaction_date', 'ALTER TABLE transactions ADD COLUMN transaction_date TEXT'],
    ['date', 'ALTER TABLE transactions ADD COLUMN date TEXT'],
    ['created_at', 'ALTER TABLE transactions ADD COLUMN created_at TEXT'],
  ]);

  await db.execAsync(`
    UPDATE transactions
    SET transaction_date = COALESCE(
      NULLIF(transaction_date, ''),
      NULLIF(date, ''),
      created_at,
      CURRENT_TIMESTAMP
    )
    WHERE transaction_date IS NULL OR transaction_date = '';

    UPDATE transactions
    SET date = transaction_date
    WHERE date IS NULL OR date = '';

    UPDATE transactions
    SET note = ''
    WHERE note IS NULL;

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      month TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE UNIQUE INDEX IF NOT EXISTS
      idx_budgets_category_month
    ON budgets(category, month);
  `);

  await migrateBudgetNotifications(db);

  return db;
}

export async function initDatabase() {
  await ensureDatabaseSchema();
}

// GELİR - GİDER İŞLEMLERİ

export async function addTransaction(transaction: Transaction) {
  const db = await ensureDatabaseSchema();

  await db.runAsync(
    `INSERT INTO transactions
    (id, type, title, amount, category, note, date, transaction_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    transaction.id,
    transaction.type,
    transaction.title,
    transaction.amount,
    transaction.category,
    transaction.note,
    transaction.date,
    transaction.date
  );
}

export async function updateTransaction(transaction: Transaction) {
  const db = await ensureDatabaseSchema();

  await db.runAsync(
    `UPDATE transactions
     SET type = ?,
         title = ?,
         amount = ?,
         category = ?,
         note = ?,
         date = ?,
         transaction_date = ?
     WHERE id = ?`,
    transaction.type,
    transaction.title,
    transaction.amount,
    transaction.category,
    transaction.note,
    transaction.date,
    transaction.date,
    transaction.id
  );
}

export async function getTransactions(): Promise<Transaction[]> {
  const db = await ensureDatabaseSchema();

  const rows = await db.getAllAsync<TransactionRow>(
    `SELECT * FROM transactions
     ORDER BY rowid DESC`
  );

  return rows.map((row) => ({
    id: String(row.id),
    type: row.type as TransactionType,
    title: row.title,
    amount: Number(row.amount),
    category: row.category,
    note: row.note ?? '',
    date: row.transaction_date || row.date || '',
  }));
}

export async function deleteTransaction(id: string) {
  const db = await ensureDatabaseSchema();

  await db.runAsync(
    'DELETE FROM transactions WHERE id = ?',
    id
  );
}

// BÜTÇE İŞLEMLERİ

export async function addBudget(budget: Budget) {
  const db = await ensureDatabaseSchema();

  await db.runAsync(
    `INSERT INTO budgets (id, category, amount, month)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(category, month)
     DO UPDATE SET amount = excluded.amount`,
    budget.id,
    budget.category,
    budget.amount,
    budget.month
  );
}

export async function updateBudget(budget: Budget) {
  const db = await ensureDatabaseSchema();

  await db.runAsync(
    `UPDATE budgets
     SET category = ?, amount = ?, month = ?
     WHERE id = ?`,
    budget.category,
    budget.amount,
    budget.month,
    budget.id
  );
}

export async function deleteBudget(id: string) {
  const db = await ensureDatabaseSchema();

  await db.runAsync(
    'DELETE FROM budgets WHERE id = ?',
    id
  );

  await db.runAsync(
    'DELETE FROM budget_notifications WHERE budget_id = ?',
    id
  );
}

export async function getBudgets(
  month: string = getCurrentMonth()
): Promise<Budget[]> {
  const db = await ensureDatabaseSchema();

  return db.getAllAsync<Budget>(
    `SELECT * FROM budgets
     WHERE month = ?
     ORDER BY category ASC`,
    month
  );
}

export async function getCategoryExpenses(
  month: string = getCurrentMonth()
): Promise<CategoryExpense[]> {
  const db = await ensureDatabaseSchema();

  return db.getAllAsync<CategoryExpense>(
    `SELECT
       category,
       SUM(amount) AS total
     FROM transactions
     WHERE type = 'expense'
       AND substr(
         COALESCE(NULLIF(transaction_date, ''), date),
         1,
         7
       ) = ?
     GROUP BY category
     ORDER BY total DESC`,
    month
  );
}

// BÜTÇE BİLDİRİMLERİ

export async function syncBudgetNotifications(
  month: string = getCurrentMonth()
) {
  const db = await ensureDatabaseSchema();

  const budgets = await getBudgets(month);
  const expenses = await getCategoryExpenses(month);

  for (const budget of budgets) {
    const categoryExpense = expenses.find(
      (expense) => expense.category === budget.category
    );

    const spent = categoryExpense?.total ?? 0;

    if (budget.amount <= 0) {
      continue;
    }

    const percentage = (spent / budget.amount) * 100;
    const thresholds = [75, 90, 100];

    for (const threshold of thresholds) {
      if (percentage >= threshold) {
        const message =
          threshold === 100
            ? `${budget.category} bütçenizin tamamını kullandınız.`
            : `${budget.category} bütçenizin %${threshold} seviyesine ulaştınız.`;

        await db.runAsync(
          `INSERT OR IGNORE INTO budget_notifications
           (id, budget_id, category, threshold, month, message)
           VALUES (?, ?, ?, ?, ?, ?)`,
          `${budget.id}-${threshold}-${month}`,
          String(budget.id),
          budget.category,
          threshold,
          month,
          message
        );
      }
    }
  }
}

export async function getUnreadNotificationCount(): Promise<number> {
  const db = await ensureDatabaseSchema();

  const result = await db.getFirstAsync<{ total: number }>(
    `SELECT COUNT(*) AS total
     FROM budget_notifications
     WHERE is_read = 0`
  );

  return result?.total ?? 0;
}

export async function getBudgetNotifications(): Promise<BudgetNotification[]> {
  const db = await ensureDatabaseSchema();

  return db.getAllAsync<BudgetNotification>(
    `SELECT *
     FROM budget_notifications
     ORDER BY created_at DESC`
  );
}

export async function markBudgetNotificationsRead() {
  const db = await ensureDatabaseSchema();

  await db.runAsync(
    `UPDATE budget_notifications
     SET is_read = 1
     WHERE is_read = 0`
  );
}