'use client';

import { useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

interface TeamManagementProps {
  teamId?: Id<'teams'>;
  onClose: () => void;
  onTeamCreated?: (teamId: Id<'teams'>) => void;
}

export default function TeamManagement({
  teamId,
  onClose,
  onTeamCreated,
}: TeamManagementProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'members'>('details');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#3B82F6',
  });
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<'admin' | 'member'>('member');
  const [isLoading, setIsLoading] = useState(false);

  const teamDetails = useQuery(
    api.teams.getTeamDetails,
    teamId ? { teamId } : 'skip'
  );
  const teamMembers = useQuery(
    api.teamMembers.getTeamMembers,
    teamId ? { teamId } : 'skip'
  );

  const createTeam = useMutation(api.teams.createTeam);
  const updateTeam = useMutation(api.teams.updateTeam);
  const deleteTeam = useMutation(api.teams.deleteTeam);
  const addMember = useMutation(api.teamMembers.addTeamMember);
  const removeMember = useMutation(api.teamMembers.removeTeamMember);
  const updateMemberRole = useMutation(api.teamMembers.updateMemberRole);

  const isEditing = !!teamId;
  const isOwner = teamDetails?.userRole === 'owner';
  const isAdmin = teamDetails?.userRole === 'admin' || isOwner;

  // Preencher formulário quando carregar dados do time
  useState(() => {
    if (teamDetails && !formData.name) {
      setFormData({
        name: teamDetails.name,
        description: teamDetails.description || '',
        color: teamDetails.color || '#3B82F6',
      });
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setIsLoading(true);
    try {
      if (isEditing && teamId) {
        await updateTeam({
          teamId,
          name: formData.name.trim(),
          description: formData.description.trim() || undefined,
          color: formData.color,
        });
      } else {
        const newTeamId = await createTeam({
          name: formData.name.trim(),
          description: formData.description.trim() || undefined,
          color: formData.color,
        });
        onTeamCreated?.(newTeamId);
      }
      onClose();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberEmail.trim() || !teamId) return;

    setIsLoading(true);
    try {
      await addMember({
        teamId,
        userEmail: memberEmail.trim(),
        role: memberRole,
      });
      setMemberEmail('');
      alert('Membro adicionado com sucesso!');
    } catch (error: any) {
      alert(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveMember = async (userId: Id<'users'>) => {
    if (!teamId) return;

    if (window.confirm('Tem certeza que deseja remover este membro?')) {
      try {
        await removeMember({ teamId, userId });
      } catch (error: any) {
        alert(error.message);
      }
    }
  };

  const handleRoleChange = async (
    userId: Id<'users'>,
    newRole: 'owner' | 'admin' | 'member'
  ) => {
    if (!teamId) return;

    try {
      await updateMemberRole({ teamId, userId, newRole });
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleDeleteTeam = async () => {
    if (!teamId) return;

    const confirmation = window.prompt(
      'Para deletar o time, digite o nome do time para confirmar:',
      ''
    );

    if (confirmation === teamDetails?.name) {
      try {
        await deleteTeam({ teamId });
        onClose();
        alert('Time deletado com sucesso!');
      } catch (error: any) {
        alert(error.message);
      }
    } else if (confirmation !== null) {
      alert('Nome incorreto. Time não foi deletado.');
    }
  };

  const colors = [
    '#3B82F6', // Blue
    '#EF4444', // Red
    '#10B981', // Green
    '#F59E0B', // Yellow
    '#8B5CF6', // Purple
    '#F97316', // Orange
    '#06B6D4', // Cyan
    '#84CC16', // Lime
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {isEditing ? 'Manage Team' : 'Create New Team'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Tabs - apenas para edição */}
        {isEditing && (
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('details')}
              className={`px-6 py-3 text-sm font-medium ${
                activeTab === 'details'
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Team Details
            </button>
            <button
              onClick={() => setActiveTab('members')}
              className={`px-6 py-3 text-sm font-medium ${
                activeTab === 'members'
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Members ({teamMembers?.length || 0})
            </button>
          </div>
        )}

        <div className="p-6 max-h-[calc(90vh-140px)] overflow-y-auto">
          {(!isEditing || activeTab === 'details') && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label
                  htmlFor="name"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Team Name *
                </label>
                <input
                  type="text"
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Enter team name..."
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Description
                </label>
                <textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Describe your team..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team Color
                </label>
                <div className="flex gap-2 flex-wrap">
                  {colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setFormData({ ...formData, color })}
                      className={`w-8 h-8 rounded-full border-2 ${
                        formData.color === color
                          ? 'border-gray-800'
                          : 'border-gray-300'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={isLoading || !formData.name.trim()}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading
                    ? 'Saving...'
                    : isEditing
                    ? 'Update Team'
                    : 'Create Team'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
                >
                  Cancel
                </button>
              </div>

              {/* Delete Team - apenas para owners */}
              {isEditing && isOwner && (
                <div className="pt-6 border-t border-gray-200">
                  <h3 className="text-lg font-medium text-red-900 mb-2">
                    Danger Zone
                  </h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Once you delete a team, there is no going back. Please be
                    certain.
                  </p>
                  <button
                    type="button"
                    onClick={handleDeleteTeam}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors"
                  >
                    Delete Team
                  </button>
                </div>
              )}
            </form>
          )}

          {isEditing && activeTab === 'members' && (
            <div className="space-y-6">
              {/* Add Member */}
              {isAdmin && (
                <form
                  onSubmit={handleAddMember}
                  className="bg-gray-50 rounded-lg p-4"
                >
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Add New Member
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                      type="email"
                      value={memberEmail}
                      onChange={(e) => setMemberEmail(e.target.value)}
                      placeholder="Email address"
                      className="px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      required
                    />
                    <select
                      value={memberRole}
                      onChange={(e) =>
                        setMemberRole(e.target.value as 'admin' | 'member')
                      }
                      className="px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="submit"
                      disabled={isLoading || !memberEmail.trim()}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {isLoading ? 'Adding...' : 'Add Member'}
                    </button>
                  </div>
                </form>
              )}

              {/* Members List */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Team Members
                </h3>
                <div className="space-y-3">
                  {teamMembers === undefined ? (
                    <div className="text-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mx-auto"></div>
                    </div>
                  ) : teamMembers.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      No members found
                    </div>
                  ) : (
                    teamMembers.map((member) => (
                      <div
                        key={member._id}
                        className="flex items-center justify-between p-3 border border-gray-200 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                            <span className="text-xs font-medium text-gray-600">
                              {member.user?.firstName?.[0] ||
                                member.user?.email?.[0] ||
                                '?'}
                            </span>
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">
                              {member.user?.firstName} {member.user?.lastName}
                            </div>
                            <div className="text-sm text-gray-500">
                              {member.user?.email}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {isOwner && member.role !== 'owner' ? (
                            <select
                              value={member.role}
                              onChange={(e) =>
                                handleRoleChange(
                                  member.userId,
                                  e.target.value as any
                                )
                              }
                              className="text-sm border border-gray-300 rounded px-2 py-1 text-gray-900"
                            >
                              <option value="member">Member</option>
                              <option value="admin">Admin</option>
                              <option value="owner">Owner</option>
                            </select>
                          ) : (
                            <span
                              className={`px-2 py-1 rounded text-xs font-medium ${
                                member.role === 'owner'
                                  ? 'bg-purple-100 text-purple-800'
                                  : member.role === 'admin'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {member.role}
                            </span>
                          )}
                          {isAdmin && member.role !== 'owner' && (
                            <button
                              onClick={() => handleRemoveMember(member.userId)}
                              className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50 transition-colors"
                              title="Remove member"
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
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
