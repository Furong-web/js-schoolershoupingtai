const { query } = require('../config/db');

const RESOURCE_TYPES = {
  NOTE: 'note',
  COMMENT: 'comment',
  USER: 'user',
  ROLE: 'role',
  SYSTEM: 'system'
};

const ACTIONS = {
  CREATE: 'create',
  READ: 'read',
  UPDATE: 'update',
  DELETE: 'delete',
  PUBLISH: 'publish',
  MANAGE: 'manage'
};

const hasPermission = async (role, resourceType, action) => {
  const sql = `
    SELECT p.id FROM permissions p
    JOIN resources r ON p.resource_id = r.id
    WHERE p.role = ? AND r.type = ? AND p.action = ?
  `;
  const results = await query(sql, [role, resourceType, action]);
  return results.length > 0;
};

const getUserPermissions = async (role) => {
  const sql = `
    SELECT r.type as resource, p.action
    FROM permissions p
    JOIN resources r ON p.resource_id = r.id
    WHERE p.role = ?
  `;
  return await query(sql, [role]);
};

const canAccessResource = async (role, resourceType, action, ownerId = null, userId = null) => {
  const hasPerm = await hasPermission(role, resourceType, action);
  if (!hasPerm) {
    return { allowed: false, reason: '权限不足' };
  }

  if (resourceType === RESOURCE_TYPES.NOTE && ownerId && userId) {
    const notePerms = await hasPermission(role, RESOURCE_TYPES.NOTE, ACTIONS.MANAGE);
    if (ownerId !== userId && !notePerms) {
      return { allowed: false, reason: '只能操作自己的笔记' };
    }
  }

  return { allowed: true };
};

const checkNoteOwner = async (noteId, userId) => {
  const results = await query('SELECT user_id FROM notes WHERE id = ?', [noteId]);
  if (results.length === 0) {
    return { exists: false, isOwner: false };
  }
  return {
    exists: true,
    isOwner: results[0].user_id === userId
  };
};

const getResources = async () => {
  return await query('SELECT * FROM resources ORDER BY type, name');
};

const getRolePermissions = async (role) => {
  const sql = `
    SELECT r.*, p.action as allowed_action
    FROM resources r
    LEFT JOIN permissions p ON r.id = p.resource_id AND p.role = ?
    ORDER BY r.type, r.name
  `;
  return await query(sql, [role]);
};

module.exports = {
  RESOURCE_TYPES,
  ACTIONS,
  hasPermission,
  getUserPermissions,
  canAccessResource,
  checkNoteOwner,
  getResources,
  getRolePermissions
};
