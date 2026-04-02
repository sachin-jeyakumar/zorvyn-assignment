import { v4 as uuidv4 } from 'uuid';
import { db } from './database';
import { FinancialRecord, RecordType, DashboardSummary, MonthlyTrend } from '../types';

export class FinancialRecordService {
  async createRecord(
    userId: string,
    amount: number,
    type: RecordType,
    category: string,
    description: string,
    date: string
  ): Promise<FinancialRecord> {
    if (!userId || amount === undefined || !type || !category || !date) {
      throw new Error('Missing required fields: userId, amount, type, category, date');
    }

    if (amount <= 0) {
      throw new Error('Amount must be greater than 0');
    }

    if (!Object.values(RecordType).includes(type)) {
      throw new Error('Invalid record type');
    }

    if (isNaN(Date.parse(date))) {
      throw new Error('Invalid date format');
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    const sql = `
      INSERT INTO financial_records 
      (id, user_id, amount, type, category, description, date, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await db.run(sql, [id, userId, amount, type, category, description || null, date, now, now]);
    return this.getRecordById(id) as Promise<FinancialRecord>;
  }

  async getRecordById(id: string): Promise<FinancialRecord | null> {
    const sql = 'SELECT * FROM financial_records WHERE id = ? AND is_deleted = 0';
    const record = await db.get<FinancialRecord>(sql, [id]);
    return record || null;
  }

  async getRecordsByUserId(
    userId: string,
    filters?: {
      startDate?: string;
      endDate?: string;
      category?: string;
      type?: RecordType;
      limit?: number;
      offset?: number;
    }
  ): Promise<FinancialRecord[]> {
    let sql = 'SELECT * FROM financial_records WHERE user_id = ? AND is_deleted = 0';
    const params: any[] = [userId];

    if (filters?.startDate) {
      sql += ' AND date >= ?';
      params.push(filters.startDate);
    }

    if (filters?.endDate) {
      sql += ' AND date <= ?';
      params.push(filters.endDate);
    }

    if (filters?.category) {
      sql += ' AND category = ?';
      params.push(filters.category);
    }

    if (filters?.type) {
      sql += ' AND type = ?';
      params.push(filters.type);
    }

    sql += ' ORDER BY date DESC';

    if (filters?.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }

    if (filters?.offset) {
      sql += ' OFFSET ?';
      params.push(filters.offset);
    }

    return db.all<FinancialRecord>(sql, params);
  }

  async updateRecord(
    id: string,
    updates: Partial<FinancialRecord>
  ): Promise<FinancialRecord> {
    const record = await this.getRecordById(id);
    if (!record) {
      throw new Error('Record not found');
    }

    const allowed = ['amount', 'type', 'category', 'description', 'date'];
    const fields: string[] = [];
    const values: any[] = [];

    for (const [key, value] of Object.entries(updates)) {
      if (allowed.includes(key)) {
        if (key === 'amount' && typeof value === 'number' && value <= 0) {
          throw new Error('Amount must be greater than 0');
        }
        if (key === 'type' && typeof value === 'string' && !Object.values(RecordType).includes(value as RecordType)) {
          throw new Error('Invalid record type');
        }
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (fields.length === 0) {
      return record;
    }

    values.push(new Date().toISOString());
    values.push(id);

    const sql = `UPDATE financial_records SET ${fields.join(', ')}, updated_at = ? WHERE id = ?`;
    await db.run(sql, values);

    return this.getRecordById(id) as Promise<FinancialRecord>;
  }

  async softDeleteRecord(id: string): Promise<void> {
    const sql = 'UPDATE financial_records SET is_deleted = 1, updated_at = ? WHERE id = ?';
    await db.run(sql, [new Date().toISOString(), id]);
  }

  async hardDeleteRecord(id: string): Promise<void> {
    const sql = 'DELETE FROM financial_records WHERE id = ?';
    await db.run(sql, [id]);
  }

  async getDashboardSummary(userId: string): Promise<DashboardSummary> {
    const records = await this.getRecordsByUserId(userId);

    let totalIncome = 0;
    let totalExpenses = 0;
    const categoryTotals: Record<string, number> = {};

    records.forEach(record => {
      if (record.type === RecordType.INCOME) {
        totalIncome += record.amount;
      } else {
        totalExpenses += record.amount;
      }

      if (!categoryTotals[record.category]) {
        categoryTotals[record.category] = 0;
      }
      categoryTotals[record.category] += record.type === RecordType.INCOME 
        ? record.amount 
        : -record.amount;
    });

    const monthlyTrend = this.calculateMonthlyTrends(records);
    const recentActivity = records.slice(0, 10);

    return {
      total_income: totalIncome,
      total_expenses: totalExpenses,
      net_balance: totalIncome - totalExpenses,
      category_totals: categoryTotals,
      recent_activity: recentActivity,
      monthly_trend: monthlyTrend
    };
  }

  private calculateMonthlyTrends(records: FinancialRecord[]): MonthlyTrend[] {
    const monthlyData: Record<string, { income: number; expenses: number }> = {};

    records.forEach(record => {
      const date = new Date(record.date);
      const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthlyData[month]) {
        monthlyData[month] = { income: 0, expenses: 0 };
      }

      if (record.type === RecordType.INCOME) {
        monthlyData[month].income += record.amount;
      } else {
        monthlyData[month].expenses += record.amount;
      }
    });

    const trends = Object.entries(monthlyData)
      .map(([month, data]) => ({
        month,
        income: data.income,
        expenses: data.expenses,
        balance: data.income - data.expenses
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return trends;
  }

  async getRecordsByCategory(userId: string, category: string): Promise<FinancialRecord[]> {
    return this.getRecordsByUserId(userId, { category });
  }

  async getRecordsByType(userId: string, type: RecordType): Promise<FinancialRecord[]> {
    return this.getRecordsByUserId(userId, { type });
  }
}

export const recordService = new FinancialRecordService();
