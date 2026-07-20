import type { Task } from './schema.js';
import type {
  CreateTaskInput,
  ListTasksInput,
  TaskIdInput,
  UpdateTaskInput,
} from './validation.js';
import * as taskDal from './dal.js';

export interface ListTasksResult {
  items: Task[];
  nextCursor: number | null;
}

export async function listTasks(input: ListTasksInput): Promise<ListTasksResult> {
  const rows = await taskDal.findTasks(input.cursor, input.limit + 1);
  const hasMore = rows.length > input.limit;
  const items = hasMore ? rows.slice(0, input.limit) : rows;

  return {
    items,
    nextCursor: hasMore ? (items.at(-1)?.id ?? null) : null,
  };
}

export function getTask(input: TaskIdInput): Promise<Task> {
  return taskDal.findTaskById(input.id);
}

export function createTask(input: CreateTaskInput): Promise<Task> {
  return taskDal.insertTask(input);
}

export function updateTask(input: UpdateTaskInput): Promise<Task> {
  const { id, ...changes } = input;
  return taskDal.updateTask(id, changes);
}

export function removeTask(input: TaskIdInput): Promise<Pick<Task, 'id'>> {
  return taskDal.deleteTask(input.id);
}
