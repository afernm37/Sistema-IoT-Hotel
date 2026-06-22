# Hotel IoT

Sistema IoT para la monitorizacion de habitaciones de hotel mediante sensores, broker MQTT, API REST, base de datos MongoDB y un dashboard web en tiempo real.

El proyecto esta pensado como prototipo de Trabajo de Fin de Grado: permite capturar lecturas ambientales, movimiento, eventos de acceso y estados de iluminacion para transformar esos datos en informacion util para el personal del hotel.

## Que hace

- Monitoriza habitaciones y zonas comunes por planta.
- Registra temperatura y humedad mediante sensores tipo DHT22.
- Detecta movimiento con sensores PIR.
- Gestiona eventos de acceso mediante RFID.
- Controla estados de luz y puerta.
- Guarda el historico de lecturas en MongoDB.
- Muestra un panel operativo con filtros por planta y habitacion.
- Incluye analitica de tendencias, anomalias, movimiento y estimacion de uso energetico.
- Permite exportar los datos a CSV para analizarlos en la memoria del TFG.

## Arquitectura

```text
Sensores / ESP32
      |
      | MQTT
      v
Broker Aedes integrado
      |
      v
Backend Express + MongoDB
      |
      | API REST
      v
Dashboard web Vue + D3
```

## Estructura del repositorio

```text
.
+-- Hotel_IoT/          # Backend, API REST, broker MQTT y modelos MongoDB
+-- dashboard/          # Panel web de visualizacion y analitica
+-- .gitignore
+-- README.md
```

## Tecnologias utilizadas

- Node.js
- Express
- MongoDB Atlas
- Mongoose
- MQTT
- Aedes
- WebSocket
- Vue
- D3.js
- HTML, CSS y JavaScript

## Variables de entorno

Antes de arrancar el backend, crea un archivo `.env` dentro de `Hotel_IoT/` usando como referencia:

```bash
Hotel_IoT/.env.example
```

Ejemplo:

```env
PORT=3000
MONGO_URI=mongodb+srv://USER:PASSWORD@HOST/HotelIoT?retryWrites=true&w=majority
MQTT_PORT=1883
MQTT_WS_PORT=8888
```

Para el dashboard puedes crear otro `.env` dentro de `dashboard/` si necesitas cambiar la configuracion por defecto:

```bash
dashboard/.env.example
```

## Instalacion

Instala las dependencias del backend:

```bash
cd Hotel_IoT
npm install
```

Instala las dependencias del dashboard:

```bash
cd ../dashboard
npm install
```

## Arranque

Primero inicia el backend y el broker MQTT:

```bash
cd Hotel_IoT
node server.js
```

Por defecto, el backend queda disponible en:

```text
http://127.0.0.1:3000/api/habitacion
```

Despues inicia el dashboard:

```bash
cd ../dashboard
npm start
```

El panel queda disponible en:

```text
http://127.0.0.1:4173
```

## API principal

### Obtener historico

```http
GET /api/habitacion
```

Parametros opcionales:

```text
deviceId
type
limit
```

Ejemplo:

```http
GET /api/habitacion?type=DHT22&limit=50
```

### Crear lectura

```http
POST /api/habitacion
```

Ejemplo de cuerpo:

```json
{
  "deviceId": "DHT22_302",
  "type": "DHT22",
  "location": "Habitacion 302",
  "temperature": 24.5,
  "humidity": 48.2
}
```

### Consultar actuadores

```http
GET /api/habitacion/estado-puerta
GET /api/habitacion/estado-luz
```

## Formato de datos

Las lecturas almacenadas tienen una estructura flexible para admitir distintos sensores:

```json
{
  "deviceId": "DHT22_302",
  "type": "DHT22",
  "temperature": 24.5,
  "humidity": 48.2,
  "motion": false,
  "value": "",
  "location": "Habitacion 302",
  "timestamp": "2026-06-05T19:32:00.000Z"
}
```

## Dashboard

El dashboard incluye dos vistas principales:

- **Operacion:** estado actual por habitacion, ultimas lecturas y eventos MQTT en vivo.
- **Analitica:** tendencias ambientales, picos de movimiento, estimacion de uso de luz y deteccion de anomalias.

Tambien permite descargar una vista filtrada o el historico cargado en formato CSV.

## Utilidad para un hotel

El objetivo del sistema es convertir lecturas de sensores en decisiones utiles:

- Mantenimiento puede detectar habitaciones con posibles problemas de climatizacion.
- Limpieza puede priorizar zonas con actividad reciente.
- Recepcion puede revisar incidencias de acceso RFID.
- Gestion energetica puede estudiar patrones de iluminacion y ocupacion.
- Direccion puede consultar indicadores generales de confort y uso.

## Notas de seguridad

No subas archivos `.env` ni credenciales reales al repositorio. Este proyecto incluye archivos `.env.example` para documentar la configuracion sin exponer secretos.

## Autora

Proyecto desarrollado por Alicia Fernandez como prototipo IoT aplicado a la gestion inteligente de habitaciones de hotel.
