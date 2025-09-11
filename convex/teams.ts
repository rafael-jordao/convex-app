import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

// Query para buscar times do usuário
export const getUserTeams = query({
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

    // Buscar memberships do usuário
    const memberships = await ctx.db
      .query('teamMembers')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .filter((q) => q.eq(q.field('isActive'), true))
      .collect();

    // Buscar dados dos times
    const teams = await Promise.all(
      memberships.map(async (membership) => {
        const team = await ctx.db.get(membership.teamId);
        if (!team || !team.isActive) return null;

        return {
          ...team,
          memberRole: membership.role,
          memberCount: await ctx.db
            .query('teamMembers')
            .withIndex('by_team_active', (q) =>
              q.eq('teamId', team._id).eq('isActive', true)
            )
            .collect()
            .then((members) => members.length),
        };
      })
    );

    return teams.filter((team) => team !== null);
  },
});

// Query para buscar detalhes de um time específico
export const getTeamDetails = query({
  args: { teamId: v.id('teams') },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Não autorizado');
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user) {
      throw new Error('Usuário não encontrado');
    }

    // Verificar se o usuário é membro do time
    const membership = await ctx.db
      .query('teamMembers')
      .withIndex('by_team_user', (q) =>
        q.eq('teamId', args.teamId).eq('userId', user._id)
      )
      .filter((q) => q.eq(q.field('isActive'), true))
      .unique();

    if (!membership) {
      throw new Error('Acesso negado');
    }

    const team = await ctx.db.get(args.teamId);
    if (!team || !team.isActive) {
      throw new Error('Time não encontrado');
    }

    // Buscar membros do time
    const teamMemberships = await ctx.db
      .query('teamMembers')
      .withIndex('by_team_active', (q) =>
        q.eq('teamId', args.teamId).eq('isActive', true)
      )
      .collect();

    const members = await Promise.all(
      teamMemberships.map(async (membership) => {
        const memberUser = await ctx.db.get(membership.userId);
        return {
          ...membership,
          user: memberUser,
        };
      })
    );

    return {
      ...team,
      members,
      userRole: membership.role,
    };
  },
});

// Mutation para criar um novo time
export const createTeam = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    color: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Não autorizado');
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user) {
      throw new Error('Usuário não encontrado');
    }

    // Verificar se já existe um time com o mesmo nome
    const existingTeam = await ctx.db
      .query('teams')
      .withIndex('by_name', (q) => q.eq('name', args.name.trim()))
      .filter((q) => q.eq(q.field('isActive'), true))
      .unique();

    if (existingTeam) {
      throw new Error('Já existe um time com este nome');
    }

    const now = Date.now();

    // Criar o time
    const teamId = await ctx.db.insert('teams', {
      name: args.name.trim(),
      description: args.description?.trim(),
      ownerId: user._id,
      createdAt: now,
      updatedAt: now,
      isActive: true,
      color: args.color || '#3B82F6', // Azul por padrão
    });

    // Adicionar o criador como owner
    await ctx.db.insert('teamMembers', {
      teamId,
      userId: user._id,
      role: 'owner',
      joinedAt: now,
      isActive: true,
    });

    return teamId;
  },
});

// Mutation para atualizar um time
export const updateTeam = mutation({
  args: {
    teamId: v.id('teams'),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    color: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Não autorizado');
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user) {
      throw new Error('Usuário não encontrado');
    }

    // Verificar permissões (owner ou admin)
    const membership = await ctx.db
      .query('teamMembers')
      .withIndex('by_team_user', (q) =>
        q.eq('teamId', args.teamId).eq('userId', user._id)
      )
      .filter((q) => q.eq(q.field('isActive'), true))
      .unique();

    if (
      !membership ||
      (membership.role !== 'owner' && membership.role !== 'admin')
    ) {
      throw new Error('Permissão insuficiente');
    }

    const team = await ctx.db.get(args.teamId);
    if (!team || !team.isActive) {
      throw new Error('Time não encontrado');
    }

    const updateData: any = {
      updatedAt: Date.now(),
    };

    if (args.name !== undefined) {
      updateData.name = args.name.trim();
    }
    if (args.description !== undefined) {
      updateData.description = args.description?.trim();
    }
    if (args.color !== undefined) {
      updateData.color = args.color;
    }

    return await ctx.db.patch(args.teamId, updateData);
  },
});

// Mutation para deletar um time (apenas owner)
export const deleteTeam = mutation({
  args: { teamId: v.id('teams') },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Não autorizado');
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();

    if (!user) {
      throw new Error('Usuário não encontrado');
    }

    const team = await ctx.db.get(args.teamId);
    if (!team || !team.isActive) {
      throw new Error('Time não encontrado');
    }

    // Apenas o owner pode deletar
    if (team.ownerId !== user._id) {
      throw new Error('Apenas o owner pode deletar o time');
    }

    // Soft delete - marcar como inativo
    await ctx.db.patch(args.teamId, {
      isActive: false,
      updatedAt: Date.now(),
    });

    // Marcar todas as memberships como inativas
    const memberships = await ctx.db
      .query('teamMembers')
      .withIndex('by_team', (q) => q.eq('teamId', args.teamId))
      .collect();

    await Promise.all(
      memberships.map((membership) =>
        ctx.db.patch(membership._id, { isActive: false })
      )
    );

    return true;
  },
});
