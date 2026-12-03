
'use strict';

const crypto = require('node:crypto');
const { handleEvent } = require('./eventHandlers');

const _processedIds = new Set();

async function handleWebhook(req, res) {
  try {
    // 1. Verify HMAC-SHA256 signature
    const signature = req.headers['x-webhook-signature'];

    if (!signature || !signature.startsWith('sha256=')) {
      return res.status(401).json({
        error: 'Invalid signature'
      });
    }

    const received = signature.slice(7);
    const expected = crypto
      .createHmac('sha256', process.env.WEBHOOK_SECRET)
      .update(req.body)
      .digest('hex');

    const expectedBuffer = Buffer.from(expected, 'hex');
    const receivedBuffer = Buffer.from(received, 'hex');

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return res.status(401).json({
        error: 'Invalid signature'
      });
    }

    // 2. Parse the body after signature verification
    const event = JSON.parse(req.body);

    // 3. Check for duplicate events
    if (_processedIds.has(event.id)) {
      return res.status(200).json({
        status: 'already_processed'
      });
    }

    // 4. Mark event as processed
    _processedIds.add(event.id);

    // 5. Acknowledge immediately
    res.status(200).json({
      status: 'received'
    });

    // 6. Process event after sending the response
    setImmediate(() => {
      handleEvent(event).catch((err) => {
        console.error('Webhook processing error:', err);
      });
    });

  } catch (err) {
    console.error('Webhook error:', err);

    if (!res.headersSent) {
      return res.status(400).json({
        error: 'Invalid request body'
      });
    }
  }
}

module.exports = {
  handleWebhook,
  _processedIds
};
