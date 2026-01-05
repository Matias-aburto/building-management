import express, { Request, Response } from 'express';
import multer from 'multer';
import { pool } from '../config/database';
import { minioClient } from '../config/minio';
import fetch from 'node-fetch';
import { createWorker } from 'tesseract.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// POST process image with AI
router.post('/process-image', upload.single('image'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    // Get DeepSeek API key from settings
    const settingsResult = await pool.query(
      'SELECT value FROM settings WHERE key = $1',
      ['deepseek_api_key']
    );

    if (settingsResult.rows.length === 0 || !settingsResult.rows[0].value) {
      return res.status(400).json({
        error: 'DeepSeek API key not configured. Please configure it in Settings.',
      });
    }

    const apiKey = settingsResult.rows[0].value;

    // Convert image to base64
    const imageBase64 = req.file.buffer.toString('base64');
    const imageMimeType = req.file.mimetype;

    // Prepare prompt for DeepSeek
    const prompt = `Analiza esta imagen de materiales de construcción y extrae todos los materiales que veas. 
    
Para cada material, identifica:
1. Descripción del material (ej: "Cemento Portland", "Ladrillos", "Varillas de acero")
2. Cantidad (número visible o estimado)
3. Precio unitario si está visible en la imagen (en pesos chilenos CLP)

Responde SOLO con un JSON array válido en este formato exacto:
[
  {
    "description": "nombre del material",
    "quantity": número,
    "unit_price": número o null si no está visible
  }
]

Si no puedes identificar algún campo, usa null. Si no hay materiales visibles, retorna un array vacío [].`;

    // DeepSeek API doesn't support images directly - it only accepts text
    // We need to use OCR to extract text from the image first
    // Then send the extracted text to DeepSeek for analysis
    
    // Use Tesseract.js for OCR
    const worker = await createWorker('spa'); // Spanish language
    const { data: { text } } = await worker.recognize(req.file.buffer);
    await worker.terminate();
    
    // If no text was extracted, return an error
    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        error: 'No se pudo extraer texto de la imagen',
        details: 'La imagen no contiene texto legible o la calidad de la imagen es muy baja.',
      });
    }
    
    // Now send the extracted text to DeepSeek
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: `${prompt}\n\nTexto extraído de la imagen mediante OCR:\n${text}`,
          },
        ],
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('DeepSeek API error:', errorText);
      return res.status(500).json({
        error: 'Error processing image with AI',
        details: errorText,
      });
    }

    const data = await response.json();
    const aiResponse = data.choices[0]?.message?.content || '[]';

    // Parse JSON from AI response
    let materials = [];
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = aiResponse.match(/```(?:json)?\s*(\[.*?\])\s*```/s);
      const jsonString = jsonMatch ? jsonMatch[1] : aiResponse;
      materials = JSON.parse(jsonString);
    } catch (parseError) {
      console.error('Error parsing AI response:', parseError);
      console.error('AI Response:', aiResponse);
      return res.status(500).json({
        error: 'Error parsing AI response',
        details: 'The AI response could not be parsed as JSON',
      });
    }

    // Validate and clean materials
    const validMaterials = materials
      .filter((m: any) => m && m.description)
      .map((m: any) => ({
        description: m.description.trim(),
        quantity: m.quantity && !isNaN(parseFloat(m.quantity)) ? parseFloat(m.quantity) : 1,
        unit_price: m.unit_price && !isNaN(parseFloat(m.unit_price)) ? parseFloat(m.unit_price) : null,
      }));

    // Save the image to MinIO
    const fileId = uuidv4();
    const fileName = `${fileId}-${req.file.originalname}`;
    const minioPath = `material-analyses/${fileName}`;

    await minioClient.putObject(
      'receipts', // Using the same bucket as receipts
      minioPath,
      req.file.buffer,
      req.file.size,
      {
        'Content-Type': req.file.mimetype,
      }
    );

    // Save analysis record to database
    const analysisResult = await pool.query(
      `INSERT INTO material_analyses (file_name, original_name, file_size, mime_type, minio_path, analysis_data)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        fileName,
        req.file.originalname,
        req.file.size,
        req.file.mimetype,
        minioPath,
        JSON.stringify({
          materials: validMaterials,
          rawResponse: aiResponse,
          ocrText: text,
        }),
      ]
    );

    const analysisId = analysisResult.rows[0].id;

    res.json({
      materials: validMaterials,
      rawResponse: aiResponse,
      analysisId: analysisId,
      imageUrl: `/api/materials-ai/${analysisId}/image`,
    });
  } catch (error) {
    console.error('Error processing image:', error);
    res.status(500).json({
      error: 'Error processing image',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// GET analysis by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM material_analyses WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Analysis not found' });
    }

    const analysis = result.rows[0];
    res.json({
      id: analysis.id,
      originalName: analysis.original_name,
      createdAt: analysis.created_at,
      analysisData: analysis.analysis_data,
      imageUrl: `/api/materials-ai/${id}/image`,
    });
  } catch (error) {
    console.error('Error fetching analysis:', error);
    res.status(500).json({ error: 'Error fetching analysis' });
  }
});

// GET analysis image
router.get('/:id/image', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT minio_path, mime_type FROM material_analyses WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Analysis not found' });
    }

    const { minio_path, mime_type } = result.rows[0];

    // Get file from MinIO
    const dataStream = await minioClient.getObject('receipts', minio_path);
    
    res.setHeader('Content-Type', mime_type || 'image/jpeg');
    res.setHeader('Content-Disposition', `inline; filename="${result.rows[0].original_name}"`);
    
    dataStream.pipe(res);
  } catch (error) {
    console.error('Error fetching analysis image:', error);
    res.status(500).json({ error: 'Error fetching analysis image' });
  }
});

// GET all analyses
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT id, original_name, created_at FROM material_analyses ORDER BY created_at DESC'
    );

    res.json(result.rows.map(row => ({
      id: row.id,
      originalName: row.original_name,
      createdAt: row.created_at,
      imageUrl: `/api/materials-ai/${row.id}/image`,
    })));
  } catch (error) {
    console.error('Error fetching analyses:', error);
    res.status(500).json({ error: 'Error fetching analyses' });
  }
});

export default router;

