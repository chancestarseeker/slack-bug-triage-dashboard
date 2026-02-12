import { bugQueries } from '../db/database.js';
import { STATUS_TO_EMOJI } from '../config.js';

// Setup slash command handlers
export function setupCommands(app) {
  // /triage-status - Get status of bugs or a specific bug
  app.command('/triage-status', async ({ command, ack, respond, logger }) => {
    await ack();

    try {
      const args = command.text.trim();

      if (args) {
        // Get specific bug by ID
        const bugId = parseInt(args, 10);
        if (isNaN(bugId)) {
          await respond('Please provide a valid bug ID (e.g., `/triage-status 123`)');
          return;
        }

        const bug = await bugQueries.getById(bugId);
        if (!bug) {
          await respond(`Bug #${bugId} not found.`);
          return;
        }

        await respond({
          blocks: [
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: `*Bug #${bug.id}*: ${bug.title}`,
              },
            },
            {
              type: 'section',
              fields: [
                { type: 'mrkdwn', text: `*Status:* ${STATUS_TO_EMOJI[bug.status]} ${bug.status}` },
                { type: 'mrkdwn', text: `*Priority:* ${bug.priority}` },
                { type: 'mrkdwn', text: `*Environment:* ${bug.environment}` },
                { type: 'mrkdwn', text: `*Reporter:* ${bug.reporter_name}` },
              ],
            },
            {
              type: 'context',
              elements: [
                { type: 'mrkdwn', text: `Created: ${bug.created_at} | Updated: ${bug.updated_at}` },
              ],
            },
          ],
        });
      } else {
        // Get summary statistics
        const stats = await bugQueries.getStats();

        await respond({
          blocks: [
            {
              type: 'header',
              text: { type: 'plain_text', text: '📊 Triage Status Summary' },
            },
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: `*Total Bugs:* ${stats.total} | *Last 24h:* ${stats.recentCount}`,
              },
            },
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: '*By Status:*\n' + Object.entries(stats.byStatus)
                  .map(([status, count]) => `${STATUS_TO_EMOJI[status] || ''} ${status}: ${count}`)
                  .join('\n'),
              },
            },
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: '*By Priority:*\n' + Object.entries(stats.byPriority)
                  .map(([priority, count]) => `• ${priority}: ${count}`)
                  .join('\n'),
              },
            },
          ],
        });
      }
    } catch (error) {
      logger.error('Error in /triage-status:', error);
      await respond('An error occurred while fetching triage status.');
    }
  });

  // /triage-set-priority - Set priority for a bug
  app.command('/triage-set-priority', async ({ command, ack, respond, logger }) => {
    await ack();

    try {
      const args = command.text.trim().split(/\s+/);
      if (args.length < 2) {
        await respond('Usage: `/triage-set-priority <bug_id> <low|medium|high|resolved>`');
        return;
      }

      const bugId = parseInt(args[0], 10);
      const priority = args[1].toLowerCase();

      if (isNaN(bugId)) {
        await respond('Please provide a valid bug ID.');
        return;
      }

      const validPriorities = ['low', 'medium', 'high', 'resolved'];
      if (!validPriorities.includes(priority)) {
        await respond(`Invalid priority. Choose from: ${validPriorities.join(', ')}`);
        return;
      }

      const bug = await bugQueries.getById(bugId);
      if (!bug) {
        await respond(`Bug #${bugId} not found.`);
        return;
      }

      await bugQueries.update(bugId, { priority });
      await respond(`✅ Bug #${bugId} priority updated to *${priority}*`);

    } catch (error) {
      logger.error('Error in /triage-set-priority:', error);
      await respond('An error occurred while setting priority.');
    }
  });

  // /triage-set-env - Set environment for a bug
  app.command('/triage-set-env', async ({ command, ack, respond, logger }) => {
    await ack();

    try {
      const args = command.text.trim().split(/\s+/);
      if (args.length < 2) {
        await respond('Usage: `/triage-set-env <bug_id> <prod|dev|stg|all>`');
        return;
      }

      const bugId = parseInt(args[0], 10);
      const environment = args[1].toLowerCase();

      if (isNaN(bugId)) {
        await respond('Please provide a valid bug ID.');
        return;
      }

      const validEnvs = ['prod', 'dev', 'stg', 'all'];
      if (!validEnvs.includes(environment)) {
        await respond(`Invalid environment. Choose from: ${validEnvs.join(', ')}`);
        return;
      }

      const bug = await bugQueries.getById(bugId);
      if (!bug) {
        await respond(`Bug #${bugId} not found.`);
        return;
      }

      await bugQueries.update(bugId, { environment });
      await respond(`✅ Bug #${bugId} environment updated to *${environment}*`);

    } catch (error) {
      logger.error('Error in /triage-set-env:', error);
      await respond('An error occurred while setting environment.');
    }
  });

  // /triage-link - Link a ticket URL to a bug
  app.command('/triage-link', async ({ command, ack, respond, logger }) => {
    await ack();

    try {
      const args = command.text.trim().split(/\s+/);
      if (args.length < 2) {
        await respond('Usage: `/triage-link <bug_id> <ticket_url>`');
        return;
      }

      const bugId = parseInt(args[0], 10);
      const ticketUrl = args[1];

      if (isNaN(bugId)) {
        await respond('Please provide a valid bug ID.');
        return;
      }

      const bug = await bugQueries.getById(bugId);
      if (!bug) {
        await respond(`Bug #${bugId} not found.`);
        return;
      }

      await bugQueries.update(bugId, { ticket_url: ticketUrl, status: 'ticket_filed' });
      await respond(`✅ Bug #${bugId} linked to: ${ticketUrl}`);

    } catch (error) {
      logger.error('Error in /triage-link:', error);
      await respond('An error occurred while linking ticket.');
    }
  });
}
