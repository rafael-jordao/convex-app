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

  tasks: defineTable({
    text: v.string(),
    isCompleted: v.boolean(),
    userId: v.optional(v.id('users')),
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
    // Novos campos para funcionalidades avançadas
    priority: v.optional(
      v.union(v.literal('low'), v.literal('medium'), v.literal('high'))
    ),
    category: v.optional(v.string()),
    dueDate: v.optional(v.number()),
    description: v.optional(v.string()),
  })
    .index('by_user', ['userId'])
    .index('by_category', ['category'])
    .index('by_priority', ['priority'])
    .index('by_due_date', ['dueDate'])
    .index('by_user_category', ['userId', 'category'])
    .index('by_user_priority', ['userId', 'priority']),
});
