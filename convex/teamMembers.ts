import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

// Query para buscar membros de um time
export const getTeamMembers = query({
  args: { teamId: v.id('teams') },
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

    // Verificar se o usuário é membro do time
    const membership = await ctx.db
      .query('teamMembers')
      .withIndex('by_team_user', (q) =>
        q.eq('teamId', args.teamId).eq('userId', user._id)
      )
      .filter((q) => q.eq(q.field('isActive'), true))
      .unique();

    if (!membership) {
      return [];
    }

    // Buscar todos os membros ativos do time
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

    return members.sort((a, b) => {
      // Ordenar: owner -> admin -> member
      const roleOrder = { owner: 0, admin: 1, member: 2 };
      return roleOrder[a.role] - roleOrder[b.role];
    });
  },
});

// Mutation para adicionar membro ao time
export const addTeamMember = mutation({
  args: {
    teamId: v.id('teams'),
    userEmail: v.string(),
    role: v.union(v.literal('admin'), v.literal('member')),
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

    // Buscar usuário por email
    const targetUser = await ctx.db
      .query('users')
      .withIndex('by_email', (q) => q.eq('email', args.userEmail.toLowerCase()))
      .unique();

    if (!targetUser) {
      throw new Error('Usuário não encontrado com este email');
    }

    // Verificar se já é membro
    const existingMembership = await ctx.db
      .query('teamMembers')
      .withIndex('by_team_user', (q) =>
        q.eq('teamId', args.teamId).eq('userId', targetUser._id)
      )
      .filter((q) => q.eq(q.field('isActive'), true))
      .unique();

    if (existingMembership) {
      throw new Error('Usuário já é membro deste time');
    }

    // Adicionar membro
    await ctx.db.insert('teamMembers', {
      teamId: args.teamId,
      userId: targetUser._id,
      role: args.role,
      joinedAt: Date.now(),
      isActive: true,
    });

    return targetUser;
  },
});

// Mutation para remover membro do time
export const removeTeamMember = mutation({
  args: {
    teamId: v.id('teams'),
    userId: v.id('users'),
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

    // Verificar permissões
    const membership = await ctx.db
      .query('teamMembers')
      .withIndex('by_team_user', (q) =>
        q.eq('teamId', args.teamId).eq('userId', user._id)
      )
      .filter((q) => q.eq(q.field('isActive'), true))
      .unique();

    if (!membership) {
      throw new Error('Você não é membro deste time');
    }

    // Buscar membership do usuário a ser removido
    const targetMembership = await ctx.db
      .query('teamMembers')
      .withIndex('by_team_user', (q) =>
        q.eq('teamId', args.teamId).eq('userId', args.userId)
      )
      .filter((q) => q.eq(q.field('isActive'), true))
      .unique();

    if (!targetMembership) {
      throw new Error('Usuário não é membro deste time');
    }

    // Verificar permissões para remoção
    const canRemove =
      membership.role === 'owner' || // Owner pode remover qualquer um
      (membership.role === 'admin' && targetMembership.role === 'member') || // Admin pode remover member
      user._id === args.userId; // Usuário pode sair do time

    if (!canRemove) {
      throw new Error('Permissão insuficiente');
    }

    // Não permitir que o owner se remova se for o último owner
    if (targetMembership.role === 'owner') {
      const ownerCount = await ctx.db
        .query('teamMembers')
        .withIndex('by_team_active', (q) =>
          q.eq('teamId', args.teamId).eq('isActive', true)
        )
        .filter((q) => q.eq(q.field('role'), 'owner'))
        .collect();

      if (ownerCount.length <= 1) {
        throw new Error('Não é possível remover o último owner do time');
      }
    }

    // Remover membro (soft delete)
    await ctx.db.patch(targetMembership._id, { isActive: false });

    return true;
  },
});

// Mutation para alterar role de um membro
export const updateMemberRole = mutation({
  args: {
    teamId: v.id('teams'),
    userId: v.id('users'),
    newRole: v.union(
      v.literal('owner'),
      v.literal('admin'),
      v.literal('member')
    ),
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

    // Verificar permissões (apenas owner)
    const membership = await ctx.db
      .query('teamMembers')
      .withIndex('by_team_user', (q) =>
        q.eq('teamId', args.teamId).eq('userId', user._id)
      )
      .filter((q) => q.eq(q.field('isActive'), true))
      .unique();

    if (!membership || membership.role !== 'owner') {
      throw new Error('Apenas o owner pode alterar roles');
    }

    // Buscar membership do usuário alvo
    const targetMembership = await ctx.db
      .query('teamMembers')
      .withIndex('by_team_user', (q) =>
        q.eq('teamId', args.teamId).eq('userId', args.userId)
      )
      .filter((q) => q.eq(q.field('isActive'), true))
      .unique();

    if (!targetMembership) {
      throw new Error('Usuário não é membro deste time');
    }

    // Não permitir que o owner altere seu próprio role se for o único owner
    if (
      user._id === args.userId &&
      targetMembership.role === 'owner' &&
      args.newRole !== 'owner'
    ) {
      const ownerCount = await ctx.db
        .query('teamMembers')
        .withIndex('by_team_active', (q) =>
          q.eq('teamId', args.teamId).eq('isActive', true)
        )
        .filter((q) => q.eq(q.field('role'), 'owner'))
        .collect();

      if (ownerCount.length <= 1) {
        throw new Error('Não é possível alterar o role do último owner');
      }
    }

    // Atualizar role
    await ctx.db.patch(targetMembership._id, {
      role: args.newRole,
    });

    return true;
  },
});

// Mutation para sair do time
export const leaveTeam = mutation({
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

    // Buscar membership do usuário
    const targetMembership = await ctx.db
      .query('teamMembers')
      .withIndex('by_team_user', (q) =>
        q.eq('teamId', args.teamId).eq('userId', user._id)
      )
      .filter((q) => q.eq(q.field('isActive'), true))
      .unique();

    if (!targetMembership) {
      throw new Error('Você não é membro deste time');
    }

    // Verificar se é o último owner
    if (targetMembership.role === 'owner') {
      const ownerCount = await ctx.db
        .query('teamMembers')
        .withIndex('by_team_active', (q) =>
          q.eq('teamId', args.teamId).eq('isActive', true)
        )
        .filter((q) => q.eq(q.field('role'), 'owner'))
        .collect();

      if (ownerCount.length <= 1) {
        throw new Error('Não é possível sair sendo o último owner do time');
      }
    }

    // Remover membro (soft delete)
    await ctx.db.patch(targetMembership._id, { isActive: false });

    return true;
  },
});
