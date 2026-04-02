import { v4 as uuidv4 } from 'uuid';
import { db } from './database';
import { User, Role, UserStatus } from '../types';

export class UserService {
  async createUser(email: string, name: string, role: Role): Promise<User> {
    // Validate input
    if (!email || !name || !role) {
      throw new Error('Email, name, and role are required');
    }

    if (!Object.values(Role).includes(role)) {
      throw new Error('Invalid role');
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    const sql = `
      INSERT INTO users (id, email, name, role, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    try {
      await db.run(sql, [id, email, name, role, UserStatus.ACTIVE, now, now]);
      return this.getUserById(id) as Promise<User>;
    } catch (error: any) {
      if (error.message.includes('UNIQUE constraint failed')) {
        throw new Error('Email already exists');
      }
      throw error;
    }
  }

  async getUserById(id: string): Promise<User | null> {
    const sql = 'SELECT * FROM users WHERE id = ?';
    const user = await db.get<User>(sql, [id]);
    return user || null;
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const sql = 'SELECT * FROM users WHERE email = ?';
    const user = await db.get<User>(sql, [email]);
    return user || null;
  }

  async getAllUsers(): Promise<User[]> {
    const sql = 'SELECT * FROM users ORDER BY created_at DESC';
    return db.all<User>(sql);
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const user = await this.getUserById(id);
    if (!user) {
      throw new Error('User not found');
    }

    const allowed = ['name', 'role', 'status'];
    const fields: string[] = [];
    const values: any[] = [];

    for (const [key, value] of Object.entries(updates)) {
      if (allowed.includes(key)) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (fields.length === 0) {
      return user;
    }

    values.push(new Date().toISOString());
    values.push(id);

    const sql = `UPDATE users SET ${fields.join(', ')}, updated_at = ? WHERE id = ?`;
    await db.run(sql, values);

    return this.getUserById(id) as Promise<User>;
  }

  async deactivateUser(id: string): Promise<User> {
    return this.updateUser(id, { status: UserStatus.INACTIVE });
  }

  async deleteUser(id: string): Promise<void> {
    const sql = 'DELETE FROM users WHERE id = ?';
    await db.run(sql, [id]);
  }
}

export const userService = new UserService();
