const noteModel = require('../models/noteModel');
const commentModel = require('../models/commentModel');
const { success, error } = require('../utils/result');
const auditService = require('../services/auditService');

const getNotes = async (req, res) => {
  const { search = '', page = 1, pageSize = 5, sort = 'hot' } = req.query;
  try {
    if (!req.session.user) {
      return res.json(error('请先登录', 401));
    }
    const notes = await noteModel.getNotesByUserId(req.session.user.id, search, page, pageSize, sort);
    const total = await noteModel.getNoteCount(req.session.user.id, search);
    res.json(success({
      list: notes,
      total,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(total / pageSize)
    }));
  } catch (err) {
    console.error(err);
    res.json(error('获取笔记失败: ' + err.message));
  }
};

const getPublicNotes = async (req, res) => {
  const { search = '', page = 1, pageSize = 10, sort = 'hot' } = req.query;
  try {
    const userId = req.session.user ? req.session.user.id : null;
    const notes = await noteModel.getPublicNotes(userId, search, page, pageSize, sort);
    const total = await noteModel.getPublicNoteCount(search);
    res.json(success({
      list: notes,
      total,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(total / pageSize)
    }));
  } catch (err) {
    console.error(err);
    res.json(error('获取公开笔记失败'));
  }
};

const getFavorites = async (req, res) => {
  const { search = '', page = 1, pageSize = 5, sort = 'hot' } = req.query;
  try {
    if (!req.session.user) {
      return res.json(error('请先登录', 401));
    }
    const notes = await noteModel.getFavorites(req.session.user.id, search, page, pageSize, sort);
    const total = await noteModel.getFavoriteCount(req.session.user.id, search);
    res.json(success({
      list: notes,
      total,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(total / pageSize)
    }));
  } catch (err) {
    console.error(err);
    res.json(error('获取收藏笔记失败: ' + err.message));
  }
};

const getHotNotes = async (req, res) => {
  try {
    if (!req.session.user) {
      return res.json(error('请先登录', 401));
    }
    const userHotNotes = await noteModel.getHotNotesByUserId(req.session.user.id, 3);
    const publicHotNotes = await noteModel.getHotPublicNotes(3);
    res.json(success({
      myHotNotes: userHotNotes,
      publicHotNotes: publicHotNotes
    }));
  } catch (err) {
    console.error(err);
    res.json(error('获取热门笔记失败'));
  }
};

const getNote = async (req, res) => {
  try {
    const note = await noteModel.getNoteById(req.params.id, req.session.user.id);
    if (!note) return res.json(error('笔记不存在', 404));
    await noteModel.incrementViewCount(req.params.id);
    note.view_count = (note.view_count || 0) + 1;
    res.json(success(note));
  } catch (err) {
    console.error(err);
    res.json(error('获取笔记失败'));
  }
};

const getPublicNote = async (req, res) => {
  try {
    const note = await noteModel.getPublicNoteById(req.params.id);
    if (!note) return res.json(error('笔记不存在或未公开', 404));

    await noteModel.incrementViewCount(req.params.id);
    note.view_count = (note.view_count || 0) + 1;

    const comments = await commentModel.getCommentsByNoteId(req.params.id);
    const hasLiked = req.session.user ? await commentModel.hasLiked(req.params.id, req.session.user.id) : false;

    res.json(success({ ...note, comments, hasLiked }));
  } catch (err) {
    console.error(err);
    res.json(error('获取笔记失败'));
  }
};

const createNote = async (req, res) => {
  let { title, content, is_public = 0 } = req.body;
  if (!title || !title.trim()) {
    return res.json(error('标题不能为空', 400));
  }

  title = auditService.filterSensitiveWords(title);
  content = auditService.filterSensitiveWords(content || '');

  const auditResult = auditService.autoAudit(title, content);

  if (is_public === 1 && auditResult.status === auditService.AUDIT_STATUS.REJECTED) {
    is_public = 0;
  }

  try {
    const result = await noteModel.createNoteWithAudit(
      title,
      content,
      req.session.user.id,
      is_public,
      auditResult.status,
      auditResult.reason
    );

    await auditService.createAuditRecord(
      result.insertId,
      null,
      auditResult.status,
      auditResult.reason,
      auditResult.autoFiltered
    );

    let message = '创建成功';
    if (auditResult.status === auditService.AUDIT_STATUS.REJECTED) {
      message += ' (笔记包含敏感内容，已自动拦截)';
    } else if (is_public === 1) {
      message += ' (待审核后公开)';
    }

    res.json(success({ id: result.insertId, audit_status: auditResult.status }, message));
  } catch (err) {
    console.error('创建笔记失败:', err);
    res.json(error('创建失败: ' + err.message));
  }
};

const updateNote = async (req, res) => {
  let { title, content, is_public } = req.body;
  if (!title || !title.trim()) {
    return res.json(error('标题不能为空', 400));
  }

  title = auditService.filterSensitiveWords(title);
  content = auditService.filterSensitiveWords(content || '');

  const auditResult = auditService.autoAudit(title, content);

  try {
    const note = await noteModel.getNoteById(req.params.id, req.session.user.id);
    if (!note) return res.json(error('笔记不存在', 404));

    let finalIsPublic = is_public ?? note.is_public;
    if (finalIsPublic === 1 && auditResult.status === auditService.AUDIT_STATUS.REJECTED) {
      finalIsPublic = 0;
    }

    await noteModel.updateNoteWithAudit(
      req.params.id,
      req.session.user.id,
      title.trim(),
      content,
      finalIsPublic,
      auditResult.status,
      auditResult.reason
    );

    let message = '更新成功';
    if (auditResult.status === auditService.AUDIT_STATUS.REJECTED) {
      message += ' (敏感内容已自动过滤，笔记暂时无法公开)';
    }

    res.json(success({ audit_status: auditResult.status }, message));
  } catch (err) {
    console.error(err);
    res.json(error('更新失败'));
  }
};

const deleteNote = async (req, res) => {
  try {
    const note = await noteModel.getNoteById(req.params.id, req.session.user.id);
    if (!note) return res.json(error('笔记不存在', 404));
    await noteModel.deleteNote(req.params.id, req.session.user.id);
    res.json(success(null, '删除成功'));
  } catch (err) {
    console.error(err);
    res.json(error('删除失败'));
  }
};

const addComment = async (req, res) => {
  let { content, parent_id } = req.body;
  if (!content || !content.trim()) {
    return res.json(error('评论内容不能为空', 400));
  }

  content = auditService.filterSensitiveWords(content);

  try {
    const note = await noteModel.getNoteByIdOnly(req.params.id);
    if (!note) return res.json(error('笔记不存在', 404));
    const result = await commentModel.createComment(req.params.id, req.session.user.id, content.trim(), parent_id || null);
    res.json(success({ id: result.insertId }, '评论成功'));
  } catch (err) {
    console.error(err);
    res.json(error('评论失败'));
  }
};

const toggleFavorite = async (req, res) => {
  try {
    const note = await noteModel.getNoteByIdOnly(req.params.id);
    if (!note) return res.json(error('笔记不存在', 404));
    const isFavorited = await noteModel.toggleFavorite(req.params.id, req.session.user.id);
    res.json(success({ is_favorited: isFavorited }, isFavorited ? '已收藏' : '已取消收藏'));
  } catch (err) {
    console.error(err);
    res.json(error('操作失败'));
  }
};

const publishNote = async (req, res) => {
  try {
    const note = await noteModel.getNoteById(req.params.id, req.session.user.id);
    if (!note) return res.json(error('笔记不存在', 404));

    if (note.audit_status === 'rejected') {
      return res.json(error('笔记审核未通过，无法公开', 400));
    }

    const newStatus = note.is_public == 1 ? 0 : 1;

    if (newStatus === 1 && note.audit_status === 'pending') {
      return res.json(error('笔记待审核中，审核通过后可公开', 400));
    }

    await noteModel.updateNoteStatus(req.params.id, newStatus);
    res.json(success({ is_public: newStatus }, newStatus == 1 ? '已发布为公开' : '已设为私有'));
  } catch (err) {
    console.error(err);
    res.json(error('发布失败'));
  }
};

const pinNote = async (req, res) => {
  try {
    const note = await noteModel.getNoteById(req.params.id, req.session.user.id);
    if (!note) return res.json(error('笔记不存在', 404));

    if (req.session.user.role !== 'admin') {
      return res.json(error('只有管理员可以置顶笔记', 403));
    }

    const newPinned = note.is_pinned == 1 ? 0 : 1;
    await noteModel.updateNotePinStatus(req.params.id, newPinned);
    res.json(success({ is_pinned: newPinned }, newPinned == 1 ? '已置顶' : '已取消置顶'));
  } catch (err) {
    console.error(err);
    res.json(error('操作失败'));
  }
};

const getPendingAuditNotes = async (req, res) => {
  try {
    const { page = 1, pageSize = 10 } = req.query;
    const result = await auditService.getPendingNotes(parseInt(page), parseInt(pageSize));
    res.json(success(result));
  } catch (err) {
    console.error(err);
    res.json(error('获取待审核笔记失败'));
  }
};

const approveNote = async (req, res) => {
  try {
    const { reason } = req.body;
    await auditService.approveNote(req.params.id, req.session.user.id, reason || '管理员审核通过');
    res.json(success(null, '审核通过'));
  } catch (err) {
    console.error(err);
    res.json(error('审核失败'));
  }
};

const rejectNote = async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) {
      return res.json(error('请填写拒绝原因', 400));
    }
    await auditService.rejectNote(req.params.id, req.session.user.id, reason);
    res.json(success(null, '已拒绝'));
  } catch (err) {
    console.error(err);
    res.json(error('审核失败'));
  }
};

module.exports = {
  getNotes,
  getPublicNotes,
  getFavorites,
  getHotNotes,
  getNote,
  getPublicNote,
  createNote,
  updateNote,
  deleteNote,
  addComment,
  toggleFavorite,
  publishNote,
  pinNote,
  getPendingAuditNotes,
  approveNote,
  rejectNote
};
