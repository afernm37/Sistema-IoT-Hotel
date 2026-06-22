const Reading = require('../../models/reading');

const pattern = /^devices\/([^/]+)\/readings$/;

async function handle(topic, payload, aedes) {
    const deviceId = topic.match(pattern)[1];
    const data = JSON.parse(payload.toString());

    if (!data.type) {
        console.warn(`[MQTT] ⚠️ Payload ignorado (falta el campo 'type') en ${topic}:`, payload.toString());
        return;
    }

    await Reading.create({ 
        deviceId: deviceId, 
        ...data 
    });
    
    console.log(`[MQTT] Dato guardado [${data.type}] → Dispositivo: ${deviceId}`);
    
    if (data.type === 'RFID') {
        console.log(`Tarjeta escaneada: ${data.value} | Ubicación: ${data.location}`);

        if (data.value === 'fad09189') {
            console.log(`[ACCESO CONCEDIDO] Enviando orden de apertura al Relé...`);

            const commandOn = JSON.stringify({ command: 'ON' });
            aedes.publish({ topic: 'devices/Rele_1/commands', payload: Buffer.from(commandOn) });

            setTimeout(() => {
                console.log(`🔒 [CERRANDO] Tiempo de cortesía terminado. Bloqueando relé...`);
                const commandOff = JSON.stringify({ command: 'OFF' });
                aedes.publish({ topic: 'devices/Rele_1/commands', payload: Buffer.from(commandOff) });
            }, 4000);

        } else {
            console.log(`[ACCESO DENEGADO] La tarjeta ${data.value} no tiene permisos.`);
        }
    } 
    else if (data.type === 'DHT22') {
        console.log(`Temp: ${data.temperature}°C | Humedad: ${data.humidity}%`);
    } 
    else if (data.type === 'PIR') {
        console.log(` Movimiento: ${data.motion ? '¡Detectado!' : 'Sin movimiento'}`);
    }
}

module.exports = { pattern, handle };