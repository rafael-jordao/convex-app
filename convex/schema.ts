import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    username: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_clerk_id', ['clerkId'])
    .index('by_email', ['email']),

  teams: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    ownerId: v.id('users'),
    createdAt: v.number(),
    updatedAt: v.number(),
    isActive: v.boolean(),
    color: v.optional(v.string()), // Cor do time para UI
  })
    .index('by_owner', ['ownerId'])
    .index('by_name', ['name'])
    .index('by_active', ['isActive']),

  teamMembers: defineTable({
    teamId: v.id('teams'),
    userId: v.id('users'),
    role: v.union(v.literal('owner'), v.literal('admin'), v.literal('member')),
    joinedAt: v.number(),
    isActive: v.boolean(),
  })
    .index('by_team', ['teamId'])
    .index('by_user', ['userId'])
    .index('by_team_user', ['teamId', 'userId'])
    .index('by_team_active', ['teamId', 'isActive']),

  tasks: defineTable({
    text: v.string(),
    isCompleted: v.boolean(),
    userId: v.optional(v.id('users')), // Criador da task
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
    // Novos campos para funcionalidades avançadas
    priority: v.optional(
      v.union(v.literal('low'), v.literal('medium'), v.literal('high'))
    ),
    category: v.optional(v.string()),
    dueDate: v.optional(v.number()),
    description: v.optional(v.string()),
    // Campos para teams
    teamId: v.optional(v.id('teams')), // Time ao qual a task pertence
    assignedTo: v.optional(v.id('users')), // Usuário responsável
    status: v.optional(
      v.union(
        v.literal('todo'),
        v.literal('in_progress'),
        v.literal('review'),
        v.literal('done')
      )
    ),
  })
    .index('by_user', ['userId'])
    .index('by_category', ['category'])
    .index('by_priority', ['priority'])
    .index('by_due_date', ['dueDate'])
    .index('by_user_category', ['userId', 'category'])
    .index('by_user_priority', ['userId', 'priority'])
    .index('by_team', ['teamId'])
    .index('by_assigned', ['assignedTo'])
    .index('by_team_status', ['teamId', 'status'])
    .index('by_team_assigned', ['teamId', 'assignedTo']),
});
