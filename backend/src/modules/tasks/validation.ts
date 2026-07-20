import { z } from 'zod';

export const taskIdSchema = z.object({
  id: z.int().positive(),
});

export const createTaskInputSchema = z.object({
  title: z.string().trim().min(1).max(255),
});

export const updateTaskInputSchema = z
  .object({
    completed: z.boolean().optional(),
    id: z.int().positive(),
    title: z.string().trim().min(1).max(255).optional(),
  })
  .refine(input => input.completed !== undefined || input.title !== undefined, {
    message: 'At least one field must be provided',
  });

export const listTasksInputSchema = z
  .object({
    cursor: z.int().nonnegative().optional(),
    limit: z.int().min(1).max(100).default(20),
  })
  .default({ limit: 20 });

export type TaskIdInput = z.infer<typeof taskIdSchema>;
export type CreateTaskInput = z.infer<typeof createTaskInputSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskInputSchema>;
export type ListTasksInput = z.infer<typeof listTasksInputSchema>;
