import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

// Query para buscar todas as tasks do usuário autenticado com filtros
export const get = query({
  args: {
    search: v.optional(v.string()),
    category: v.optional(v.string()),
    priority: v.optional(
      v.union(v.literal('low'), v.literal('medium'), v.literal('high'))
    ),
    completed: v.optional(v.boolean()),
    teamId: v.optional(v.id('teams')), // Filtrar por time
    assignedTo: v.optional(v.id('users')), // Filtrar por responsável
  },
  handler: async (ctx, args) => {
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

    let tasks;

    if (args.teamId) {
      // Verificar se o usuário é membro do time
      const membership = await ctx.db
        .query('teamMembers')
        .withIndex('by_team_user', (q) =>
          q.eq('teamId', args.teamId!).eq('userId', user._id)
        )
        .filter((q) => q.eq(q.field('isActive'), true))
        .unique();

      if (!membership) {
        return [];
      }

      // Buscar tasks do time
      tasks = await ctx.db
        .query('tasks')
        .withIndex('by_team', (q) => q.eq('teamId', args.teamId!))
        .order('desc')
        .collect();
    } else {
      // Buscar tasks pessoais do usuário
      tasks = await ctx.db
        .query('tasks')
        .withIndex('by_user', (q) => q.eq('userId', user._id))
        .filter((q) => q.eq(q.field('teamId'), undefined))
        .order('desc')
        .collect();
    }

    // Aplicar filtros
    if (args.search) {
      const searchTerm = args.search.toLowerCase();
      tasks = tasks.filter(
        (task) =>
          task.text.toLowerCase().includes(searchTerm) ||
          (task.description &&
            task.description.toLowerCase().includes(searchTerm))
      );
    }

    if (args.category) {
      tasks = tasks.filter((task) => task.category === args.category);
    }

    if (args.priority) {
      tasks = tasks.filter((task) => task.priority === args.priority);
    }

    if (args.completed !== undefined) {
      tasks = tasks.filter((task) => task.isCompleted === args.completed);
    }

    if (args.assignedTo) {
      tasks = tasks.filter((task) => task.assignedTo === args.assignedTo);
    }

    // Adicionar informações do usuário responsável para tasks de time
    if (args.teamId) {
      const tasksWithAssignee = await Promise.all(
        tasks.map(async (task) => {
          let assignee = null;
          if (task.assignedTo) {
            assignee = await ctx.db.get(task.assignedTo);
          }
          return {
            ...task,
            assignee,
          };
        })
      );
      return tasksWithAssignee;
    }

    return tasks;
  },
});

// Query para buscar tasks por categoria
export const getByCategory = query({
  args: { category: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return [];
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user) {
      return [];
    }

    return await ctx.db
      .query('tasks')
      .withIndex('by_category', (q) => q.eq('category', args.category))
      .filter((q) => q.eq(q.field('userId'), user._id))
      .order('desc')
      .collect();
  },
});

// Query para buscar tasks por prioridade
export const getByPriority = query({
  args: {
    priority: v.union(v.literal('low'), v.literal('medium'), v.literal('high')),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return [];
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user) {
      return [];
    }

    return await ctx.db
      .query('tasks')
      .withIndex('by_priority', (q) => q.eq('priority', args.priority))
      .filter((q) => q.eq(q.field('userId'), user._id))
      .order('desc')
      .collect();
  },
});

// Query para buscar tasks que vencem em breve
export const getUpcoming = query({
  args: { days: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return [];
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user) {
      return [];
    }

    const daysAhead = args.days || 7;
    const now = Date.now();
    const futureDate = now + daysAhead * 24 * 60 * 60 * 1000;

    const tasks = await ctx.db
      .query('tasks')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .collect();

    return tasks
      .filter(
        (task) =>
          task.dueDate &&
          task.dueDate >= now &&
          task.dueDate <= futureDate &&
          !task.isCompleted
      )
      .sort((a, b) => (a.dueDate || 0) - (b.dueDate || 0));
  },
});

// Query para buscar todas as categorias do usuário
export const getCategories = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return [];
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user) {
      return [];
    }

    const tasks = await ctx.db
      .query('tasks')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .collect();

    const categories = new Set<string>();
    tasks.forEach((task) => {
      if (task.category) {
        categories.add(task.category);
      }
    });

    return Array.from(categories).sort();
  },
});

// Mutation para criar uma nova task
export const create = mutation({
  args: {
    text: v.string(),
    category: v.optional(v.string()),
    priority: v.optional(
      v.union(v.literal('low'), v.literal('medium'), v.literal('high'))
    ),
    description: v.optional(v.string()),
    dueDate: v.optional(v.number()),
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
  },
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

    // Se for task de time, verificar permissões
    if (args.teamId) {
      const membership = await ctx.db
        .query('teamMembers')
        .withIndex('by_team_user', (q) =>
          q.eq('teamId', args.teamId!).eq('userId', user._id)
        )
        .filter((q) => q.eq(q.field('isActive'), true))
        .unique();

      if (!membership) {
        throw new Error('Você não é membro deste time');
      }

      // Se foi atribuída a alguém, verificar se é membro do time
      if (args.assignedTo) {
        const assigneeMembership = await ctx.db
          .query('teamMembers')
          .withIndex('by_team_user', (q) =>
            q.eq('teamId', args.teamId!).eq('userId', args.assignedTo!)
          )
          .filter((q) => q.eq(q.field('isActive'), true))
          .unique();

        if (!assigneeMembership) {
          throw new Error('Usuário atribuído não é membro do time');
        }
      }
    }

    const now = Date.now();
    return await ctx.db.insert('tasks', {
      text: args.text,
      isCompleted: false,
      userId: user._id,
      createdAt: now,
      updatedAt: now,
      priority: args.priority || 'medium',
      category: args.category || 'Geral',
      description: args.description,
      dueDate: args.dueDate,
      teamId: args.teamId,
      assignedTo: args.assignedTo,
      status: args.status || 'todo',
    });
  },
});

// Mutation para atualizar uma task
export const update = mutation({
  args: {
    id: v.id('tasks'),
    text: v.optional(v.string()),
    isCompleted: v.optional(v.boolean()),
    category: v.optional(v.string()),
    priority: v.optional(
      v.union(v.literal('low'), v.literal('medium'), v.literal('high'))
    ),
    description: v.optional(v.string()),
    dueDate: v.optional(v.number()),
    assignedTo: v.optional(v.id('users')),
    status: v.optional(
      v.union(
        v.literal('todo'),
        v.literal('in_progress'),
        v.literal('review'),
        v.literal('done')
      )
    ),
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

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user) {
      throw new Error('Usuário não encontrado');
    }

    // Verificar permissões
    let canEdit = false;

    if (task.teamId) {
      // Task de time - verificar se é membro
      const membership = await ctx.db
        .query('teamMembers')
        .withIndex('by_team_user', (q) =>
          q.eq('teamId', task.teamId!).eq('userId', user._id)
        )
        .filter((q) => q.eq(q.field('isActive'), true))
        .unique();

      if (membership) {
        canEdit = true;

        // Se tentando atribuir a alguém, verificar se é membro
        if (args.assignedTo) {
          const assigneeMembership = await ctx.db
            .query('teamMembers')
            .withIndex('by_team_user', (q) =>
              q.eq('teamId', task.teamId!).eq('userId', args.assignedTo!)
            )
            .filter((q) => q.eq(q.field('isActive'), true))
            .unique();

          if (!assigneeMembership) {
            throw new Error('Usuário atribuído não é membro do time');
          }
        }
      }
    } else {
      // Task pessoal - apenas o criador pode editar
      canEdit = task.userId === user._id;
    }

    if (!canEdit) {
      throw new Error('Não autorizado');
    }

    const updateData: any = {
      updatedAt: Date.now(),
    };

    if (args.text !== undefined) updateData.text = args.text;
    if (args.isCompleted !== undefined)
      updateData.isCompleted = args.isCompleted;
    if (args.category !== undefined) updateData.category = args.category;
    if (args.priority !== undefined) updateData.priority = args.priority;
    if (args.description !== undefined)
      updateData.description = args.description;
    if (args.dueDate !== undefined) updateData.dueDate = args.dueDate;
    if (args.assignedTo !== undefined) updateData.assignedTo = args.assignedTo;
    if (args.status !== undefined) updateData.status = args.status;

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
