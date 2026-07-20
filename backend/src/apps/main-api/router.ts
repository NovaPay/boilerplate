import {
  createTask,
  getTask,
  listTasks,
  removeTask,
  updateTask,
} from '../../modules/tasks/index.js';
import {
  createTaskInputSchema,
  listTasksInputSchema,
  taskIdSchema,
  updateTaskInputSchema,
} from '../../modules/tasks/validation.js';
import { procedure } from '../../services/orpc/index.js';

const list = procedure.input(listTasksInputSchema).handler(({ input }) => listTasks(input));

const get = procedure.input(taskIdSchema).handler(({ input }) => getTask(input));

const create = procedure.input(createTaskInputSchema).handler(({ input }) => createTask(input));

const update = procedure.input(updateTaskInputSchema).handler(({ input }) => updateTask(input));

const remove = procedure.input(taskIdSchema).handler(({ input }) => removeTask(input));

export const appRouter = {
  tasks: {
    create,
    get,
    list,
    remove,
    update,
  },
};

export type AppRouter = typeof appRouter;
