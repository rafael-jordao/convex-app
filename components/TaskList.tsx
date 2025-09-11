'use client';

import { useState, useMemo } from 'react';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Id } from '@/convex/_generated/dataModel';
import TaskForm from './TaskForm';
import TaskFilters from './TaskFilters';
import TaskItem from './TaskItem';
import TeamSelector from './TeamSelector';
import TeamManagement from './TeamManagement';

export default function TaskList() {
  const { isAuthenticated, isLoaded, clerkUser, convexUser } = useCurrentUser();
  const [selectedTeamId, setSelectedTeamId] = useState<Id<'teams'> | null>(
    null
  );
  const [showTeamManagement, setShowTeamManagement] = useState(false);
  const [managingTeamId, setManagingTeamId] = useState<
    Id<'teams'> | undefined
  >();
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
    if (selectedTeamId) result.teamId = selectedTeamId;

    return result;
  }, [filters, selectedTeamId]);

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

  const handleTeamSelect = (teamId: Id<'teams'> | null) => {
    setSelectedTeamId(teamId);
  };

  const handleCreateTeam = () => {
    setManagingTeamId(undefined);
    setShowTeamManagement(true);
  };

  const handleManageTeam = () => {
    if (selectedTeamId) {
      setManagingTeamId(selectedTeamId);
      setShowTeamManagement(true);
    }
  };

  const handleTeamCreated = (teamId: Id<'teams'>) => {
    setSelectedTeamId(teamId);
    setShowTeamManagement(false);
  };

  const tasksToShow = tasks || [];
  const pendingTasks = tasksToShow.filter((task) => !task.isCompleted);
  const completedTasks = tasksToShow.filter((task) => task.isCompleted);

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900">
            Hello, {clerkUser?.firstName || 'Usuário'}! 👋
          </h2>
          <div className="flex items-center gap-3">
            <TeamSelector
              selectedTeamId={selectedTeamId || undefined}
              onTeamSelect={handleTeamSelect}
              onCreateTeam={handleCreateTeam}
            />
            {selectedTeamId && (
              <button
                onClick={handleManageTeam}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
                title="Manage team"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </button>
            )}
          </div>
        </div>

        <div className="mb-4">
          <p className="text-gray-600 mb-3">
            {selectedTeamId
              ? 'Managing team tasks'
              : 'Managing your personal tasks'}
          </p>
        </div>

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
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {selectedTeamId ? 'Add Team Task' : 'Add Personal Task'}
        </h3>
        <TaskForm teamId={selectedTeamId} />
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

      {/* Team Management Modal */}
      {showTeamManagement && (
        <TeamManagement
          teamId={managingTeamId}
          onClose={() => setShowTeamManagement(false)}
          onTeamCreated={handleTeamCreated}
        />
      )}
    </div>
  );
}
