# Dashboard Hotel IoT

Panel de control en Vue para visualizar en tiempo real las lecturas del proyecto `Hotel_IoT` sin modificar el backend.

## Arranque

1. Inicia primero `Hotel_IoT` en `http://127.0.0.1:3000`.
2. En esta carpeta ejecuta:

```powershell
npm start
```

3. Abre `http://127.0.0.1:4173`.

## Configuración

Si tu backend usa otra IP o puerto:

```powershell
$env:BACKEND_ORIGIN="http://192.168.1.50:3000"
npm start
```

## Qué incluye

- Vista operativa en tiempo real con refresco automático.
- Filtros por planta y habitación.
- Tarjetas por habitación con últimas métricas.
- Pestaña analítica con tendencias y anomalías.
- Exportación CSV de la vista filtrada y del histórico cargado.

## Supuesto actual de habitaciones

La planta y la habitación se derivan del texto `location` almacenado en MongoDB, por ejemplo `Habitación 101`.
