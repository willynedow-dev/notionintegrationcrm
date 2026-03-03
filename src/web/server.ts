import fs from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import { AutopilotService } from '../services/autopilot';

export function createWebServer(autopilot: AutopilotService) {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use(express.static('public'));

  app.post('/api/analyze', async (req, res) => {
    try {
      const { text, imageBase64, audioBase64 } = req.body as {
        text?: string;
        imageBase64?: string;
        audioBase64?: string;
      };
      const tmpDir = path.resolve('data/tmp');
      await fs.mkdir(tmpDir, { recursive: true });

      let imagePath: string | undefined;
      let audioPath: string | undefined;

      if (imageBase64) {
        imagePath = path.join(tmpDir, `${Date.now()}-web.jpg`);
        await fs.writeFile(imagePath, Buffer.from(imageBase64.split(',').pop()!, 'base64'));
      }
      if (audioBase64) {
        audioPath = path.join(tmpDir, `${Date.now()}-web.ogg`);
        await fs.writeFile(audioPath, Buffer.from(audioBase64.split(',').pop()!, 'base64'));
      }

      const result = await autopilot.analyze({ source: 'Web', text, imagePath, audioPath });
      res.json({ draftId: result.draftId, preview: result.preview, extraction: result.payload.extraction });
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  });

  app.post('/api/commit', async (req, res) => {
    try {
      const { draftId } = req.body as { draftId: string };
      const result = await autopilot.commitDraft(draftId);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  });

  return app;
}
