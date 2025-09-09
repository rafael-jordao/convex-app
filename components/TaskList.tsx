'use client';

import { useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Id } from '@/convex/_generated/dataModel';

export default function TaskList() {
  const { isAuthenticated, isLoaded, clerkUser, convexUser } = useCurrentUser();
  const [newTask, setNewTask] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const tasks = useQuery(api.tasks.get);
  const createTask = useMutation(api.tasks.create);
  const updateTask = useMutation(api.tasks.update);
  const removeTask = useMutation(api.tasks.remove);

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          Você precisa estar logado para ver suas tarefas
        </h2>
        <p className="text-gray-600">
          Faça login ou crie uma conta para começar a organizar suas tarefas.
        </p>
      </div>
    );
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;

    setIsCreating(true);
    try {
      await createTask({ text: newTask.trim() });
      setNewTask('');
    } catch (error) {
      console.error('Erro ao criar task:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleComplete = async (
    taskId: Id<'tasks'>,
    isCompleted: boolean
  ) => {
    try {
      await updateTask({ id: taskId, isCompleted: !isCompleted });
    } catch (error) {
      console.error('Erro ao atualizar task:', error);
    }
  };

  const handleDeleteTask = async (taskId: Id<'tasks'>) => {
    try {
      await removeTask({ id: taskId });
    } catch (error) {
      console.error('Erro ao deletar task:', error);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          Olá, {clerkUser?.firstName || 'Usuário'}! 👋
        </h2>

        <form onSubmit={handleCreateTask} className="mb-6">
          <div className="flex gap-2">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="Adicionar nova tarefa..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              disabled={isCreating}
            />
            <button
              type="submit"
              disabled={isCreating || !newTask.trim()}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isCreating ? 'Criando...' : 'Adicionar'}
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {tasks === undefined ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mx-auto"></div>
            </div>
          ) : tasks.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>Nenhuma tarefa encontrada.</p>
              <p className="text-sm">Adicione sua primeira tarefa acima!</p>
            </div>
          ) : (
            tasks.map((task) => (
              <div
                key={task._id}
                className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={task.isCompleted}
                  onChange={() =>
                    handleToggleComplete(task._id, task.isCompleted)
                  }
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                />
                <span
                  className={`flex-1 ${
                    task.isCompleted
                      ? 'text-gray-500 line-through'
                      : 'text-gray-900'
                  }`}
                >
                  {task.text}
                </span>
                <button
                  onClick={() => handleDeleteTask(task._id)}
                  className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50 transition-colors"
                  title="Deletar tarefa"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>

        {convexUser && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <h3 className="text-sm font-medium text-gray-500 mb-2">
              Informações do Usuário
            </h3>
            <div className="text-sm text-gray-600 space-y-1">
              <p>
                <strong>Email:</strong> {convexUser.email}
              </p>
              <p>
                <strong>Nome:</strong> {convexUser.firstName}{' '}
                {convexUser.lastName}
              </p>
              <p>
                <strong>Conta criada:</strong>{' '}
                {new Date(convexUser.createdAt).toLocaleDateString('pt-BR')}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
