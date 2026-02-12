import pkg from '@slack/bolt';
const { App } = pkg;
import { config } from '../config.js';
import { setupMessageEvents, setupReactionEvents } from './events.js';
import { setupCommands } from './commands.js';

let slackApp = null;

export function createSlackApp() {
  // Check if credentials are configured
  if (!config.slack.botToken || !config.slack.signingSecret) {
    console.warn('⚠️  Slack credentials not configured. Slack bot will not be initialized.');
    console.warn('   Set SLACK_BOT_TOKEN and SLACK_SIGNING_SECRET in your .env file.');
    return null;
  }

  const appConfig = {
    token: config.slack.botToken,
    signingSecret: config.slack.signingSecret,
  };

  // Use socket mode if app token is provided
  if (config.slack.appToken) {
    appConfig.socketMode = true;
    appConfig.appToken = config.slack.appToken;
  }

  slackApp = new App(appConfig);

  // Setup event handlers
  setupMessageEvents(slackApp);
  setupReactionEvents(slackApp);
  setupCommands(slackApp);

  return slackApp;
}

export async function startSlackApp() {
  if (!slackApp) {
    console.log('Slack app not initialized (missing credentials)');
    return false;
  }

  try {
    if (config.slack.appToken) {
      // Socket mode
      await slackApp.start();
      console.log('⚡️ Slack bot started in socket mode');
    } else {
      // HTTP mode - will use Express for events
      console.log('ℹ️  Slack bot initialized in HTTP mode');
      console.log('   Configure event subscriptions at: /slack/events');
    }
    return true;
  } catch (error) {
    console.error('Failed to start Slack app:', error);
    return false;
  }
}

export function getSlackApp() {
  return slackApp;
}

// Get Express receiver for HTTP mode
export function getSlackReceiver() {
  if (slackApp && slackApp.receiver) {
    return slackApp.receiver;
  }
  return null;
}
