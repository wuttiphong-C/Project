const express = require('express');

const pool = require('../config/database');
const { optionalOwnerAuth, requireOwnerAuth } = require('../middleware/ownerAuth');

const router = express.Router();

const toInt = (v, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

router.get('/', optionalOwnerAuth, async (req, res) => {
  const limit = Math.min(Math.max(toInt(req.query.limit, 50), 1), 200);
  const offset = Math.max(toInt(req.query.offset, 0), 0);

  const view = (req.query.view ? String(req.query.view) : '').trim().toLowerCase();

  // If authenticated owner, force mill_id to the owner's mill
  const millId = req.owner && req.owner.mill_id ? Number(req.owner.mill_id) : (req.query.mill_id ? Number(req.query.mill_id) : null);

  try {
    const conn = await pool.getConnection();
    try {
      const params = [];
      const conditions = [];

      if (millId) {
        conditions.push('mr.mill_id = ?');
        params.push(millId);
      }

      // Support fixed views used by owner pages
      // - view=check: pending items that still need review
      // - view=results: reviewed/completed items
      if (view === 'check') {
        conditions.push("mr.status <> 'cancelled'");
        conditions.push("mr.review_status = 'pending_review'");
      } else if (view === 'results') {
        conditions.push("mr.status <> 'cancelled'");
        conditions.push("(mr.review_status = 'reviewed' OR mr.status = 'completed')");
      }

      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

      const [rows] = await conn.execute(
        `SELECT
            mr.request_id,
            mr.mill_id,
            m.mill_name,
            m.mill_name_th,
            mr.rice_type,
            mr.customer_name,
            mr.phone,
            mr.address,
            mr.sacks,
            mr.dropoff_date,
            mr.expected_return_date,
            mr.status,
            mr.review_status,
            mr.notes,
            mr.created_at,
            mr.updated_at
         FROM milling_requests mr
         LEFT JOIN mills m ON m.mill_id = mr.mill_id
         ${where}
         ORDER BY mr.created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      return res.json({ success: true, data: rows || [] });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    return res.status(503).json({ success: false, message: 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้' });
  }
});

router.get('/:id', optionalOwnerAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

  try {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.execute(
        `SELECT
            mr.*,
            m.mill_name,
            m.mill_name_th
         FROM milling_requests mr
         LEFT JOIN mills m ON m.mill_id = mr.mill_id
         WHERE mr.request_id = ?
         LIMIT 1`,
        [id]
      );

      const row = rows && rows[0];
      if (!row) return res.status(404).json({ success: false, message: 'ไม่พบข้อมูล' });

      if (req.owner && req.owner.mill_id && Number(row.mill_id) !== Number(req.owner.mill_id)) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }

      return res.json({ success: true, data: row });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    return res.status(503).json({ success: false, message: 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้' });
  }
});

router.post('/', async (req, res) => {
  const body = req.body || {};

  const mill_id = body.mill_id ? Number(body.mill_id) : null;
  const rice_type = (body.rice_type ? String(body.rice_type) : '').trim();
  const customer_name = (body.customer_name ? String(body.customer_name) : '').trim();
  const phone = (body.phone ? String(body.phone) : '').trim();
  const address = (body.address ? String(body.address) : '').trim();
  const sacks = body.sacks !== undefined ? Number(body.sacks) : NaN;
  const dropoff_date = (body.dropoff_date ? String(body.dropoff_date) : '').trim();

  if (!rice_type || !customer_name || !phone || !address || !Number.isFinite(sacks) || sacks <= 0 || !dropoff_date) {
    return res.status(400).json({ success: false, message: 'ข้อมูลไม่ครบถ้วนหรือไม่ถูกต้อง' });
  }

  try {
    const conn = await pool.getConnection();
    try {
      const [result] = await conn.execute(
        `INSERT INTO milling_requests
          (mill_id, rice_type, customer_name, phone, address, sacks, dropoff_date)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [mill_id, rice_type, customer_name, phone, address, sacks, dropoff_date]
      );

      return res.status(201).json({
        success: true,
        message: 'ขอบคุณ! ส่งคำขอสีข้าวสำเร็จ',
        data: { request_id: Number(result.insertId), status: 'pending' },
      });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    return res.status(503).json({ success: false, message: 'ไม่สามารถบันทึกข้อมูลได้' });
  }
});

router.put('/:id', requireOwnerAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

  const payload = req.body || {};
  const allowed = {};
  if (payload.status) allowed.status = String(payload.status);
  if (payload.review_status) allowed.review_status = String(payload.review_status);

  const keys = Object.keys(allowed);
  if (keys.length === 0) return res.status(400).json({ success: false, message: 'ไม่มีข้อมูลให้แก้ไข' });

  try {
    const conn = await pool.getConnection();
    try {
      // Ensure owner can only modify their own mill
      const [rows] = await conn.execute('SELECT mill_id FROM milling_requests WHERE request_id = ? LIMIT 1', [id]);
      const row = rows && rows[0];
      if (!row) return res.status(404).json({ success: false, message: 'ไม่พบข้อมูล' });
      if (Number(row.mill_id) !== Number(req.owner.mill_id)) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }

      const sets = keys.map((k) => `${k} = ?`).join(', ');
      const values = keys.map((k) => allowed[k]);

      await conn.execute(
        `UPDATE milling_requests SET ${sets} WHERE request_id = ?`,
        [...values, id]
      );

      const [updatedRows] = await conn.execute(
        'SELECT * FROM milling_requests WHERE request_id = ? LIMIT 1',
        [id]
      );

      return res.json({ success: true, data: updatedRows && updatedRows[0] });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    return res.status(503).json({ success: false, message: 'อัปเดตไม่สำเร็จ' });
  }
});

router.delete('/:id', requireOwnerAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

  try {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.execute('SELECT mill_id FROM milling_requests WHERE request_id = ? LIMIT 1', [id]);
      const row = rows && rows[0];
      if (!row) return res.status(404).json({ success: false, message: 'ไม่พบข้อมูล' });
      if (Number(row.mill_id) !== Number(req.owner.mill_id)) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }

      await conn.execute('DELETE FROM milling_requests WHERE request_id = ?', [id]);
      return res.json({ success: true });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    return res.status(503).json({ success: false, message: 'ลบไม่สำเร็จ' });
  }
});

module.exports = router;
