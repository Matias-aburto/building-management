import express, { Request, Response } from 'express';
import { pool } from '../config/database';

const router = express.Router();

// GET statistics
router.get('/', async (req: Request, res: Response) => {
  try {
    // Total amount
    const totalResult = await pool.query(
      'SELECT COALESCE(SUM(amount), 0) as total FROM expenses'
    );
    const total = parseFloat(totalResult.rows[0].total);

    // Total by category
    const categoryResult = await pool.query(`
      SELECT 
        COALESCE(category, 'Sin categoría') as category,
        COUNT(*) as count,
        COALESCE(SUM(amount), 0) as total
      FROM expenses
      GROUP BY category
      ORDER BY total DESC
    `);

    // Total expenses count
    const countResult = await pool.query(
      'SELECT COUNT(*) as count FROM expenses'
    );
    const totalExpenses = parseInt(countResult.rows[0].count);

    // Total receipts count
    const receiptsResult = await pool.query(
      'SELECT COUNT(*) as count FROM receipts'
    );
    const totalReceipts = parseInt(receiptsResult.rows[0].count);

    // Expenses by month (last 6 months)
    const monthlyResult = await pool.query(`
      SELECT 
        TO_CHAR(date, 'YYYY-MM') as month,
        COUNT(*) as count,
        COALESCE(SUM(amount), 0) as total
      FROM expenses
      WHERE date >= CURRENT_DATE - INTERVAL '6 months'
      GROUP BY TO_CHAR(date, 'YYYY-MM')
      ORDER BY month DESC
    `);

    res.json({
      total,
      totalExpenses,
      totalReceipts,
      byCategory: categoryResult.rows.map(row => ({
        category: row.category,
        count: parseInt(row.count),
        total: parseFloat(row.total),
      })),
      byMonth: monthlyResult.rows.map(row => ({
        month: row.month,
        count: parseInt(row.count),
        total: parseFloat(row.total),
      })),
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({ error: 'Error fetching statistics' });
  }
});

export default router;

