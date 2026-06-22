const Reading = require('../models/reading');

// Variables en memoria para el estado temporal de los actuadores (si usas Polling HTTP)
let estadoPuerta = 0; 
let estadoLuz = 0;    

// ==========================================
// 1. OBTENER HISTÓRICO DE LECTURAS (HTTP GET)
// ==========================================
// URL ejemplo: http://localhost:3000/api/habitacion?type=DHT11&limit=50
exports.getHistory = async (req, res) => {
    try {
        // Capturamos parámetros opcionales de la URL (?deviceId=xxx&type=xxx&limit=10)
        const { deviceId, type, limit } = req.query;
        const query = {};

        // Si el dashboard pide un dispositivo o tipo concreto, filtramos la búsqueda
        if (deviceId) query.deviceId = deviceId;
        if (type) query.type = type;

        // Limitamos los resultados para no saturar el Dashboard (por defecto 100)
        const maxLimit = limit ? parseInt(limit) : 100;

        // Buscamos en MongoDB Atlas ordenando por fecha (de más reciente a más antiguo)
        const history = await Reading.find(query)
            .sort({ timestamp: -1 }) 
            .limit(maxLimit);

        res.status(200).json({
            status: 'success',
            results: history.length,
            data: history
        });
    } catch (error) {
        console.error('Error al obtener el histórico:', error);
        res.status(500).json({ status: 'error', message: 'Error interno al recuperar los datos históricos' });
    }
};

// ==========================================
// 2. CREAR NUEVA LECTURA (HTTP POST)
// ==========================================
// URL: http://localhost:3000/api/habitacion
exports.createReading = async (req, res) => {
    try {
        const { deviceId, type, value, location, temperature, humidity } = req.body;

        const nuevaLectura = new Reading({
            deviceId, type, value, location, temperature, humidity
        });
        await nuevaLectura.save();

        console.log(`[HTTP POST] Datos guardados en Atlas: { deviceId: '${deviceId}', type: '${type}' }`);

        // Lógica de activación instantánea para actuadores si entran por HTTP
        if (type === 'RFID' && value === 'fad09189') { // Cambia por tu UID real
            estadoPuerta = 1;
        } else if (type === 'PIR') {
            estadoLuz = (value === 1) ? 1 : 0;
        }

        res.status(201).json({ 
            status: 'success', 
            message: 'Lectura guardada correctamente en Atlas mediante HTTP' 
        });

    } catch (error) {
        console.error('Error al crear lectura por HTTP:', error);
        res.status(500).json({ status: 'error', message: 'Error interno al guardar los datos' });
    }
};

// ==========================================
// 3. CONSULTAR ESTADOS (HTTP GET para Actuadores)
// ==========================================
exports.estadoPuerta = (req, res) => {
    res.json({ abrir: estadoPuerta });
    if (estadoPuerta === 1) estadoPuerta = 0; // Reset instantáneo tras la consulta
};

exports.estadoLuz = (req, res) => {
    res.json({ encender: estadoLuz });
};