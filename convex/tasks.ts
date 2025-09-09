import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

// Query para buscar todas as tasks do usuário autenticado
export const get = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return [];
    }

    // Buscar o usuário no banco de dados
    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user) {
      return [];
    }

    return await ctx.db
      .query('tasks')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .order('desc')
      .collect();
  },
});

// Mutation para criar uma nova task
export const create = mutation({
  args: { text: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Não autorizado');
    }

    // Buscar o usuário no banco de dados
    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user) {
      throw new Error('Usuário não encontrado');
    }

    return await ctx.db.insert('tasks', {
      text: args.text,
      isCompleted: false,
      userId: user._id,
      createdAt: Date.now(),
    });
  },
});

// Mutation para atualizar uma task
export const update = mutation({
  args: {
    id: v.id('tasks'),
    text: v.optional(v.string()),
    isCompleted: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Não autorizado');
    }

    const task = await ctx.db.get(args.id);
    if (!task) {
      throw new Error('Task não encontrada');
    }

    // Verificar se a task pertence ao usuário
    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user || task.userId !== user._id) {
      throw new Error('Não autorizado');
    }

    const updateData: any = {};
    if (args.text !== undefined) updateData.text = args.text;
    if (args.isCompleted !== undefined)
      updateData.isCompleted = args.isCompleted;

    return await ctx.db.patch(args.id, updateData);
  },
});

// Mutation para deletar uma task
export const remove = mutation({
  args: { id: v.id('tasks') },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Não autorizado');
    }

    const task = await ctx.db.get(args.id);
    if (!task) {
      throw new Error('Task não encontrada');
    }

    // Verificar se a task pertence ao usuário
    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user || task.userId !== user._id) {
      throw new Error('Não autorizado');
    }

    return await ctx.db.delete(args.id);
  },
});
