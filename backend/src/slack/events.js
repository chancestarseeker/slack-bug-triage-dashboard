import { bugQueries } from '../db/database.js';
import { STATUS_EMOJI, ENV_PATTERNS, BUG_PATTERNS, config } from '../config.js';

// Check if message is a bug report
function isBugReport(text) {
  return BUG_PATTERNS.some(pattern => pattern.test(text));
}

// Extract environment from message
function extractEnvironment(text) {
  for (const [env, pattern] of Object.entries(ENV_PATTERNS)) {
    if (pattern.test(text)) {
      return env;
    }
  }
  return 'all';
}

// Extract title from message (first line, cleaned up)
function extractTitle(text) {
  const firstLine = text.split('\n')[0];
  // Remove bug: prefix and environment tags
  return firstLine
    .replace(/^bug:\s*/i, '')
    .replace(/^🐛\s*/, '')
    .replace(/\[(?:prod|dev|stg)\]/gi, '')
    .replace(/:(?:prod|dev|stg):/gi, '')
    .trim()
    .substring(0, 200); // Limit title length
}

// Setup message event handlers
export function setupMessageEvents(app) {
  // Listen for new messages in monitored channels
  app.message(async ({ message, client, logger }) => {
    try {
      // Skip bot messages, edits, and deletions
      if (message.subtype || message.bot_id) return;

      // Check if channel is monitored (if configured)
      if (config.monitoredChannels.length > 0 && !config.monitoredChannels.includes(message.channel)) {
        return;
      }

      // Check if this is a bug report
      if (!isBugReport(message.text || '')) return;

      // Check if bug already exists
      const existing = await bugQueries.getByMessageTs(message.ts);
      if (existing) return;

      // Get user info
      let reporterName = 'Unknown';
      try {
        const userInfo = await client.users.info({ user: message.user });
        reporterName = userInfo.user?.real_name || userInfo.user?.name || 'Unknown';
      } catch (e) {
        logger.warn('Could not fetch user info:', e.message);
      }

      // Create bug record
      const bugData = {
        slack_message_ts: message.ts,
        slack_channel_id: message.channel,
        title: extractTitle(message.text),
        description: message.text,
        reporter_id: message.user,
        reporter_name: reporterName,
        status: 'investigating',
        priority: 'medium',
        environment: extractEnvironment(message.text),
      };

      const bugId = await bugQueries.create(bugData);
      logger.info(`Created bug #${bugId}: ${bugData.title}`);

      // React to acknowledge
      await client.reactions.add({
        channel: message.channel,
        timestamp: message.ts,
        name: 'eyes',
      });

    } catch (error) {
      logger.error('Error handling message:', error);
    }
  });
}

// Setup reaction event handlers
export function setupReactionEvents(app) {
  // Handle reaction added
  app.event('reaction_added', async ({ event, client, logger }) => {
    try {
      const emoji = event.reaction;
      const messageTs = event.item.ts;
      const channelId = event.item.channel;

      // Check if this emoji maps to a status
      const newStatus = STATUS_EMOJI[emoji];
      if (!newStatus) return;

      // Find the bug
      const bug = await bugQueries.getByMessageTs(messageTs);
      if (!bug) return;

      // Update status
      const updated = await bugQueries.updateByMessageTs(messageTs, { status: newStatus });
      if (updated) {
        logger.info(`Bug #${bug.id} status updated to: ${newStatus}`);

        // If marked as fixed, also set priority to resolved
        if (newStatus === 'fixed') {
          await bugQueries.update(bug.id, { priority: 'resolved' });
        }
      }

    } catch (error) {
      logger.error('Error handling reaction:', error);
    }
  });

  // Handle reaction removed (revert status if applicable)
  app.event('reaction_removed', async ({ event, logger }) => {
    try {
      const emoji = event.reaction;
      const messageTs = event.item.ts;

      // Check if this emoji maps to a status
      const removedStatus = STATUS_EMOJI[emoji];
      if (!removedStatus) return;

      // Find the bug
      const bug = await bugQueries.getByMessageTs(messageTs);
      if (!bug) return;

      // Only revert if current status matches the removed emoji
      if (bug.status === removedStatus) {
        await bugQueries.updateByMessageTs(messageTs, { status: 'investigating' });
        logger.info(`Bug #${bug.id} status reverted to investigating`);
      }

    } catch (error) {
      logger.error('Error handling reaction removal:', error);
    }
  });
}
