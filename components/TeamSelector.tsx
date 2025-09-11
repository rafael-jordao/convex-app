'use client';

import { useState } from 'react';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

interface TeamSelectorProps {
  selectedTeamId?: Id<'teams'>;
  onTeamSelect: (teamId: Id<'teams'> | null) => void;
  onCreateTeam?: () => void;
}

export default function TeamSelector({
  selectedTeamId,
  onTeamSelect,
  onCreateTeam,
}: TeamSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const teams = useQuery(api.teams.getUserTeams);

  const selectedTeam = teams?.find((team) => team._id === selectedTeamId);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-w-48"
      >
        <div className="flex items-center gap-2 flex-1">
          {selectedTeam ? (
            <>
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: selectedTeam.color || '#3B82F6' }}
              />
              <span className="text-sm font-medium truncate">
                {selectedTeam.name}
              </span>
              <span className="text-xs text-gray-500">
                ({selectedTeam.memberRole})
              </span>
            </>
          ) : (
            <>
              <div className="w-3 h-3 rounded-full bg-gray-400" />
              <span className="text-sm text-gray-600">Personal Tasks</span>
            </>
          )}
        </div>
        <svg
          className={`w-4 h-4 transform transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg z-20 max-h-64 overflow-y-auto">
            {/* Personal Tasks Option */}
            <button
              onClick={() => {
                onTeamSelect(null);
                setIsOpen(false);
              }}
              className={`w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3 ${
                !selectedTeamId
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-gray-700'
              }`}
            >
              <div className="w-3 h-3 rounded-full bg-gray-400" />
              <div className="flex-1">
                <div className="font-medium text-sm">Personal Tasks</div>
                <div className="text-xs text-gray-500">
                  Your individual tasks
                </div>
              </div>
              {!selectedTeamId && (
                <svg
                  className="w-4 h-4 text-indigo-600"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </button>

            {/* Team Options */}
            {teams === undefined ? (
              <div className="px-4 py-3 text-center text-gray-500">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600 mx-auto"></div>
              </div>
            ) : teams.length === 0 ? (
              <div className="px-4 py-3 text-center text-gray-500 text-sm">
                No teams found
              </div>
            ) : (
              teams.map((team) => (
                <button
                  key={team._id}
                  onClick={() => {
                    onTeamSelect(team._id);
                    setIsOpen(false);
                  }}
                  className={`w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3 ${
                    selectedTeamId === team._id
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-gray-700'
                  }`}
                >
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: team.color || '#3B82F6' }}
                  />
                  <div className="flex-1">
                    <div className="font-medium text-sm">{team.name}</div>
                    <div className="text-xs text-gray-500">
                      {team.memberCount} members • {team.memberRole}
                    </div>
                  </div>
                  {selectedTeamId === team._id && (
                    <svg
                      className="w-4 h-4 text-indigo-600"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              ))
            )}

            {/* Create Team Option */}
            <div className="border-t border-gray-200">
              <button
                onClick={() => {
                  setIsOpen(false);
                  onCreateTeam?.();
                }}
                className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3 text-indigo-600"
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
                    d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                  />
                </svg>
                <span className="font-medium text-sm">Create New Team</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
