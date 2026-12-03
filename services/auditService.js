const { query } = require('../config/db');

const AUDIT_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected'
};

const SENSITIVE_WORDS = [
  '反动', '分裂', '暴力', '恐怖', '赌博', '毒品', '色情', '黄色',
  '诈骗', '假冒', '谣言', '诽谤'
];

const filterSensitiveWords = (text) => {
  if (!text) return text;
  let result = text;
  SENSITIVE_WORDS.forEach(word => {
    const regex = new RegExp(word, 'gi');
    result = result.replace(regex, '*'.repeat(word.length));
  });
  return result;
};

const autoAudit = (title, content) => {
  const issues = [];
  const combinedText = (title || '') + ' ' + (content || '');

  SENSITIVE_WORDS.forEach(word => {
    if (combinedText.toLowerCase().includes(word.toLowerCase())) {
      issues.push(`包含敏感词: ${word}`);
    }
  });

  if (issues.length > 0) {
    return {
      status: AUDIT_STATUS.REJECTED,
      reason: issues.join('; '),
      autoFiltered: true
    };
  }

  return {
    status: AUDIT_STATUS.APPROVED,
    reason: '自动审核通过',
    autoFiltered: false
  };
};

const createAuditRecord = async (noteId, auditorId, status, reason, autoAudit = false) => {
  return await query(
    'INSERT INTO audit_logs (note_id, auditor_id, status, reason, is_auto) VALUES (?, ?, ?, ?, ?)',
    [noteId, auditorId, status, reason, autoAudit ? 1 : 0]
  );
};

const getAuditLogs = async (noteId) => {
  return await query(
    `SELECT al.*, u.username as auditor_name
     FROM audit_logs al
     LEFT JOIN users u ON al.auditor_id = u.id
     WHERE al.note_id = ?
     ORDER BY al.created_at DESC`,
    [noteId]
  );
};

const getPendingNotes = async (page = 1, pageSize = 10) => {
  const offset = (page - 1) * pageSize;
  const notes = await query(
    `SELECT n.*, u.username as author
     FROM notes n
     LEFT JOIN users u ON n.user_id = u.id
     WHERE n.audit_status = 'pending'
     ORDER BY n.created_at ASC
     LIMIT ? OFFSET ?`,
    [pageSize, offset]
  );
  const countResult = await query(
    "SELECT COUNT(*) as total FROM notes WHERE audit_status = 'pending'"
  );
  return {
    list: notes,
    total: countResult[0].total
  };
};

const approveNote = async (noteId, auditorId, reason = '审核通过') => {
  await query(
    "UPDATE notes SET audit_status = 'approved', audit_reason = ?, reviewed_at = NOW(), reviewed_by = ? WHERE id = ?",
    [reason, auditorId, noteId]
  );
  await createAuditRecord(noteId, auditorId, AUDIT_STATUS.APPROVED, reason, false);
};

const rejectNote = async (noteId, auditorId, reason) => {
  await query(
    "UPDATE notes SET audit_status = 'rejected', audit_reason = ?, reviewed_at = NOW(), reviewed_by = ? WHERE id = ?",
    [reason, auditorId, noteId]
  );
  await createAuditRecord(noteId, auditorId, AUDIT_STATUS.REJECTED, reason, false);
};

module.exports = {
  AUDIT_STATUS,
  SENSITIVE_WORDS,
  filterSensitiveWords,
  autoAudit,
  createAuditRecord,
  getAuditLogs,
  getPendingNotes,
  approveNote,
  rejectNote
};
