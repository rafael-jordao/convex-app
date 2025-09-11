'use client';

import { useState } from 'react';
import { useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

interface Task {
  _id: Id<'tasks'>;
  text: string;
  isCompleted: boolean;
  category?: string;
  priority?: 'low' | 'medium' | 'high';
  description?: string;
  dueDate?: number;
  createdAt: number;
  updatedAt?: number;
}

interface TaskItemProps {
  task: Task;
}

export default function TaskItem({ task }: TaskItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    text: task.text,
    category: task.category || 'Geral',
    priority: task.priority || ('medium' as 'low' | 'medium' | 'high'),
    description: task.description || '',
    dueDate: task.dueDate
      ? new Date(task.dueDate).toISOString().slice(0, 16)
      : '',
  });

  const updateTask = useMutation(api.tasks.update);
  const removeTask = useMutation(api.tasks.remove);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const isOverdue =
    task.dueDate && task.dueDate < Date.now() && !task.isCompleted;

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffTime = timestamp - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays === -1) return 'Yesterday';
    if (diffDays < 0) return `${Math.abs(diffDays)} days ago`;
    if (diffDays <= 7) return `In ${diffDays} days`;

    return date.toLocaleDateString('pt-BR');
  };

  const handleToggleComplete = async () => {
    try {
      await updateTask({
        id: task._id,
        isCompleted: !task.isCompleted,
      });
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const handleSaveEdit = async () => {
    try {
      const updateData: any = {
        id: task._id,
        text: editData.text.trim(),
        category: editData.category.trim() || 'Geral',
        priority: editData.priority,
      };

      if (editData.description.trim()) {
        updateData.description = editData.description.trim();
      }

      if (editData.dueDate) {
        updateData.dueDate = new Date(editData.dueDate).getTime();
      }

      await updateTask(updateData);
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await removeTask({ id: task._id });
      } catch (error) {
        console.error('Error deleting task:', error);
      }
    }
  };

  const handleCancelEdit = () => {
    setEditData({
      text: task.text,
      category: task.category || 'Geral',
      priority: task.priority || 'medium',
      description: task.description || '',
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().slice(0, 16)
        : '',
    });
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <div className="space-y-3">
          <input
            type="text"
            value={editData.text}
            onChange={(e) =>
              setEditData((prev) => ({ ...prev, text: e.target.value }))
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Task title..."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={editData.category}
              onChange={(e) =>
                setEditData((prev) => ({ ...prev, category: e.target.value }))
              }
              className="px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Category..."
            />

            <select
              value={editData.priority}
              onChange={(e) =>
                setEditData((prev) => ({
                  ...prev,
                  priority: e.target.value as 'low' | 'medium' | 'high',
                }))
              }
              className="px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <input
            type="datetime-local"
            value={editData.dueDate}
            onChange={(e) =>
              setEditData((prev) => ({ ...prev, dueDate: e.target.value }))
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />

          <textarea
            value={editData.description}
            onChange={(e) =>
              setEditData((prev) => ({ ...prev, description: e.target.value }))
            }
            placeholder="Description..."
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />

          <div className="flex gap-2">
            <button
              onClick={handleSaveEdit}
              disabled={!editData.text.trim()}
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Save
            </button>
            <button
              onClick={handleCancelEdit}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white border rounded-lg p-4 shadow-sm transition-all hover:shadow-md ${
        isOverdue ? 'border-red-300 bg-red-50' : 'border-gray-200'
      } ${task.isCompleted ? 'opacity-75' : ''}`}
    >
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={task.isCompleted}
          onChange={handleToggleComplete}
          className="mt-1 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <h3
              className={`font-medium ${
                task.isCompleted
                  ? 'text-gray-500 line-through'
                  : 'text-gray-900'
              }`}
            >
              {task.text}
            </h3>

            <span
              className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getPriorityColor(
                task.priority || 'medium'
              )}`}
            >
              {task.priority || 'medium'}
            </span>
          </div>

          <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
            <span className="bg-gray-100 px-2 py-1 rounded text-xs">
              {task.category || 'Geral'}
            </span>

            {task.dueDate && (
              <span
                className={`px-2 py-1 rounded text-xs ${
                  isOverdue
                    ? 'bg-red-100 text-red-700'
                    : task.dueDate < Date.now() + 24 * 60 * 60 * 1000
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-blue-100 text-blue-700'
                }`}
              >
                📅 {formatDate(task.dueDate)}
              </span>
            )}
          </div>

          {task.description && (
            <p
              className={`text-sm mt-2 ${
                task.isCompleted ? 'text-gray-400' : 'text-gray-600'
              }`}
            >
              {task.description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsEditing(true)}
            className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors"
            title="Edit task"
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
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </button>

          <button
            onClick={handleDelete}
            className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
            title="Delete task"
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
      </div>
    </div>
  );
}
