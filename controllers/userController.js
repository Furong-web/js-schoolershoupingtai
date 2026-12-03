const userModel = require('../models/userModel');
const { success, error } = require('../utils/result');
const { generateToken } = require('../utils/token');

const register = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.json(error('用户名和密码不能为空', 400));
  }
  if (username.length < 3) {
    return res.json(error('用户名至少3位', 400));
  }
  if (password.length < 6) {
    return res.json(error('密码至少6位', 400));
  }

  try {
    const existing = await userModel.findUserByUsername(username);
    if (existing) {
      return res.json(error('用户名已存在', 400));
    }
    await userModel.createUser(username, password);
    res.json(success(null, '注册成功'));
  } catch (err) {
    console.error(err);
    res.json(error('注册失败'));
  }
};

const login = async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await userModel.findUserByUsername(username);
    if (!user || !userModel.verifyPassword(password, user.password)) {
      return res.json(error('用户名或密码错误', 401));
    }
    const token = generateToken({
      id: user.id,
      username: user.username,
      role: user.role
    });
    req.session.user = {
      id: user.id,
      username: user.username,
      avatar: user.avatar,
      signature: user.signature,
      role: user.role
    };
    res.json(success({
      username: user.username,
      role: user.role,
      token: token
    }, '登录成功'));
  } catch (err) {
    console.error(err);
    res.json(error('登录失败'));
  }
};

const logout = (req, res) => {
  req.session.destroy();
  res.json(success(null, '退出成功'));
};

const getCurrentUser = (req, res) => {
  if (req.session.user) {
    res.json(success(req.session.user));
  } else {
    res.json(error('未登录', 401));
  }
};

const updateAvatar = async (req, res) => {
  try {
    let avatar;

    if (req.file) {
      avatar = '/' + req.file.path.replace(/\\/g, '/');
    } else if (req.body && req.body.avatar) {
      avatar = req.body.avatar;
    } else {
      return res.json(error('头像不能为空', 400));
    }

    await userModel.updateAvatar(req.session.user.id, avatar);
    req.session.user.avatar = avatar;
    res.json(success({ avatar }, '头像更新成功'));
  } catch (err) {
    console.error(err);
    res.json(error('头像更新失败: ' + err.message));
  }
};

const updateUserInfo = async (req, res) => {
  const { username, signature } = req.body;
  if (!username) {
    return res.json(error('用户名不能为空', 400));
  }
  if (username.length < 3) {
    return res.json(error('用户名至少3位', 400));
  }
  if (signature && signature.length > 100) {
    return res.json(error('签名最多100字', 400));
  }
  try {
    const existing = await userModel.findUserByUsername(username);
    if (existing && existing.id !== req.session.user.id) {
      return res.json(error('用户名已存在', 400));
    }
    await userModel.updateUserInfo(req.session.user.id, username, signature || '');
    req.session.user.username = username;
    req.session.user.signature = signature || '';
    res.json(success({ username, signature: signature || '' }, '个人信息更新成功'));
  } catch (err) {
    console.error(err);
    res.json(error('更新失败'));
  }
};

const getUserInfo = async (req, res) => {
  try {
    const user = await userModel.findUserById(req.session.user.id);
    if (user) {
      res.json(success({
        id: user.id,
        username: user.username,
        avatar: user.avatar,
        signature: user.signature,
        role: user.role
      }));
    } else {
      res.json(error('用户不存在', 404));
    }
  } catch (err) {
    console.error(err);
    res.json(error('获取用户信息失败'));
  }
};

const updateUserRole = async (req, res) => {
  const { userId, role } = req.body;
  if (!userId || !role) {
    return res.json(error('参数不完整', 400));
  }
  if (!Object.values(userModel.ROLES).includes(role)) {
    return res.json(error('无效的角色', 400));
  }
  try {
    await userModel.updateUserRole(userId, role);
    res.json(success({ role }, '角色更新成功'));
  } catch (err) {
    console.error(err);
    res.json(error('角色更新失败'));
  }
};

const getAllUsers = async (req, res) => {
  try {
    const { query } = require('../db');
    const results = await query('SELECT id, username, avatar, signature, role, created_at FROM users ORDER BY created_at DESC');
    res.json(success(results));
  } catch (err) {
    console.error(err);
    res.json(error('获取用户列表失败'));
  }
};

module.exports = {
  register,
  login,
  logout,
  getCurrentUser,
  updateAvatar,
  updateUserInfo,
  getUserInfo,
  updateUserRole,
  getAllUsers
};
