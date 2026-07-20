<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { client } from '@/providers/orpc';

interface Task {
    completed: boolean;
    createdAt: string;
    id: number;
    title: string;
    updatedAt: string;
}

const LOADING_DELAY_MS = 150;

const errorMessage = ref('');
const hasLoaded = ref(false);
const isLoading = ref(false);
const newTaskTitle = ref('');
const tasks = ref<Task[]>([]);
let loadingTimeout: ReturnType<typeof setTimeout> | undefined;

function getErrorMessage(error: unknown): string {
    console.error(error);
    return 'Не вдалося виконати дію. Спробуйте ще раз.';
}

function scheduleLoading(): void {
    loadingTimeout = setTimeout(() => {
        isLoading.value = true;
    }, LOADING_DELAY_MS);
}

function stopLoading(): void {
    if (loadingTimeout !== undefined) {
        clearTimeout(loadingTimeout);
        loadingTimeout = undefined;
    }
    isLoading.value = false;
}

async function loadTasks(): Promise<void> {
    errorMessage.value = '';
    scheduleLoading();

    try {
        const response = await client.tasks.list({ limit: 100 });
        tasks.value = response.items;
    } catch (error: unknown) {
        errorMessage.value = getErrorMessage(error);
    } finally {
        stopLoading();
        hasLoaded.value = true;
    }
}

async function addTask(): Promise<void> {
    const title = newTaskTitle.value.trim();
    if (!title) {
        return;
    }

    errorMessage.value = '';
    try {
        const created = await client.tasks.create({ title });
        tasks.value.push(created);
        newTaskTitle.value = '';
    } catch (error: unknown) {
        errorMessage.value = getErrorMessage(error);
    }
}

async function toggleTask(task: Task): Promise<void> {
    errorMessage.value = '';
    try {
        tasks.value = tasks.value.map(item => item.id === task.id ? updated : item);
        const updated = await client.tasks.update({ completed: !task.completed, id: task.id });
    } catch (error: unknown) {
        errorMessage.value = getErrorMessage(error);
    }
}

async function removeTask(id: number): Promise<void> {
    errorMessage.value = '';
    try {
        tasks.value = tasks.value.filter(task => task.id !== id);
        const removed = await client.tasks.remove({ id });
    } catch (error: unknown) {
        errorMessage.value = getErrorMessage(error);
    }
}

onMounted(loadTasks);
onBeforeUnmount(stopLoading);
</script>

<template>
    <main class="shell">
        <section class="card">
            <h1>Список завдань</h1>

            <form class="task-form" @submit.prevent="addTask">
                <input v-model="newTaskTitle" aria-label="Нове завдання" maxlength="255"
                    placeholder="Що потрібно зробити?">
                <button type="submit">
                    Додати
                </button>
            </form>

            <p v-if="errorMessage" class="message error">
                {{ errorMessage }}
            </p>
            <p v-else-if="isLoading" class="message">
                Завантаження…
            </p>
            <p v-else-if="!hasLoaded" aria-hidden="true" class="message">
                &nbsp;
            </p>
            <p v-else-if="tasks.length === 0" class="message">
                Завдань поки немає.
            </p>

            <ul v-else class="task-list">
                <li v-for="task in tasks" :key="task.id">
                    <label>
                        <input :checked="task.completed" type="checkbox" @change="toggleTask(task)">
                        <span :class="{ completed: task.completed }">{{ task.title }}</span>
                    </label>
                    <button class="remove" type="button" @click="removeTask(task.id)">
                        Видалити
                    </button>
                </li>
            </ul>
        </section>
    </main>
</template>
