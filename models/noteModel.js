const { query } = require('../config/db');

const createNote = async (title, content, userId, isPublic = 0) => {
  return await query('INSERT INTO notes (title, content, user_id, is_public) VALUES (?, ?, ?, ?)', [title, content, userId, isPublic]);
};

const createNoteWithAudit = async (title, content, userId, isPublic = 0, auditStatus = 'pending', auditReason = '') => {
  return await query(
    'INSERT INTO notes (title, content, user_id, is_public, audit_status, audit_reason) VALUES (?, ?, ?, ?, ?, ?)',
    [title, content, userId, isPublic, auditStatus, auditReason]
  );
};

const getNotesByUserId = async (userId, search = '', page = 1, pageSize = 10, sort = 'hot') => {
  let sql = `SELECT n.*,
    (SELECT COUNT(*) FROM favorites f WHERE f.note_id = n.id AND f.user_id = ?) as is_favorited
    FROM notes n WHERE n.user_id = ?`;
  let params = [userId, userId];

  if (search) {
    sql += ' AND (n.title LIKE ? OR n.content LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  let orderBy = 'n.is_pinned DESC, n.view_count DESC, n.updated_at DESC';
  if (sort === 'updated') {
    orderBy = 'n.is_pinned DESC, n.updated_at DESC, n.view_count DESC';
  } else if (sort === 'views') {
    orderBy = 'n.is_pinned DESC, n.view_count DESC, n.updated_at DESC';
  }

  sql += ` ORDER BY ${orderBy} LIMIT ? OFFSET ?`;
  params.push(parseInt(pageSize), (parseInt(page) - 1) * parseInt(pageSize));

  return await query(sql, params);
};

const getPublicNotes = async (userId, search = '', page = 1, pageSize = 10, sort = 'hot') => {
  let sql = `SELECT n.*, u.username as author, u.avatar as author_avatar,
    (SELECT COUNT(*) FROM likes l WHERE l.note_id = n.id) as like_count,
    (SELECT COUNT(*) FROM favorites f WHERE f.note_id = n.id AND f.user_id = ?) as is_favorited
    FROM notes n LEFT JOIN users u ON n.user_id = u.id WHERE n.is_public = 1 AND n.audit_status = 'approved'`;
  let params = [userId];

  if (search) {
    sql += ' AND (n.title LIKE ? OR n.content LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  let orderBy = 'n.is_pinned DESC, n.view_count DESC, n.updated_at DESC';
  if (sort === 'updated') {
    orderBy = 'n.is_pinned DESC, n.updated_at DESC, n.view_count DESC';
  } else if (sort === 'views') {
    orderBy = 'n.is_pinned DESC, n.view_count DESC, n.updated_at DESC';
  }

  sql += ` ORDER BY ${orderBy} LIMIT ? OFFSET ?`;
  params.push(parseInt(pageSize), (parseInt(page) - 1) * parseInt(pageSize));

  return await query(sql, params);
};

const getPublicNoteCount = async (search = '') => {
  let sql = "SELECT COUNT(*) as count FROM notes WHERE is_public = 1 AND audit_status = 'approved'";
  let params = [];

  if (search) {
    sql += ' AND (title LIKE ? OR content LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  const results = await query(sql, params);
  return results[0].count;
};

const getHotNotesByUserId = async (userId, limit = 3) => {
  let sql = `SELECT n.*,
    (SELECT COUNT(*) FROM favorites f WHERE f.note_id = n.id AND f.user_id = ?) as is_favorited
    FROM notes n WHERE n.user_id = ? AND n.view_count > 0
    ORDER BY n.view_count DESC LIMIT ?`;
  return await query(sql, [userId, userId, parseInt(limit)]);
};

const getHotPublicNotes = async (limit = 3) => {
  let sql = `SELECT n.*, u.username as author, u.avatar as author_avatar,
    (SELECT COUNT(*) FROM likes l WHERE l.note_id = n.id) as like_count
    FROM notes n LEFT JOIN users u ON n.user_id = u.id
    WHERE n.is_public = 1 AND n.audit_status = 'approved' AND n.view_count > 0
    ORDER BY n.view_count DESC LIMIT ?`;
  return await query(sql, [parseInt(limit)]);
};

const getNoteCount = async (userId, search = '') => {
  let sql = 'SELECT COUNT(*) as count FROM notes WHERE user_id = ?';
  let params = [userId];

  if (search) {
    sql += ' AND (title LIKE ? OR content LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  const results = await query(sql, params);
  return results[0].count;
};

const getNoteById = async (id, userId) => {
  const results = await query('SELECT * FROM notes WHERE id = ? AND user_id = ?', [id, userId]);
  return results[0];
};

const getNoteByIdOnly = async (id) => {
  const results = await query('SELECT * FROM notes WHERE id = ?', [id]);
  return results[0];
};

const getPublicNoteById = async (id) => {
  const results = await query("SELECT n.*, u.username as author FROM notes n LEFT JOIN users u ON n.user_id = u.id WHERE n.id = ? AND n.is_public = 1 AND n.audit_status = 'approved'", [id]);
  return results[0];
};

const updateNote = async (id, userId, title, content, isPublic) => {
  return await query('UPDATE notes SET title = ?, content = ?, is_public = ? WHERE id = ? AND user_id = ?', [title, content, isPublic, id, userId]);
};

const updateNoteWithAudit = async (id, userId, title, content, isPublic, auditStatus, auditReason) => {
  return await query(
    'UPDATE notes SET title = ?, content = ?, is_public = ?, audit_status = ?, audit_reason = ? WHERE id = ? AND user_id = ?',
    [title, content, isPublic, auditStatus, auditReason, id, userId]
  );
};

const deleteNote = async (id, userId) => {
  return await query('DELETE FROM notes WHERE id = ? AND user_id = ?', [id, userId]);
};

const updateNoteStatus = async (id, isPublic) => {
  return await query('UPDATE notes SET is_public = ? WHERE id = ?', [isPublic, id]);
};

const updateNotePinStatus = async (id, isPinned) => {
  return await query('UPDATE notes SET is_pinned = ? WHERE id = ?', [isPinned, id]);
};

const incrementViewCount = async (id) => {
  return await query('UPDATE notes SET view_count = view_count + 1 WHERE id = ?', [id]);
};

const toggleFavorite = async (noteId, userId) => {
  const existing = await query('SELECT id FROM favorites WHERE note_id = ? AND user_id = ?', [noteId, userId]);
  if (existing.length > 0) {
    await query('DELETE FROM favorites WHERE note_id = ? AND user_id = ?', [noteId, userId]);
    return false;
  } else {
    await query('INSERT INTO favorites (note_id, user_id) VALUES (?, ?)', [noteId, userId]);
    return true;
  }
};

const getFavorites = async (userId, search = '', page = 1, pageSize = 10, sort = 'hot') => {
  let sql = `SELECT n.*, f.created_at as favorited_at,
    (SELECT COUNT(*) FROM favorites f2 WHERE f2.note_id = n.id AND f2.user_id = ?) as is_favorited
    FROM favorites f
    JOIN notes n ON f.note_id = n.id
    WHERE f.user_id = ?`;
  let params = [userId, userId];

  if (search) {
    sql += ' AND (n.title LIKE ? OR n.content LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  let orderBy = 'n.is_pinned DESC, n.view_count DESC, f.created_at DESC';
  if (sort === 'updated') {
    orderBy = 'n.is_pinned DESC, n.updated_at DESC, f.created_at DESC';
  } else if (sort === 'views') {
    orderBy = 'n.is_pinned DESC, n.view_count DESC, f.created_at DESC';
  }

  sql += ` ORDER BY ${orderBy} LIMIT ? OFFSET ?`;
  params.push(parseInt(pageSize), (parseInt(page) - 1) * parseInt(pageSize));

  return await query(sql, params);
};

const getFavoriteCount = async (userId, search = '') => {
  let sql = `SELECT COUNT(*) as total FROM favorites f JOIN notes n ON f.note_id = n.id WHERE f.user_id = ?`;
  let params = [userId];

  if (search) {
    sql += ' AND (n.title LIKE ? OR n.content LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  const result = await query(sql, params);
  return result[0].total;
};

module.exports = {
  createNote,
  createNoteWithAudit,
  getNotesByUserId,
  getNoteCount,
  getNoteById,
  getNoteByIdOnly,
  getHotNotesByUserId,
  getHotPublicNotes,
  updateNote,
  updateNoteWithAudit,
  deleteNote,
  updateNoteStatus,
  updateNotePinStatus,
  getPublicNotes,
  getPublicNoteCount,
  getPublicNoteById,
  toggleFavorite,
  incrementViewCount,
  getFavorites,
  getFavoriteCount
};
