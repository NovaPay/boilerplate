import type { NewTask, Task } from './schema.js';
import { asc, eq, gt } from 'drizzle-orm';
import { is } from '../../providers/db/assertion.js';
import { db } from '../../providers/db/connection.js';
import { currentTimestamp, tasks } from './schema.js';

export type InsertTaskValues = Pick<NewTask, 'title'>;
export type TaskChanges = Partial<Pick<Task, 'completed' | 'title'>>;

export function findTasks(cursor: number | undefined, limit: number): Promise<Task[]> {
  return db
    .select()
    .from(tasks)
    .where(cursor === undefined ? undefined : gt(tasks.id, cursor))
    .orderBy(asc(tasks.id))
    .limit(limit);
}

export async function findTaskById(id: number): Promise<Task> {
  return is.one(await db.select().from(tasks).where(eq(tasks.id, id)).limit(1));
}

export async function insertTask(input: InsertTaskValues): Promise<Task> {
  return is.one(await db.insert(tasks).values(input).returning());
}

export async function updateTask(id: number, changes: TaskChanges): Promise<Task> {
  return is.one(await db
    .update(tasks)
    .set({ ...changes, updatedAt: currentTimestamp })
    .where(eq(tasks.id, id))
    .returning());
}

export async function deleteTask(id: number): Promise<Pick<Task, 'id'>> {
  return is.one(await db.delete(tasks).where(eq(tasks.id, id)).returning({ id: tasks.id }));
}
