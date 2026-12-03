const { query } = require('../config/db');

const createComment = async (noteId, userId, content, parentId = null) => {
  return await query(
    'INSERT INTO comments (note_id, user_id, content, parent_id) VALUES (?, ?, ?, ?)',
    [noteId, userId, content, parentId]
  );
};

const getCommentsByNoteId = async (noteId) => {
  return await query(`
    SELECT c.*, u.username as user_name
    FROM comments c
    LEFT JOIN users u ON c.user_id = u.id
    WHERE c.note_id = ?
    ORDER BY c.created_at ASC
  `, [noteId]);
};

const getCommentCount = async (noteId) => {
  const results = await query('SELECT COUNT(*) as count FROM comments WHERE note_id = ?', [noteId]);
  return results[0].count;
};

const deleteComment = async (id, userId) => {
  return await query('DELETE FROM comments WHERE id = ? AND user_id = ?', [id, userId]);
};

const likeNote = async (noteId, userId) => {
  try {
    await query('INSERT INTO likes (note_id, user_id) VALUES (?, ?)', [noteId, userId]);
    await query('UPDATE notes SET like_count = like_count + 1 WHERE id = ?', [noteId]);
    return true;
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return false;
    }
    throw err;
  }
};

const unlikeNote = async (noteId, userId) => {
  const result = await query('DELETE FROM likes WHERE note_id = ? AND user_id = ?', [noteId, userId]);
  if (result.affectedRows > 0) {
    await query('UPDATE notes SET like_count = GREATEST(like_count - 1, 0) WHERE id = ?', [noteId]);
    return true;
  }
  return false;
};

const hasLiked = async (noteId, userId) => {
  const results = await query('SELECT id FROM likes WHERE note_id = ? AND user_id = ?', [noteId, userId]);
  return results.length > 0;
};

const incrementViewCount = async (noteId) => {
  return await query('UPDATE notes SET view_count = view_count + 1 WHERE id = ?', [noteId]);
};

module.exports = { createComment, getCommentsByNoteId, getCommentCount, deleteComment, likeNote, unlikeNote, hasLiked, incrementViewCount };
