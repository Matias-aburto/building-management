import express, { Request, Response } from 'express';
import { pool } from '../config/database';
import { minioClient, BUCKET_NAME } from '../config/minio';

const router = express.Router();

// GET all receipts with expense information
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT 
        r.*,
        e.description as expense_description,
        e.amount as expense_amount,
        e.date as expense_date,
        e.category as expense_category
      FROM receipts r
      INNER JOIN expenses e ON r.expense_id = e.id
      ORDER BY r.created_at DESC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching repository files:', error);
    res.status(500).json({ error: 'Error fetching repository files' });
  }
});

// GET receipt preview - proxy the file through backend to avoid CORS issues
router.get('/:id/preview', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'SELECT * FROM receipts WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Receipt not found' });
    }

    const receipt = result.rows[0];

    // Get file from MinIO and stream it through backend
    const dataStream = await minioClient.getObject(
      BUCKET_NAME,
      receipt.minio_path
    );

    // Set appropriate headers
    res.setHeader('Content-Type', receipt.mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${receipt.original_name}"`);
    res.setHeader('Cache-Control', 'public, max-age=3600');

    // Stream the file
    dataStream.pipe(res);
  } catch (error) {
    console.error('Error serving preview:', error);
    res.status(500).json({ error: 'Error serving preview' });
  }
});

export default router;

