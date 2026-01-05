import express, { Request, Response } from 'express';
import { pool } from '../config/database';

const router = express.Router();

// GET all settings
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT key, value FROM settings');
    const settings: Record<string, string> = {};
    result.rows.forEach((row) => {
      settings[row.key] = row.value;
    });
    res.json(settings);
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ error: 'Error fetching settings' });
  }
});

// GET setting by key
router.get('/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const result = await pool.query(
      'SELECT value FROM settings WHERE key = $1',
      [key]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Setting not found' });
    }

    res.json({ key, value: result.rows[0].value });
  } catch (error) {
    console.error('Error fetching setting:', error);
    res.status(500).json({ error: 'Error fetching setting' });
  }
});

// POST/PUT update or create setting
router.post('/', async (req: Request, res: Response) => {
  try {
    const { key, value } = req.body;

    if (!key) {
      return res.status(400).json({ error: 'Key is required' });
    }

    const result = await pool.query(
      `INSERT INTO settings (key, value, updated_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (key) 
       DO UPDATE SET value = $2, updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [key, value || null]
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error saving setting:', error);
    res.status(500).json({ error: 'Error saving setting' });
  }
});

export default router;

