'use client';

import { useState, useMemo } from 'react';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import TaskForm from './TaskForm';
import TaskFilters from './TaskFilters';
import TaskItem from './TaskItem';

export default function TaskList() {
  const { isAuthenticated, isLoaded, clerkUser, convexUser } = useCurrentUser();
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    priority: '',
    completed: '',
  });

  // Convert filters for API
  const apiFilters = useMemo(() => {
    const result: any = {};

    if (filters.search) result.search = filters.search;
    if (filters.category) result.category = filters.category;
    if (filters.priority)
      result.priority = filters.priority as 'low' | 'medium' | 'high';
    if (filters.completed) result.completed = filters.completed === 'true';

    return result;
  }, [filters]);

  const tasks = useQuery(api.tasks.get, apiFilters);
  const upcomingTasks = useQuery(api.tasks.getUpcoming, { days: 3 });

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
          You need to be logged in to manage tasks.
        </h2>
        <p className="text-gray-600">
          Please log in or create an account to start organizing your tasks.
        </p>
      </div>
    );
  }

  const handleFiltersChange = (newFilters: any) => {
    setFilters(newFilters);
  };

  const tasksToShow = tasks || [];
  const pendingTasks = tasksToShow.filter((task) => !task.isCompleted);
  const completedTasks = tasksToShow.filter((task) => task.isCompleted);

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Hello, {clerkUser?.firstName || 'Usuário'}! 👋
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
          <div className="bg-blue-50 p-3 rounded-lg">
            <div className="font-medium text-blue-900">Total Tasks</div>
            <div className="text-2xl font-bold text-blue-700">
              {tasksToShow.length}
            </div>
          </div>
          <div className="bg-yellow-50 p-3 rounded-lg">
            <div className="font-medium text-yellow-900">Pending</div>
            <div className="text-2xl font-bold text-yellow-700">
              {pendingTasks.length}
            </div>
          </div>
          <div className="bg-green-50 p-3 rounded-lg">
            <div className="font-medium text-green-900">Completed</div>
            <div className="text-2xl font-bold text-green-700">
              {completedTasks.length}
            </div>
          </div>
        </div>
      </div>

      {/* Upcoming Tasks Alert */}
      {upcomingTasks && upcomingTasks.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
          <h3 className="font-medium text-orange-900 mb-2">
            📅 Upcoming Tasks (Next 3 days)
          </h3>
          <div className="space-y-1">
            {upcomingTasks.slice(0, 3).map((task) => (
              <div key={task._id} className="text-sm text-orange-800">
                • {task.text} -{' '}
                {task.dueDate &&
                  new Date(task.dueDate).toLocaleDateString('pt-BR')}
              </div>
            ))}
            {upcomingTasks.length > 3 && (
              <div className="text-sm text-orange-600">
                ...and {upcomingTasks.length - 3} more
              </div>
            )}
          </div>
        </div>
      )}

      {/* Task Form */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Add New Task</h3>
        <TaskForm />
      </div>

      {/* Filters */}
      <TaskFilters onFiltersChange={handleFiltersChange} />

      {/* Task Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Tasks */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Pending Tasks ({pendingTasks.length})
          </h3>
          <div className="space-y-3">
            {tasks === undefined ? (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mx-auto"></div>
              </div>
            ) : pendingTasks.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No pending tasks found.</p>
                <p className="text-sm">All caught up! 🎉</p>
              </div>
            ) : (
              pendingTasks.map((task) => (
                <TaskItem key={task._id} task={task} />
              ))
            )}
          </div>
        </div>

        {/* Completed Tasks */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Completed Tasks ({completedTasks.length})
          </h3>
          <div className="space-y-3">
            {completedTasks.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No completed tasks yet.</p>
                <p className="text-sm">Complete some tasks to see them here!</p>
              </div>
            ) : (
              completedTasks.map((task) => (
                <TaskItem key={task._id} task={task} />
              ))
            )}
          </div>
        </div>
      </div>

      {/* User Info */}
      {convexUser && (
        <div className="mt-6 bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            User Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
            <div>
              <strong>Email:</strong> {convexUser.email}
            </div>
            <div>
              <strong>Name:</strong> {convexUser.firstName}{' '}
              {convexUser.lastName}
            </div>
            <div>
              <strong>Member since:</strong>{' '}
              {new Date(convexUser.createdAt).toLocaleDateString('pt-BR')}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
