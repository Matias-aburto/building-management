import express, { Request, Response } from 'express';
import { pool } from '../config/database';

const router = express.Router();

// GET all materials with search and pagination
router.get('/', async (req: Request, res: Response) => {
  try {
    const { search, page = '1', limit = '15' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;

    let query = 'SELECT * FROM materials';
    let countQuery = 'SELECT COUNT(*) as total FROM materials';
    const params: any[] = [];
    const conditions: string[] = [];

    if (search && typeof search === 'string' && search.trim() !== '') {
      conditions.push('description ILIKE $1');
      params.push(`%${search.trim()}%`);
    }

    if (conditions.length > 0) {
      const whereClause = ' WHERE ' + conditions.join(' AND ');
      query += whereClause;
      countQuery += whereClause;
    }

    query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limitNum, offset);

    const [result, countResult] = await Promise.all([
      pool.query(query, params),
      pool.query(countQuery, params.slice(0, -2)), // Remove limit and offset for count
    ]);

    const total = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(total / limitNum);

    res.json({
      data: result.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error('Error fetching materials:', error);
    res.status(500).json({ error: 'Error fetching materials' });
  }
});

// GET material by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM materials WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Material not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching material:', error);
    res.status(500).json({ error: 'Error fetching material' });
  }
});

// POST create new material
router.post('/', async (req: Request, res: Response) => {
  try {
    const { description, quantity, unit_price } = req.body;

    if (!description || quantity === undefined || unit_price === undefined) {
      return res.status(400).json({
        error: 'Description, quantity, and unit_price are required',
      });
    }

    const result = await pool.query(
      `INSERT INTO materials (description, quantity, unit_price)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [description, quantity, unit_price]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating material:', error);
    res.status(500).json({ error: 'Error creating material' });
  }
});

// PUT update material
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { description, quantity, unit_price } = req.body;

    if (!description || quantity === undefined || unit_price === undefined) {
      return res.status(400).json({
        error: 'Description, quantity, and unit_price are required',
      });
    }

    const result = await pool.query(
      `UPDATE materials 
       SET description = $1, quantity = $2, unit_price = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [description, quantity, unit_price, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Material not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating material:', error);
    res.status(500).json({ error: 'Error updating material' });
  }
});

// DELETE material
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM materials WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Material not found' });
    }

    res.json({ message: 'Material deleted successfully' });
  } catch (error) {
    console.error('Error deleting material:', error);
    res.status(500).json({ error: 'Error deleting material' });
  }
});

export default router;

