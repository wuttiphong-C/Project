const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const pool = require('../config/database');

const router = express.Router();

function getJwtSecret() {
  return process.env.JWT_SECRET || process.env.SESSION_SECRET || 'dev-secret-change-me';
}

function isAlphaNum(value) {
  return /^[A-Za-z0-9]+$/.test(String(value || ''));
}

function resolveMillIdFromName(name) {
  const raw = String(name || '').trim();
  if (!raw) return null;
  const compact = raw.replace(/\s+/g, '');
  const lower = raw.toLowerCase();

  const map = {
    'โรงสีจังหวัลอยกลาง': 1,
    'โรงสีกลาง': 1,
    'centralmill': 1,
    'CentralMill': 1,
    'โรงสีเหนือวิลเลจ': 2,
    'โรงสีเหนือ': 2,
    'northernmill': 2,
    'NorthernMill': 2,
    'โรงสีใต้พรีเมี่ยม': 3,
    'โรงสีใต้': 3,
    'southernmill': 3,
    'SouthernMill': 3,
  };

  if (map[compact] !== undefined) return map[compact];
  if (raw.includes('กลาง') || lower.includes('central')) return 1;
  if (raw.includes('เหนือ') || lower.includes('north')) return 2;
  if (raw.includes('ใต้') || lower.includes('south')) return 3;
  return null;
}

async function ensureMillRow(millName) {
  const guessed = resolveMillIdFromName(millName);
  if (guessed) return guessed;

  // Avoid auto-creating new mills from arbitrary input (it makes owner pages look empty
  // because there are no milling_requests for that new mill yet).
  return null;
}

router.post('/register', async (req, res) => {
  const owner_name = (req.body && req.body.owner_name ? String(req.body.owner_name) : '').trim();
  const username = (req.body && (req.body.username || req.body.mill_name) ? String(req.body.username || req.body.mill_name) : '').trim();
  const mill_name = username; // Stored in DB as owners.mill_name (acts as login username)
  const password = req.body && req.body.password ? String(req.body.password) : '';
  const mill_id_raw = req.body && req.body.mill_id !== undefined ? Number(req.body.mill_id) : null;

  if (!owner_name || !username || !password) {
    return res.status(400).json({ success: false, message: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
  }

  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
  }

  if (!isAlphaNum(username)) {
    return res.status(400).json({ success: false, message: 'username ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษและตัวเลข' });
  }

  if (!isAlphaNum(password)) {
    return res.status(400).json({ success: false, message: 'password ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษและตัวเลข' });
  }

  try {
    // Enforce username uniqueness at app level (DB may still have legacy unique on owner_name)
    {
      const conn = await pool.getConnection();
      try {
        const [rows] = await conn.execute(
          'SELECT owner_id FROM owners WHERE mill_name = ? LIMIT 1',
          [username]
        );
        if (rows && rows[0]) {
          return res.status(409).json({ success: false, message: 'username นี้ถูกใช้แล้ว' });
        }
      } finally {
        conn.release();
      }
    }

    const password_hash = await bcrypt.hash(password, 10);
    let mill_id = null;

    // Preferred: user selects an existing mill_id on the registration form.
    if (Number.isFinite(mill_id_raw) && mill_id_raw > 0) {
      mill_id = Number(mill_id_raw);
    } else {
      // Backward compatible: try to resolve mill by name mapping (older clients)
      mill_id = await ensureMillRow(mill_name);
    }

    if (!Number.isFinite(mill_id) || mill_id <= 0) {
      return res.status(400).json({ success: false, message: 'กรุณาเลือกโรงสีให้ถูกต้อง' });
    }

    // Validate mill exists
    {
      const conn = await pool.getConnection();
      try {
        const [rows] = await conn.execute('SELECT mill_id FROM mills WHERE mill_id = ? LIMIT 1', [mill_id]);
        if (!rows || !rows[0]) {
          return res.status(400).json({ success: false, message: 'ไม่พบโรงสีที่เลือก' });
        }
      } finally {
        conn.release();
      }
    }

    const conn = await pool.getConnection();
    try {
      await conn.execute(
        `INSERT INTO owners (owner_name, mill_name, mill_id, password_hash)
         VALUES (?, ?, ?, ?)` ,
        [owner_name, mill_name, mill_id, password_hash]
      );
    } finally {
      conn.release();
    }

    return res.json({ success: true, message: 'สมัครสมาชิกสำเร็จ' });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') {
      // Legacy schema may still enforce unique on owner_name.
      return res.status(409).json({ success: false, message: 'ข้อมูลซ้ำในระบบ (โปรดลองเปลี่ยนชื่อ หรือ username)' });
    }
    console.error(err);
    return res.status(500).json({ success: false, message: 'สมัครไม่สำเร็จ' });
  }
});

router.post('/login', async (req, res) => {
  const username = (req.body && (req.body.username || req.body.mill_name || req.body.owner_name)
    ? String(req.body.username || req.body.mill_name || req.body.owner_name)
    : '').trim();
  const password = req.body && req.body.password ? String(req.body.password) : '';

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
  }

  if (!isAlphaNum(username)) {
    return res.status(400).json({ success: false, message: 'username ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษและตัวเลข' });
  }

  if (!isAlphaNum(password)) {
    return res.status(400).json({ success: false, message: 'password ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษและตัวเลข' });
  }

  try {
    const conn = await pool.getConnection();
    let owner;
    try {
      // Primary: login by username stored in owners.mill_name
      let rows;
      [rows] = await conn.execute(
        'SELECT owner_id, owner_name, mill_name, mill_id, password_hash FROM owners WHERE mill_name = ? LIMIT 1',
        [username]
      );
      owner = rows && rows[0];

      // Backward compatible: older accounts may have logged in via owner_name
      if (!owner) {
        [rows] = await conn.execute(
          'SELECT owner_id, owner_name, mill_name, mill_id, password_hash FROM owners WHERE owner_name = ? LIMIT 1',
          [username]
        );
        owner = rows && rows[0];
      }
    } finally {
      conn.release();
    }

    if (!owner) {
      return res.status(401).json({ success: false, message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
    }

    const ok = await bcrypt.compare(password, owner.password_hash);
    if (!ok) {
      return res.status(401).json({ success: false, message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
    }

    const token = jwt.sign(
      {
        owner_id: owner.owner_id,
        owner_name: owner.owner_name,
        mill_name: owner.mill_name,
        mill_id: owner.mill_id,
      },
      getJwtSecret(),
      { expiresIn: '1d' }
    );

    return res.json({
      success: true,
      token,
      data: {
        owner_id: owner.owner_id,
        owner_name: owner.owner_name,
        mill_name: owner.mill_name,
        mill_id: owner.mill_id,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(503).json({ success: false, message: 'ระบบฐานข้อมูลไม่พร้อมใช้งาน' });
  }
});

module.exports = router;
