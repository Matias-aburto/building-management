import express, { Request, Response } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { pool } from '../config/database';
import { minioClient, BUCKET_NAME } from '../config/minio';

const router = express.Router();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// POST upload multiple receipts
router.post('/upload-multiple', upload.array('files', 10), async (req: Request, res: Response) => {
  try {
    if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
      return res.status(400).json({ error: 'No files provided' });
    }

    const { expense_id } = req.body;

    if (!expense_id) {
      return res.status(400).json({ error: 'expense_id is required' });
    }

    // Verify expense exists
    const expenseCheck = await pool.query(
      'SELECT id FROM expenses WHERE id = $1',
      [expense_id]
    );

    if (expenseCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    const files = req.files as Express.Multer.File[];
    const uploadedReceipts = [];

    // Upload all files
    for (const file of files) {
      // Generate unique file name
      const fileExtension = file.originalname.split('.').pop();
      const fileName = `${uuidv4()}.${fileExtension}`;
      const minioPath = `receipts/${expense_id}/${fileName}`;

      // Upload to MinIO
      await minioClient.putObject(
        BUCKET_NAME,
        minioPath,
        file.buffer,
        file.size,
        {
          'Content-Type': file.mimetype,
        }
      );

      // Save receipt metadata to database
      const result = await pool.query(
        `INSERT INTO receipts (expense_id, file_name, original_name, file_size, mime_type, minio_path)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          expense_id,
          fileName,
          file.originalname,
          file.size,
          file.mimetype,
          minioPath,
        ]
      );

      uploadedReceipts.push(result.rows[0]);
    }

    res.status(201).json({ receipts: uploadedReceipts });
  } catch (error) {
    console.error('Error uploading receipts:', error);
    res.status(500).json({ error: 'Error uploading receipts' });
  }
});

// POST upload receipt (single file - kept for backward compatibility)
router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const { expense_id } = req.body;

    if (!expense_id) {
      return res.status(400).json({ error: 'expense_id is required' });
    }

    // Verify expense exists
    const expenseCheck = await pool.query(
      'SELECT id FROM expenses WHERE id = $1',
      [expense_id]
    );

    if (expenseCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    // Generate unique file name
    const fileExtension = req.file.originalname.split('.').pop();
    const fileName = `${uuidv4()}.${fileExtension}`;
    const minioPath = `receipts/${expense_id}/${fileName}`;

    // Upload to MinIO
    await minioClient.putObject(
      BUCKET_NAME,
      minioPath,
      req.file.buffer,
      req.file.size,
      {
        'Content-Type': req.file.mimetype,
      }
    );

    // Save receipt metadata to database
    const result = await pool.query(
      `INSERT INTO receipts (expense_id, file_name, original_name, file_size, mime_type, minio_path)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        expense_id,
        fileName,
        req.file.originalname,
        req.file.size,
        req.file.mimetype,
        minioPath,
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error uploading receipt:', error);
    res.status(500).json({ error: 'Error uploading receipt' });
  }
});

// GET download receipt
router.get('/:id/download', async (req: Request, res: Response) => {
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

    // Get file from MinIO
    const dataStream = await minioClient.getObject(
      BUCKET_NAME,
      receipt.minio_path
    );

    res.setHeader('Content-Type', receipt.mime_type || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${receipt.original_name}"`
    );

    dataStream.pipe(res);
  } catch (error) {
    console.error('Error downloading receipt:', error);
    res.status(500).json({ error: 'Error downloading receipt' });
  }
});

// GET receipt URL (presigned URL for direct access)
router.get('/:id/url', async (req: Request, res: Response) => {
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

    // Generate presigned URL (valid for 1 hour)
    // Replace internal hostname with localhost for browser access
    let url = await minioClient.presignedGetObject(
      BUCKET_NAME,
      receipt.minio_path,
      3600 // 1 hour
    );
    
    // Replace minio hostname with localhost:9000 for browser access
    url = url.replace(/https?:\/\/minio:\d+/, 'http://localhost:9000');

    res.json({ url });
  } catch (error) {
    console.error('Error generating receipt URL:', error);
    res.status(500).json({ error: 'Error generating receipt URL' });
  }
});

// DELETE receipt
router.delete('/:id', async (req: Request, res: Response) => {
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

    // Delete from MinIO
    await minioClient.removeObject(BUCKET_NAME, receipt.minio_path);

    // Delete from database
    await pool.query('DELETE FROM receipts WHERE id = $1', [id]);

    res.json({ message: 'Receipt deleted successfully' });
  } catch (error) {
    console.error('Error deleting receipt:', error);
    res.status(500).json({ error: 'Error deleting receipt' });
  }
});

export default router;

