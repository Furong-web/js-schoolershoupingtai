const { query } = require('../config/db');
const bcrypt = require('bcryptjs');

const ROLES = {
  ADMIN: 'admin',
  SALES: 'sales',
  USER: 'user'
};

const ROLE_PERMISSIONS = {
  admin: ['*'],
  sales: ['note:read', 'note:create', 'note:update', 'note:delete', 'note:publish', 'comment:read', 'comment:create'],
  user: ['note:read', 'note:create', 'note:update', 'note:delete']
};

const createUser = async (username, password, role = ROLES.USER) => {
  const hashedPassword = bcrypt.hashSync(password, 10);
  return await query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, hashedPassword, role]);
};

const findUserByUsername = async (username) => {
  const results = await query('SELECT * FROM users WHERE username = ?', [username]);
  return results[0];
};

const findUserById = async (id) => {
  const results = await query('SELECT id, username, avatar, signature, role, created_at FROM users WHERE id = ?', [id]);
  return results[0];
};

const updateAvatar = async (id, avatar) => {
  return await query('UPDATE users SET avatar = ? WHERE id = ?', [avatar, id]);
};

const updateUserInfo = async (id, username, signature) => {
  if (signature !== undefined) {
    return await query('UPDATE users SET username = ?, signature = ? WHERE id = ?', [username, signature, id]);
  }
  return await query('UPDATE users SET username = ? WHERE id = ?', [username, id]);
};

const updateUserSignature = async (id, signature) => {
  return await query('UPDATE users SET signature = ? WHERE id = ?', [signature, id]);
};

const updateUserRole = async (id, role) => {
  return await query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
};

const verifyPassword = (inputPassword, hashedPassword) => {
  return bcrypt.compareSync(inputPassword, hashedPassword);
};

const hasPermission = (userRole, requiredPermission) => {
  const permissions = ROLE_PERMISSIONS[userRole] || [];
  return permissions.includes('*') || permissions.includes(requiredPermission);
};

module.exports = {
  ROLES,
  ROLE_PERMISSIONS,
  createUser,
  findUserByUsername,
  findUserById,
  updateAvatar,
  updateUserInfo,
  updateUserSignature,
  updateUserRole,
  verifyPassword,
  hasPermission
};
