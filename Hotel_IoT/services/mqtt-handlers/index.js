const readingsHandler = require('./readings.handler');

const handlers = [
    readingsHandler,
];

async function dispatch(topic, payload, aedes) {
    for (const handler of handlers) {
        if (handler.pattern.test(topic)) {
            try {
                await handler.handle(topic, payload, aedes);
            } catch (err) {
                console.error(`[MQTT] Error en handler para "${topic}":`, err.message);
            }
            return;
        }
    }
}

module.exports = { dispatch };