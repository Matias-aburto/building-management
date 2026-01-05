import express, { Request, Response } from 'express';
import { pool } from '../config/database';

const router = express.Router();

// GET all expenses
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT 
        e.*,
        COUNT(r.id) as receipt_count
      FROM expenses e
      LEFT JOIN receipts r ON e.id = r.expense_id
      GROUP BY e.id
      ORDER BY e.date DESC, e.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching expenses:', error);
    res.status(500).json({ error: 'Error fetching expenses' });
  }
});

// GET expense by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM expenses WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    // Get receipts for this expense
    const receiptsResult = await pool.query(
      'SELECT * FROM receipts WHERE expense_id = $1 ORDER BY created_at DESC',
      [id]
    );

    res.json({
      ...result.rows[0],
      receipts: receiptsResult.rows,
    });
  } catch (error) {
    console.error('Error fetching expense:', error);
    res.status(500).json({ error: 'Error fetching expense' });
  }
});

// POST create new expense
router.post('/', async (req: Request, res: Response) => {
  try {
    const { description, amount, category, date, comments } = req.body;

    if (!description || !amount || !date) {
      return res.status(400).json({ 
        error: 'Description, amount, and date are required' 
      });
    }

    const result = await pool.query(
      `INSERT INTO expenses (description, amount, category, date, comments)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [description, amount, category || null, date, comments || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating expense:', error);
    res.status(500).json({ error: 'Error creating expense' });
  }
});

// PUT update expense
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { description, amount, category, date, comments } = req.body;

    if (!description || !amount || !date) {
      return res.status(400).json({ 
        error: 'Description, amount, and date are required' 
      });
    }

    const result = await pool.query(
      `UPDATE expenses 
       SET description = $1, amount = $2, category = $3, date = $4, comments = $5, updated_at = CURRENT_TIMESTAMP
       WHERE id = $6
       RETURNING *`,
      [description, amount, category || null, date, comments || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating expense:', error);
    res.status(500).json({ error: 'Error updating expense' });
  }
});

// DELETE expense
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM expenses WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Error deleting expense:', error);
    res.status(500).json({ error: 'Error deleting expense' });
  }
});

export default router;

