const mongoose = require('mongoose');

const readingSchema = new mongoose.Schema({
    deviceId: { type: String, required: true },
    type: { type: String, required: true }, // Clave: 'RFID', 'DHT22', 'PIR'...
    
    // --- Campos dinámicos (cada sensor usará los suyos) ---
    value: { type: String },        // Usado por RFID (ej: 'fad09189')
    temperature: { type: Number },  // Usado por DHT22
    humidity: { type: Number },     // Usado por DHT22
    motion: { type: Boolean },      // Usado por PIR (true/false)
    
    location: { type: String, default: 'Desconocida' },
    timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Reading', readingSchema);