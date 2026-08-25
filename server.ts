import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { extractPaperMetadata, generateEmbedding } from './server/geminiService';
import { graphStore } from './server/graphStore';
import { SourceType } from './src/types';
import { SIMILARITY_THRESHOLD } from './src/lib/similarity';

dotenv.config();

const ALLOWED_SOURCE_TYPES: SourceType[] = ['paper', 'thesis', 'dataset', 'code'];

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middlewares
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // API Routes
  // 1. Health check
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'University Research Knowledge Graph API',
      timestamp: new Date().toISOString(),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // 2. Fetch knowledge graph data
  app.get('/api/graph', (req: Request, res: Response) => {
    try {
      const thresholdParam = req.query.threshold ? parseFloat(req.query.threshold as string) : undefined;
      const threshold = (!isNaN(thresholdParam as number) && thresholdParam! >= 0 && thresholdParam! <= 1)
        ? thresholdParam
        : SIMILARITY_THRESHOLD;

      const graphData = graphStore.getGraphData(threshold);
      res.json(graphData);
    } catch (error) {
      console.error('[API /api/graph Error]', error);
      res.status(500).json({ error: 'Failed to retrieve knowledge graph data' });
    }
  });

  // 3. Ingest a new paper / thesis / dataset / code README
  app.post('/api/ingest', async (req: Request, res: Response) => {
    try {
      const { title, department, sourceType = 'paper', text } = req.body;

      // Validation
      if (!title || typeof title !== 'string' || title.trim().length === 0) {
        return res.status(400).json({ error: 'Title is required and cannot be empty.' });
      }
      if (title.trim().length > 300) {
        return res.status(400).json({ error: 'Title cannot exceed 300 characters.' });
      }

      if (!text || typeof text !== 'string' || text.trim().length === 0) {
        return res.status(400).json({ error: 'Content/Abstract text is required.' });
      }
      if (text.trim().length < 10) {
        return res.status(400).json({ error: 'Content/Abstract must be at least 10 characters long.' });
      }
      if (text.trim().length > 50000) {
        return res.status(400).json({ error: 'Content exceeds maximum allowable length (50,000 characters).' });
      }

      if (!ALLOWED_SOURCE_TYPES.includes(sourceType)) {
        return res.status(400).json({
          error: `Invalid sourceType. Allowed types: ${ALLOWED_SOURCE_TYPES.join(', ')}`,
        });
      }

      const cleanTitle = title.trim();
      const cleanText = text.trim();
      const cleanDept = typeof department === 'string' && department.trim().length > 0 ? department.trim() : undefined;

      console.log(`[API /api/ingest] Processing: "${cleanTitle}" (${sourceType})`);

      // 1. Extract structured entities with Gemini 3.7 Flash (with retry & fallback)
      const extraction = await extractPaperMetadata(cleanTitle, cleanText, cleanDept, sourceType);

      // 2. Generate semantic text embedding
      const embedding = await generateEmbedding(cleanText, cleanTitle);

      // 3. Store and compute cross-disciplinary similarity
      const result = await graphStore.addPaper({
        title: cleanTitle,
        department: extraction.department,
        sourceType,
        summary: extraction.summary,
        topics: extraction.topics,
        authors: extraction.authors,
        methods: extraction.methods,
        datasets: extraction.datasets,
        rawText: cleanText,
        embedding,
      });

      const updatedGraph = graphStore.getGraphData();

      res.status(201).json({
        success: true,
        paper: result.paper,
        extraction,
        similarPapers: result.similarPapers,
        newEdgesCount: result.newEdgesCount,
        graph: updatedGraph,
        message: `Successfully ingested "${cleanTitle}". Created ${result.newEdgesCount} semantic connections.`,
      });
    } catch (error) {
      console.error('[API /api/ingest Error]', error);
      res.status(500).json({ error: 'An error occurred during paper ingestion. Please try again.' });
    }
  });

  // 4. Seed sample papers
  app.post('/api/seed', async (req: Request, res: Response) => {
    try {
      const graphData = await graphStore.seedWithRealEmbeddings();
      res.json({
        success: true,
        message: 'Successfully loaded 5 cross-disciplinary university research papers.',
        graph: graphData,
      });
    } catch (error) {
      console.error('[API /api/seed Error]', error);
      res.status(500).json({ error: 'Failed to seed sample papers' });
    }
  });

  // 5. Reset graph
  app.post('/api/reset', (req: Request, res: Response) => {
    try {
      const graphData = graphStore.resetToSample();
      res.json({
        success: true,
        message: 'Knowledge graph reset to initial seed state.',
        graph: graphData,
      });
    } catch (error) {
      console.error('[API /api/reset Error]', error);
      res.status(500).json({ error: 'Failed to reset graph' });
    }
  });

  // 6. Delete a paper
  app.delete('/api/paper/:id', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const success = graphStore.deletePaper(id);
      if (!success) {
        return res.status(404).json({ error: 'Paper not found.' });
      }
      const updatedGraph = graphStore.getGraphData();
      res.json({
        success: true,
        message: 'Paper removed from knowledge graph.',
        graph: updatedGraph,
      });
    } catch (error) {
      console.error('[API DELETE /api/paper Error]', error);
      res.status(500).json({ error: 'Failed to delete paper' });
    }
  });

  // Vite middleware for development or Static file serving in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Research Knowledge Graph server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
