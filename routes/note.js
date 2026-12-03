const express = require('express');
const router = express.Router();
const noteController = require('../controllers/noteController');
const { checkLogin, checkResourcePermission } = require('../utils/auth');
const { RESOURCE_TYPES, ACTIONS } = require('../models/permissionModel');

router.get('/', checkLogin, noteController.getNotes);
router.get('/hot', checkLogin, noteController.getHotNotes);
router.get('/favorites', checkLogin, noteController.getFavorites);
router.get('/public', noteController.getPublicNotes);
router.get('/:id', checkLogin, noteController.getNote);
router.get('/public/:id', noteController.getPublicNote);

router.post('/', checkLogin, noteController.createNote);
router.post('/update/:id', checkLogin, checkResourcePermission(RESOURCE_TYPES.NOTE, ACTIONS.UPDATE), noteController.updateNote);
router.post('/delete/:id', checkLogin, checkResourcePermission(RESOURCE_TYPES.NOTE, ACTIONS.DELETE), noteController.deleteNote);
router.post('/:id/favorite', checkLogin, noteController.toggleFavorite);
router.post('/:id/comment', checkLogin, noteController.addComment);

router.post('/:id/publish', checkLogin, async (req, res, next) => {
  const { checkNotePublishPermission } = require('../utils/auth');
  const middleware = checkNotePublishPermission;
  middleware(req, res, (err) => {
    if (err) return next(err);
    noteController.publishNote(req, res);
  });
});

router.post('/:id/pin', checkLogin, noteController.pinNote);

router.get('/audit/pending', checkLogin, async (req, res, next) => {
  const { checkRole } = require('../utils/auth');
  const middleware = checkRole('admin');
  middleware(req, res, (err) => {
    if (err) return next(err);
    noteController.getPendingAuditNotes(req, res);
  });
});

router.post('/audit/approve/:id', checkLogin, async (req, res, next) => {
  const { checkRole } = require('../utils/auth');
  const middleware = checkRole('admin');
  middleware(req, res, (err) => {
    if (err) return next(err);
    noteController.approveNote(req, res);
  });
});

router.post('/audit/reject/:id', checkLogin, async (req, res, next) => {
  const { checkRole } = require('../utils/auth');
  const middleware = checkRole('admin');
  middleware(req, res, (err) => {
    if (err) return next(err);
    noteController.rejectNote(req, res);
  });
});

module.exports = router;