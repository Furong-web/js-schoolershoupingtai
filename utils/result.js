// 统一接口返回格式
const success = (data, message = '操作成功') => {
  return {
    code: 200,
    message: message,
    data: data
  };
};

const error = (message, code = 500) => {
  return {
    code: code,
    message: message,
    data: null
  };
};

module.exports = { success, error };