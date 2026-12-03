const mysql = require('mysql2');

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'your_mysql_password',
  database: process.env.DB_NAME || 'note_system',
  waitForConnections: true,
  connectionLimit: 10
};

let pool = null;

const initPool = () => {
  if (!pool) {
    pool = mysql.createPool(DB_CONFIG);
  }
  return pool;
};

const query = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    const poolInstance = initPool();
    poolInstance.query(sql, params, (err, results) => {
      if (err) {
        console.error('SQL Error:', err.message);
        reject(err);
      } else {
        resolve(results);
      }
    });
  });
};

const getConnection = () => {
  return new Promise((resolve, reject) => {
    const poolInstance = initPool();
    poolInstance.getConnection((err, connection) => {
      if (err) reject(err);
      else resolve(connection);
    });
  });
};

const transaction = async (callback) => {
  const connection = await getConnection();
  try {
    await connection.promise().beginTransaction();
    const result = await callback(connection);
    await connection.promise().commit();
    return result;
  } catch (err) {
    await connection.promise().rollback();
    throw err;
  } finally {
    connection.release();
  }
};

initPool();

const migrateContentColumn = async () => {
  try {
    const result = await query("DESCRIBE notes content");
    if (result.length > 0) {
      const currentType = result[0].Type;
      if (currentType === 'text' || currentType === 'tinytext') {
        await query("ALTER TABLE notes MODIFY COLUMN content MEDIUMTEXT");
        console.log('数据库迁移成功: content 字段已更新为 MEDIUMTEXT');
      } else if (currentType === 'mediumtext') {
        console.log('数据库迁移: content 字段已经是 MEDIUMTEXT');
      }
    }
  } catch (err) {
    console.error('数据库迁移失败:', err.message);
  }
};

setTimeout(migrateContentColumn, 1000);

module.exports = {
  query,
  getConnection,
  transaction,
  DB_CONFIG
};
