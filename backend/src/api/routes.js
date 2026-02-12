import { Router } from 'express';
import { bugQueries } from '../db/database.js';

const router = Router();

// GET /api/bugs - List all bugs with optional filters
router.get('/bugs', async (req, res) => {
  try {
    const filters = {};

    // Parse query parameters
    if (req.query.status) filters.status = req.query.status;
    if (req.query.priority) filters.priority = req.query.priority;
    if (req.query.environment) filters.environment = req.query.environment;
    if (req.query.channel_id) filters.channel_id = req.query.channel_id;
    if (req.query.limit) filters.limit = parseInt(req.query.limit, 10);

    const bugs = await bugQueries.getAll(filters);
    res.json({ success: true, data: bugs, count: bugs.length });
  } catch (error) {
    console.error('Error fetching bugs:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch bugs' });
  }
});

// GET /api/bugs/:id - Get single bug by ID
router.get('/bugs/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, error: 'Invalid bug ID' });
    }

    const bug = await bugQueries.getById(id);
    if (!bug) {
      return res.status(404).json({ success: false, error: 'Bug not found' });
    }

    res.json({ success: true, data: bug });
  } catch (error) {
    console.error('Error fetching bug:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch bug' });
  }
});

// PATCH /api/bugs/:id - Update bug
router.patch('/bugs/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, error: 'Invalid bug ID' });
    }

    const updates = {};
    const allowedFields = ['status', 'priority', 'environment', 'ticket_url', 'title'];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, error: 'No valid fields to update' });
    }

    // Validate status
    if (updates.status && !['investigating', 'ticket_filed', 'fixed', 'cannot_repro'].includes(updates.status)) {
      return res.status(400).json({ success: false, error: 'Invalid status value' });
    }

    // Validate priority
    if (updates.priority && !['low', 'medium', 'high', 'resolved'].includes(updates.priority)) {
      return res.status(400).json({ success: false, error: 'Invalid priority value' });
    }

    // Validate environment
    if (updates.environment && !['prod', 'dev', 'stg', 'all'].includes(updates.environment)) {
      return res.status(400).json({ success: false, error: 'Invalid environment value' });
    }

    const updated = await bugQueries.update(id, updates);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Bug not found' });
    }

    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating bug:', error);
    res.status(500).json({ success: false, error: 'Failed to update bug' });
  }
});

// DELETE /api/bugs/:id - Delete bug
router.delete('/bugs/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, error: 'Invalid bug ID' });
    }

    const deleted = await bugQueries.delete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Bug not found' });
    }

    res.json({ success: true, message: 'Bug deleted successfully' });
  } catch (error) {
    console.error('Error deleting bug:', error);
    res.status(500).json({ success: false, error: 'Failed to delete bug' });
  }
});

// GET /api/stats - Dashboard statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await bugQueries.getStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch statistics' });
  }
});

// POST /api/bugs - Create bug manually (for testing)
router.post('/bugs', async (req, res) => {
  try {
    const { title, description, reporter_name, environment, priority } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, error: 'Title is required' });
    }

    const bugData = {
      slack_message_ts: `manual-${Date.now()}`,
      slack_channel_id: 'manual',
      title,
      description: description || title,
      reporter_id: 'manual',
      reporter_name: reporter_name || 'Manual Entry',
      status: 'investigating',
      priority: priority || 'medium',
      environment: environment || 'all',
    };

    const id = await bugQueries.create(bugData);
    const bug = await bugQueries.getById(id);

    res.status(201).json({ success: true, data: bug });
  } catch (error) {
    console.error('Error creating bug:', error);
    res.status(500).json({ success: false, error: 'Failed to create bug' });
  }
});

export default router;
