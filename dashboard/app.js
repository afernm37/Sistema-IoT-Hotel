const { createApp, ref, computed, onMounted, onBeforeUnmount, watch } = Vue;

const d3LineChart = {
  props: {
    series: { type: Array, required: true }
  },
  setup(props) {
    const host = ref(null);

    const renderChart = () => {
      const container = host.value;
      if (!container || !window.d3) return;

      container.innerHTML = '';

      if (!props.series.length) return;

      const d3 = window.d3;
      const width = Math.max(container.clientWidth || 640, 640);
      const height = 320;
      const margin = { top: 26, right: 58, bottom: 48, left: 52 };

      const tooltip = d3
        .select(container)
        .append('div')
        .attr('class', 'chart-tooltip')
        .style('opacity', 0);

      const svg = d3
        .select(container)
        .append('svg')
        .attr('viewBox', `0 0 ${width} ${height}`)
        .attr('class', 'd3-chart');

      const chart = svg
        .append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`);

      const innerWidth = width - margin.left - margin.right;
      const innerHeight = height - margin.top - margin.bottom;

      const validRows = props.series.filter((item) => item.timestamp);
      const x = d3
        .scaleTime()
        .domain(d3.extent(validRows, (item) => item.timestamp))
        .range([0, innerWidth]);

      const tempValues = validRows.map((item) => item.temperature).filter((value) => typeof value === 'number');
      const humidityValues = validRows.map((item) => item.humidity).filter((value) => typeof value === 'number');

      const tempDomain = tempValues.length ? d3.extent(tempValues) : [18, 28];
      const humidityDomain = humidityValues.length ? d3.extent(humidityValues) : [35, 70];

      const yTemp = d3
        .scaleLinear()
        .domain([tempDomain[0] - 1, tempDomain[1] + 1])
        .nice()
        .range([innerHeight, 0]);

      const yHumidity = d3
        .scaleLinear()
        .domain([Math.max(0, humidityDomain[0] - 5), humidityDomain[1] + 5])
        .nice()
        .range([innerHeight, 0]);

      chart
        .append('g')
        .attr('class', 'grid-lines')
        .call(d3.axisLeft(yTemp).ticks(5).tickSize(-innerWidth).tickFormat(() => ''))
        .selectAll('line')
        .attr('stroke', 'rgba(30, 36, 48, 0.1)');

      chart
        .append('g')
        .attr('transform', `translate(0,${innerHeight})`)
        .call(d3.axisBottom(x).ticks(Math.min(validRows.length, 6)).tickFormat(d3.timeFormat('%H:%M')));

      chart
        .append('g')
        .call(d3.axisLeft(yTemp).ticks(5).tickFormat((value) => `${value} C`));

      chart
        .append('g')
        .attr('transform', `translate(${innerWidth},0)`)
        .call(d3.axisRight(yHumidity).ticks(5).tickFormat((value) => `${value}%`));

      const lineTemp = d3
        .line()
        .defined((item) => typeof item.temperature === 'number')
        .x((item) => x(item.timestamp))
        .y((item) => yTemp(item.temperature));

      const lineHumidity = d3
        .line()
        .defined((item) => typeof item.humidity === 'number')
        .x((item) => x(item.timestamp))
        .y((item) => yHumidity(item.humidity));

      chart
        .append('path')
        .datum(validRows)
        .attr('fill', 'none')
        .attr('stroke', '#c2410c')
        .attr('stroke-width', 3)
        .attr('stroke-linecap', 'round')
        .attr('stroke-linejoin', 'round')
        .attr('d', lineTemp);

      chart
        .append('path')
        .datum(validRows)
        .attr('fill', 'none')
        .attr('stroke', '#0f766e')
        .attr('stroke-width', 3)
        .attr('stroke-linecap', 'round')
        .attr('stroke-linejoin', 'round')
        .attr('d', lineHumidity);

      const legend = svg.append('g').attr('transform', `translate(${margin.left},14)`);

      [
        { color: '#c2410c', label: 'Temperatura' },
        { color: '#0f766e', label: 'Humedad' }
      ].forEach((item, index) => {
        const row = legend.append('g').attr('transform', `translate(${index * 150},0)`);
        row.append('circle').attr('r', 5).attr('cx', 0).attr('cy', 0).attr('fill', item.color);
        row
          .append('text')
          .attr('x', 12)
          .attr('y', 4)
          .attr('fill', '#5e6677')
          .style('font-size', '12px')
          .text(item.label);
      });

      const focusTemp = chart.append('circle').attr('r', 5).attr('fill', '#c2410c').style('display', 'none');
      const focusHumidity = chart.append('circle').attr('r', 5).attr('fill', '#0f766e').style('display', 'none');
      const guide = chart
        .append('line')
        .attr('stroke', 'rgba(30, 36, 48, 0.22)')
        .attr('stroke-dasharray', '4 4')
        .style('display', 'none')
        .attr('y1', 0)
        .attr('y2', innerHeight);

      const bisect = d3.bisector((item) => item.timestamp).left;

      chart
        .append('rect')
        .attr('width', innerWidth)
        .attr('height', innerHeight)
        .attr('fill', 'transparent')
        .on('mousemove', (event) => {
          const pointer = d3.pointer(event);
          const hoveredTime = x.invert(pointer[0]);
          const index = bisect(validRows, hoveredTime, 1);
          const left = validRows[index - 1];
          const right = validRows[index];
          const point = !right || hoveredTime - left.timestamp < right.timestamp - hoveredTime ? left : right;

          guide.style('display', null).attr('x1', x(point.timestamp)).attr('x2', x(point.timestamp));

          if (typeof point.temperature === 'number') {
            focusTemp.style('display', null).attr('cx', x(point.timestamp)).attr('cy', yTemp(point.temperature));
          } else {
            focusTemp.style('display', 'none');
          }

          if (typeof point.humidity === 'number') {
            focusHumidity.style('display', null).attr('cx', x(point.timestamp)).attr('cy', yHumidity(point.humidity));
          } else {
            focusHumidity.style('display', 'none');
          }

          tooltip
            .style('opacity', 1)
            .style('left', `${Math.min(pointer[0] + margin.left + 18, width - 170)}px`)
            .style('top', `${Math.max(pointer[1] + margin.top - 18, 16)}px`)
            .html(
              `<strong>${point.label}</strong><br>` +
              `Temp: ${point.temperature ?? '-'} C<br>` +
              `Humedad: ${point.humidity ?? '-'} %`
            );
        })
        .on('mouseleave', () => {
          guide.style('display', 'none');
          focusTemp.style('display', 'none');
          focusHumidity.style('display', 'none');
          tooltip.style('opacity', 0);
        });
    };

    onMounted(renderChart);
    watch(
      () => props.series,
      () => renderChart(),
      { deep: true }
    );
    window.addEventListener('resize', renderChart);
    onBeforeUnmount(() => window.removeEventListener('resize', renderChart));

    return { host };
  },
  template: `<div ref="host" class="d3-host"></div>`
};

const d3BarChart = {
  props: {
    series: { type: Array, required: true },
    valueLabel: { type: String, default: 'valor' }
  },
  setup(props) {
    const host = ref(null);

    const renderChart = () => {
      const container = host.value;
      if (!container || !window.d3) return;

      container.innerHTML = '';
      if (!props.series.length) return;

      const d3 = window.d3;
      const width = Math.max(container.clientWidth || 420, props.series.length * 36, 420);
      const height = 320;
      const margin = { top: 18, right: 18, bottom: 48, left: 48 };
      const innerWidth = width - margin.left - margin.right;
      const innerHeight = height - margin.top - margin.bottom;

      const tooltip = d3
        .select(container)
        .append('div')
        .attr('class', 'chart-tooltip')
        .style('opacity', 0);

      const svg = d3
        .select(container)
        .append('svg')
        .attr('viewBox', `0 0 ${width} ${height}`)
        .attr('class', 'd3-chart');

      const chart = svg
        .append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`);

      const x = d3
        .scaleBand()
        .domain(props.series.map((item) => item.label))
        .range([0, innerWidth])
        .padding(0.28);

      const y = d3
        .scaleLinear()
        .domain([0, d3.max(props.series, (item) => item.value) || 1])
        .nice()
        .range([innerHeight, 0]);

      chart
        .append('g')
        .attr('class', 'grid-lines')
        .call(d3.axisLeft(y).ticks(5).tickSize(-innerWidth).tickFormat(() => ''))
        .selectAll('line')
        .attr('stroke', 'rgba(30, 36, 48, 0.1)');

      const visibleTicks = props.series.length >= 24
        ? props.series.filter((_, index) => index % 2 === 0).map((item) => item.label)
        : props.series.map((item) => item.label);

      chart
        .append('g')
        .attr('transform', `translate(0,${innerHeight})`)
        .call(d3.axisBottom(x).tickValues(visibleTicks))
        .call((axis) => axis.selectAll('text').style('font-size', props.series.length >= 24 ? '10px' : '12px'));

      chart.append('g').call(d3.axisLeft(y).ticks(5));

      chart
        .selectAll('rect.bar')
        .data(props.series)
        .enter()
        .append('rect')
        .attr('class', 'bar')
        .attr('x', (item) => x(item.label))
        .attr('y', (item) => (item.value === 0 ? innerHeight - 3 : y(item.value)))
        .attr('width', x.bandwidth())
        .attr('height', (item) => (item.value === 0 ? 3 : innerHeight - y(item.value)))
        .attr('rx', 10)
        .attr('fill', (item) => (item.value === 0 ? 'rgba(94, 102, 119, 0.18)' : '#0f766e'))
        .on('mousemove', (event, item) => {
          const pointer = d3.pointer(event, container);
          tooltip
            .style('opacity', 1)
            .style('left', `${Math.min(pointer[0] + 16, width - 150)}px`)
            .style('top', `${Math.max(pointer[1] - 14, 12)}px`)
            .html(`<strong>${item.label}</strong><br>${item.value} ${props.valueLabel}`);
        })
        .on('mouseleave', () => tooltip.style('opacity', 0));
    };

    onMounted(renderChart);
    watch(
      () => props.series,
      () => renderChart(),
      { deep: true }
    );
    window.addEventListener('resize', renderChart);
    onBeforeUnmount(() => window.removeEventListener('resize', renderChart));

    return { host };
  },
  template: `<div ref="host" class="d3-host"></div>`
};

createApp({
  components: {
    D3LineChart: d3LineChart,
    D3BarChart: d3BarChart
  },
  setup() {
    const refreshIntervalMs = 5000;
    const maxHistoryItems = 500;
    const anomalyRanges = {
      temperature: { min: 18, max: 28 },
      humidity: { min: 30, max: 70 }
    };
    const tab = ref('operations');
    const floorFilter = ref('all');
    const roomFilter = ref('all');
    const climateWindow = ref('7d');
    const readings = ref([]);
    const loading = ref(true);
    const exporting = ref(false);
    const fetchError = ref('');
    const lastUpdated = ref(null);
    const backendOrigin = ref('');
    const mqttConfig = ref(null);
    const apiReachable = ref(false);
    const mqttConnected = ref(false);
    const mqttLastMessageAt = ref(null);
    const mqttError = ref('');
    const mqttEvents = ref([]);
    const mqttClientId = `dashboard_${Math.random().toString(16).slice(2, 10)}`;
    let timerId = null;
    let mqttClient = null;

    const formatDateTime = (value) => {
      if (!value) return 'Sin fecha';
      return new Intl.DateTimeFormat('es-ES', {
        dateStyle: 'short',
        timeStyle: 'medium'
      }).format(new Date(value));
    };

    const round = (value, decimals = 1) => {
      if (typeof value !== 'number' || Number.isNaN(value)) return null;
      return Number(value.toFixed(decimals));
    };

    const formatDuration = (minutes) => {
      if (!minutes || minutes <= 0) return '0 min';
      if (minutes < 60) return `${Math.round(minutes)} min`;
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = Math.round(minutes % 60);
      return remainingMinutes ? `${hours} h ${remainingMinutes} min` : `${hours} h`;
    };

    const formatChartDate = (value) =>
      new Intl.DateTimeFormat('es-ES', {
        day: 'numeric',
        month: 'short'
      }).format(value);

    const formatChartTime = (value) =>
      new Intl.DateTimeFormat('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(value);

    const getLightPowerWatts = (zoneLabel) => (/pasillo/i.test(zoneLabel) ? 180 : 48);

    const climateWindowOptions = [
      { value: '24h', label: '24 h' },
      { value: '7d', label: '7 días' },
      { value: '30d', label: '30 días' },
      { value: '365d', label: '12 meses' }
    ];

    const displayType = (type) => {
      if (type === 'RFID') return 'Puerta';
      if (type === 'PIR') return 'Movimiento';
      if (type === 'DHT22') return 'Clima';
      if (type === 'LIGHT' || type === 'LED') return 'Luz';
      return type;
    };

    const accessLabel = (value) => {
      if (!value) return 'Sin dato';
      return value === 'ACCESO_DENEGADO' ? 'Acceso denegado' : 'Acceso concedido';
    };

    const statusTitle = (kind, tone) => {
      if (tone === 'offline') return `${kind} desconectado`;
      if (tone === 'idle') return `${kind} conectado, esperando datos`;
      if (tone === 'stale') return `${kind} conectado, sin eventos recientes`;
      return `${kind} conectado`;
    };

    const deriveSpatialInfo = (location, deviceId) => {
      const source = `${location || ''} ${deviceId || ''}`.trim();
      const roomMatch = source.match(/\b(\d{3,4})\b/);
      const floorMatch = source.match(/planta\s*(\d+)/i);
      const floor = roomMatch
        ? roomMatch[1].slice(0, Math.max(roomMatch[1].length - 2, 1))
        : floorMatch?.[1] || '2';

      if (roomMatch) {
        return {
          room: roomMatch[1],
          floor,
          location: location || `Habitación ${roomMatch[1]}`
        };
      }

      if (/pasillo/i.test(source)) {
        return {
          room: `Pasillo P${floor}`,
          floor,
          location: location || `Pasillo Planta ${floor}`
        };
      }

      if (location) {
        return {
          room: location,
          floor,
          location
        };
      }

      return {
        room: deviceId || `Zona Planta ${floor}`,
        floor,
        location: `Planta ${floor}`
      };
    };

    const normalizeReading = (reading) => {
      const spatial = deriveSpatialInfo(reading.location, reading.deviceId);
      const timestamp = reading.timestamp ? new Date(reading.timestamp) : new Date();

      return {
        ...reading,
        room: spatial.room,
        floor: spatial.floor,
        location: spatial.location,
        timestamp,
        timestampLabel: formatDateTime(timestamp),
        displayType: displayType(reading.type),
        temperature: typeof reading.temperature === 'number' ? reading.temperature : null,
        humidity: typeof reading.humidity === 'number' ? reading.humidity : null,
        motion: typeof reading.motion === 'boolean' ? reading.motion : reading.motion === 1,
        value: reading.value ?? null
      };
    };

    const shouldIgnoreReading = (reading) =>
      reading.floor === '1' && /pasillo/i.test(reading.location || reading.room || '');

    const loadBackendConfig = async () => {
      const response = await fetch('./config.json');
      if (!response.ok) return;
      const data = await response.json();
      backendOrigin.value = data.backendOrigin || '';
      mqttConfig.value = data.mqtt || null;
    };

    const loadReadings = async () => {
      try {
        if (!readings.value.length) loading.value = true;
        fetchError.value = '';

        const response = await fetch(`/api/habitacion?limit=${maxHistoryItems}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const payload = await response.json();
        const items = Array.isArray(payload.data) ? payload.data : [];
        readings.value = items
          .map(normalizeReading)
          .filter((item) => !shouldIgnoreReading(item));
        lastUpdated.value = new Date();
        apiReachable.value = true;
      } catch (error) {
        fetchError.value = `No se pudieron cargar los datos. ${error.message}`;
        apiReachable.value = false;
      } finally {
        loading.value = false;
      }
    };

    const parseMqttTopic = (topic) => {
      const match = topic.match(/^devices\/([^/]+)\/readings$/);
      return match ? match[1] : 'desconocido';
    };

    const buildLiveReadingFromMqtt = (topic, payload) => {
      const parsedPayload = JSON.parse(payload);
      const reading = normalizeReading({
        ...parsedPayload,
        _id: `mqtt-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
        deviceId: parsedPayload.deviceId || parseMqttTopic(topic),
        timestamp: parsedPayload.timestamp || new Date().toISOString()
      });
      return shouldIgnoreReading(reading) ? null : reading;
    };

    const mergeLiveReading = (reading) => {
      if (!reading) return;
      const deduped = readings.value.filter((item) => {
        const sameDevice = item.deviceId === reading.deviceId;
        const sameType = item.type === reading.type;
        const sameTimestamp = item.timestamp.toISOString() === reading.timestamp.toISOString();
        return !(sameDevice && sameType && sameTimestamp);
      });

      readings.value = [reading, ...deduped].slice(0, maxHistoryItems);
      mqttEvents.value = [reading, ...mqttEvents.value].slice(0, 80);
      mqttLastMessageAt.value = new Date();
      lastUpdated.value = new Date();
    };

    const connectMqtt = () => {
      if (!mqttConfig.value?.url || !window.mqtt) {
        mqttError.value = 'MQTT no disponible en el navegador.';
        return;
      }

      if (mqttClient) mqttClient.end(true);

      mqttError.value = '';
      mqttClient = window.mqtt.connect(mqttConfig.value.url, {
        username: mqttConfig.value.username,
        password: mqttConfig.value.password,
        clientId: mqttClientId,
        clean: true,
        connectTimeout: 4000,
        reconnectPeriod: 3000
      });

      mqttClient.on('connect', () => {
        mqttConnected.value = true;
        mqttError.value = '';
        mqttClient.subscribe(mqttConfig.value.topic, (error) => {
          if (error) mqttError.value = `Suscripcion MQTT fallida: ${error.message}`;
        });
      });

      mqttClient.on('reconnect', () => {
        mqttConnected.value = false;
      });

      mqttClient.on('close', () => {
        mqttConnected.value = false;
      });

      mqttClient.on('error', (error) => {
        mqttConnected.value = false;
        mqttError.value = `MQTT no disponible: ${error.message}`;
      });

      mqttClient.on('message', (topic, message) => {
        try {
          mergeLiveReading(buildLiveReadingFromMqtt(topic, message.toString()));
        } catch (error) {
          mqttError.value = `Mensaje MQTT invalido: ${error.message}`;
        }
      });
    };

    const latestReadingTimestamp = computed(() => readings.value[0]?.timestamp || null);

    const liveDataStatus = computed(() => {
      const latest = latestReadingTimestamp.value;
      if (!apiReachable.value) return { tone: 'offline', label: 'API' };
      if (!latest) return { tone: 'idle', label: 'API' };
      return { tone: Date.now() - latest.getTime() <= 30000 ? 'live' : 'stale', label: 'API' };
    });

    const mqttStatus = computed(() => {
      if (!mqttConnected.value) return { tone: 'offline', label: 'MQTT' };
      if (!mqttLastMessageAt.value) return { tone: 'idle', label: 'MQTT' };
      return { tone: Date.now() - mqttLastMessageAt.value.getTime() <= 30000 ? 'live' : 'stale', label: 'MQTT' };
    });

    const sortFloors = (items) =>
      [...items].sort((left, right) => Number(left) - Number(right));

    const sortRooms = (items) =>
      [...items].sort((left, right) => {
        const leftCorridor = /pasillo/i.test(left);
        const rightCorridor = /pasillo/i.test(right);

        if (leftCorridor && !rightCorridor) return -1;
        if (!leftCorridor && rightCorridor) return 1;

        const leftNumber = left.match(/\d+/)?.[0];
        const rightNumber = right.match(/\d+/)?.[0];

        if (leftNumber && rightNumber) return Number(leftNumber) - Number(rightNumber);
        if (leftNumber) return 1;
        if (rightNumber) return -1;

        return left.localeCompare(right, 'es');
      });

    const floors = computed(() =>
      ['all', ...sortFloors(new Set(readings.value.map((item) => item.floor).filter(Boolean)))]
    );

    const rooms = computed(() => {
      const byFloor = floorFilter.value === 'all'
        ? readings.value
        : readings.value.filter((item) => item.floor === floorFilter.value);
      return ['all', ...sortRooms(new Set(byFloor.map((item) => item.room).filter(Boolean)))];
    });

    watch(floorFilter, () => {
      roomFilter.value = 'all';
    });

    const filteredReadings = computed(() =>
      readings.value.filter((item) => {
        const floorMatches = floorFilter.value === 'all' || item.floor === floorFilter.value;
        const roomMatches = roomFilter.value === 'all' || item.room === roomFilter.value;
        return floorMatches && roomMatches;
      })
    );

    const latestByRoom = computed(() => {
      const map = new Map();

      for (const item of filteredReadings.value) {
        if (!map.has(item.room)) map.set(item.room, []);
        map.get(item.room).push(item);
      }

      return Array.from(map.entries())
        .map(([room, items]) => {
          const latestTemperature = items.find((entry) => entry.temperature !== null);
          const latestHumidity = items.find((entry) => entry.humidity !== null);
          const latestMotion = items.find((entry) => typeof entry.motion === 'boolean');
          const latestDoor = items.find((entry) => entry.type === 'RFID');

          return {
            room,
            floor: items[0]?.floor || '2',
            location: items[0]?.location || room,
            isCorridor: /pasillo/i.test(items[0]?.location || room),
            lastSeen: items[0]?.timestampLabel || 'Sin actividad',
            temperature: latestTemperature?.temperature ?? null,
            humidity: latestHumidity?.humidity ?? null,
            motion: latestMotion?.motion ?? null,
            doorEvent: latestDoor?.value ?? null,
            doorStatus: latestDoor?.value === 'ACCESO_DENEGADO' ? 'DENEGADO' : latestDoor?.value ? 'OK' : 'Sin evento',
            health: computeRoomHealth({
              temperature: latestTemperature?.temperature ?? null,
              humidity: latestHumidity?.humidity ?? null,
              motion: latestMotion?.motion ?? null
            })
          };
        })
        .sort((a, b) => a.room.localeCompare(b.room, 'es', { numeric: true }));
    });

    function computeRoomHealth(room) {
      const flags = [];
      if (room.temperature !== null && (room.temperature < anomalyRanges.temperature.min || room.temperature > anomalyRanges.temperature.max)) flags.push('temperatura');
      if (room.humidity !== null && (room.humidity < anomalyRanges.humidity.min || room.humidity > anomalyRanges.humidity.max)) flags.push('humedad');
      if (!flags.length) return { tone: 'ok', label: 'Estable' };
      if (flags.length === 1) return { tone: 'warn', label: `Revisar ${flags[0]}` };
      return { tone: 'alert', label: 'Atención inmediata' };
    }

    const kpis = computed(() => {
      const temperatureValues = filteredReadings.value.map((item) => item.temperature).filter((value) => typeof value === 'number');
      const humidityValues = filteredReadings.value.map((item) => item.humidity).filter((value) => typeof value === 'number');
      return [
        {
          label: 'Temperatura media',
          value: temperatureValues.length ? `${round(temperatureValues.reduce((sum, value) => sum + value, 0) / temperatureValues.length)} C` : 'Sin dato',
          helper: 'Sensores ambientales'
        },
        {
          label: 'Humedad media',
          value: humidityValues.length ? `${round(humidityValues.reduce((sum, value) => sum + value, 0) / humidityValues.length)} %` : 'Sin dato',
          helper: 'Lecturas del dia'
        }
      ];
    });

    const latestFilteredTimestamp = computed(() => filteredReadings.value[0]?.timestamp || null);

    const climateSeries = computed(() => {
      const latest = latestFilteredTimestamp.value;
      if (!latest) return [];

      const rangesMs = {
        '24h': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        '30d': 30 * 24 * 60 * 60 * 1000,
        '365d': 365 * 24 * 60 * 60 * 1000
      };

      const cutoff = new Date(latest.getTime() - rangesMs[climateWindow.value]);
      const bucketMap = new Map();
      const bucketType = climateWindow.value === '24h' ? 'hour' : climateWindow.value === '7d' ? 'day' : 'week';

      filteredReadings.value
        .filter((item) => (item.temperature !== null || item.humidity !== null) && item.timestamp >= cutoff)
        .slice()
        .sort((a, b) => a.timestamp - b.timestamp)
        .forEach((item) => {
          const date = new Date(item.timestamp);
          let key;
          let label;
          let timestamp;

          if (bucketType === 'hour') {
            timestamp = new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours());
            key = timestamp.toISOString();
            label = `${formatChartDate(timestamp)}, ${formatChartTime(timestamp)}`;
          } else if (bucketType === 'day') {
            timestamp = new Date(date.getFullYear(), date.getMonth(), date.getDate());
            key = timestamp.toISOString();
            label = formatChartDate(timestamp);
          } else {
            timestamp = new Date(date);
            timestamp.setDate(date.getDate() - ((date.getDay() + 6) % 7));
            timestamp.setHours(0, 0, 0, 0);
            key = timestamp.toISOString();
            label = `Semana ${formatChartDate(timestamp)}`;
          }

          const bucket = bucketMap.get(key) || {
            timestamp,
            label,
            temperatures: [],
            humidities: []
          };

          if (item.temperature !== null) bucket.temperatures.push(item.temperature);
          if (item.humidity !== null) bucket.humidities.push(item.humidity);
          bucketMap.set(key, bucket);
        });

      return Array.from(bucketMap.values())
        .map((item) => ({
          timestamp: item.timestamp,
          label: item.label,
          temperature: item.temperatures.length ? round(item.temperatures.reduce((sum, value) => sum + value, 0) / item.temperatures.length) : null,
          humidity: item.humidities.length ? round(item.humidities.reduce((sum, value) => sum + value, 0) / item.humidities.length) : null
        }))
        .slice(-24);
    });

    const activitySeries = computed(() => {
      const buckets = new Map();

      filteredReadings.value
        .filter((item) => item.type === 'PIR' && item.motion === true)
        .forEach((item) => {
          const hour = String(item.timestamp.getHours()).padStart(2, '0');
          buckets.set(hour, (buckets.get(hour) || 0) + 1);
        });

      return Array.from({ length: 24 }, (_, index) => {
        const hour = String(index).padStart(2, '0');
        return { label: `${hour}:00`, value: buckets.get(hour) || 0 };
      });
    });

    const lightUsageByZone = computed(() => {
      const pirEvents = filteredReadings.value
        .filter((item) => item.type === 'PIR' && typeof item.motion === 'boolean')
        .slice()
        .sort((a, b) => a.timestamp - b.timestamp);

      const activeByZone = new Map();
      const totalsByZone = new Map();

      for (const event of pirEvents) {
        const zoneKey = event.room;
        const currentStart = activeByZone.get(zoneKey);

        if (event.motion === true) {
          if (!currentStart) activeByZone.set(zoneKey, event.timestamp);
          continue;
        }

        if (event.motion === false && currentStart) {
          const durationMinutes = Math.max(0, (event.timestamp - currentStart) / 60000);
          totalsByZone.set(zoneKey, (totalsByZone.get(zoneKey) || 0) + durationMinutes);
          activeByZone.delete(zoneKey);
        }
      }

      const now = new Date();
      for (const [zoneKey, startTime] of activeByZone.entries()) {
        const durationMinutes = Math.max(0, (now - startTime) / 60000);
        totalsByZone.set(zoneKey, (totalsByZone.get(zoneKey) || 0) + durationMinutes);
      }

      return Array.from(totalsByZone.entries())
        .map(([label, minutes]) => {
          const watts = getLightPowerWatts(label);
          const kwh = round((minutes / 60) * (watts / 1000), 3);
          return { label, minutes: Math.round(minutes), watts, value: kwh };
        })
        .filter((item) => item.value > 0)
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);
    });

    const lightUsageByFloor = computed(() => {
      const floorTotals = new Map();

      for (const zone of lightUsageByZone.value) {
        const roomMatch = zone.label.match(/\b(\d{3,4})\b/);
        const floorMatch = zone.label.match(/P(\d+)/i);
        const floor = roomMatch
          ? roomMatch[1].slice(0, Math.max(roomMatch[1].length - 2, 1))
          : floorMatch?.[1] || '2';

        floorTotals.set(floor, (floorTotals.get(floor) || 0) + zone.value);
      }

      return Array.from(floorTotals.entries())
        .map(([label, value]) => ({ label: `Planta ${label}`, value: round(value, 3) }))
        .sort((a, b) => b.value - a.value);
    });

    const totalLightMinutes = computed(() =>
      lightUsageByZone.value.reduce((sum, item) => sum + item.minutes, 0)
    );

    const estimatedLightConsumption = computed(() =>
      round(lightUsageByZone.value.reduce((sum, item) => sum + item.value, 0), 3)
    );

    const singleLightZone = computed(() => (lightUsageByZone.value.length === 1 ? lightUsageByZone.value[0] : null));

    const singleFloorUsage = computed(() => (lightUsageByFloor.value.length === 1 ? lightUsageByFloor.value[0] : null));

    const analyticsHighlights = computed(() => {
      const temps = filteredReadings.value.filter((item) => item.temperature !== null).map((item) => item.temperature);
      const humidities = filteredReadings.value.filter((item) => item.humidity !== null).map((item) => item.humidity);
      const activeRooms = latestByRoom.value.filter((room) => room.motion === true).length;
      const reviewRooms = latestByRoom.value.filter((room) => room.health.tone !== 'ok').length;
      const comfortScore = Math.max(0, 100 - reviewRooms * 12 - Math.max(0, activeRooms - 1) * 8);
      const comfortTone = comfortScore === 100 ? 'ok' : 'alert';

      return [
        {
          label: 'Estado ambiental',
          value: `${comfortScore}%`,
          helper: reviewRooms ? `${reviewRooms} zonas a revisar` : 'Situación estable',
          tone: comfortTone
        },
        {
          label: 'Pico térmico',
          value: temps.length ? `${round(Math.max(...temps))} C` : 'Sin dato',
          helper: 'Máxima temperatura visible',
          tone: 'neutral'
        },
        {
          label: 'Pico de humedad',
          value: humidities.length ? `${round(Math.max(...humidities))} %` : 'Sin dato',
          helper: 'Máxima humedad visible',
          tone: 'neutral'
        },
        {
          label: 'Pico de movimiento',
          value: activitySeries.value.length ? `${Math.max(...activitySeries.value.map((item) => item.value))} eventos` : 'Sin dato',
          helper: 'Franja con mayor movimiento',
          tone: 'neutral'
        },
        {
          label: 'Gasto de luz energético',
          value: formatDuration(totalLightMinutes.value),
          helper: estimatedLightConsumption.value !== null ? `${estimatedLightConsumption.value} kWh estimados` : 'Sin dato',
          tone: 'neutral'
        }
      ];
    });

    const anomalies = computed(() =>
      filteredReadings.value
        .filter((item) => {
          const tempAnomaly = item.temperature !== null && (item.temperature < anomalyRanges.temperature.min || item.temperature > anomalyRanges.temperature.max);
          const humidityAnomaly = item.humidity !== null && (item.humidity < anomalyRanges.humidity.min || item.humidity > anomalyRanges.humidity.max);
          return tempAnomaly || humidityAnomaly;
        })
        .slice(0, 20)
        .map((item) => {
          const reasons = [];
          if (item.temperature !== null && (item.temperature < 18 || item.temperature > 28)) reasons.push(`Temp ${item.temperature} C`);
          if (item.humidity !== null && (item.humidity < 30 || item.humidity > 70)) reasons.push(`Humedad ${item.humidity} %`);
          return {
            room: item.room,
            floor: item.floor,
            timestampLabel: item.timestampLabel,
            reasons: reasons.join(' · '),
            displayType: item.displayType,
            severity: reasons.length > 1 ? 'high' : 'medium'
          };
        })
    );

    const exportCsv = async (mode) => {
      try {
        exporting.value = true;
        const source = mode === 'filtered' ? filteredReadings.value : readings.value;
        const rows = source.map((item) => ({
          timestamp: item.timestamp.toISOString(),
          floor: item.floor,
          room: item.room,
          location: item.location,
          deviceId: item.deviceId,
          type: item.displayType,
          temperature: item.temperature ?? '',
          humidity: item.humidity ?? '',
          motion: typeof item.motion === 'boolean' ? item.motion : '',
          value: item.value ?? ''
        }));

        const header = Object.keys(rows[0] || {
          timestamp: '',
          floor: '',
          room: '',
          location: '',
          deviceId: '',
          type: '',
          temperature: '',
          humidity: '',
          motion: '',
          value: ''
        });

        const csv = [
          header.join(','),
          ...rows.map((row) => header.map((key) => `"${String(row[key] ?? '').replace(/"/g, '""')}"`).join(','))
        ].join('\n');

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `hotel-iot-${mode}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`;
        link.click();
        URL.revokeObjectURL(url);
      } finally {
        exporting.value = false;
      }
    };

    onMounted(async () => {
      await loadBackendConfig();
      await loadReadings();
      connectMqtt();
      timerId = window.setInterval(loadReadings, refreshIntervalMs);
    });

    onBeforeUnmount(() => {
      if (timerId) window.clearInterval(timerId);
      if (mqttClient) mqttClient.end(true);
    });

    return {
      activitySeries,
      accessLabel,
      analyticsHighlights,
      anomalyRanges,
      anomalies,
      backendOrigin,
      climateSeries,
      climateWindow,
      climateWindowOptions,
      displayType,
      estimatedLightConsumption,
      exportCsv,
      exporting,
      fetchError,
      filteredReadings,
      floorFilter,
      floors,
      formatDuration,
      kpis,
      liveDataStatus,
      latestByRoom,
      lightUsageByFloor,
      lightUsageByZone,
      loading,
      mqttEvents,
      mqttStatus,
      refreshIntervalMs,
      roomFilter,
      rooms,
      singleFloorUsage,
      singleLightZone,
      totalLightMinutes,
      statusTitle,
      tab
    };
  },
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div>
          <p class="eyebrow">Hotel</p>
          <h1>Panel de Control Hotel</h1>
          <p class="lede">Monitorización en tiempo real y analítica operativa por planta y zona.</p>
        </div>

        <div class="filters">
          <label>
            <span>Planta</span>
            <select v-model="floorFilter">
              <option value="all">Todas</option>
              <option v-for="floor in floors.filter((item) => item !== 'all')" :key="floor" :value="floor">
                {{ floor }}
              </option>
            </select>
          </label>

          <label>
            <span>Habitación</span>
            <select v-model="roomFilter">
              <option value="all">Todas</option>
              <option v-for="room in rooms.filter((item) => item !== 'all')" :key="room" :value="room">
                {{ room }}
              </option>
            </select>
          </label>
        </div>

        <div class="actions">
          <button class="button secondary" @click="exportCsv('filtered')" :disabled="exporting">
            Descargar vista CSV
          </button>
          <button class="button ghost" @click="exportCsv('history')" :disabled="exporting">
            Descargar histórico CSV
          </button>
        </div>
      </aside>

      <main class="main">
        <header class="topbar">
          <div class="tabs">
            <button :class="['tab', { active: tab === 'operations' }]" @click="tab = 'operations'">Operación</button>
            <button :class="['tab', { active: tab === 'analytics' }]" @click="tab = 'analytics'">Analítica</button>
          </div>

          <div class="status-wrap">
            <div :class="['status-pill', liveDataStatus.tone]" :title="statusTitle('API', liveDataStatus.tone)">
              <span class="dot"></span>
              <strong>{{ liveDataStatus.label }}</strong>
            </div>
            <div :class="['status-pill', mqttStatus.tone]" :title="statusTitle('MQTT', mqttStatus.tone)">
              <span class="dot"></span>
              <strong>{{ mqttStatus.label }}</strong>
            </div>
          </div>
        </header>

        <section v-if="fetchError" class="warning">{{ fetchError }}</section>

        <section class="kpi-grid">
          <article v-for="kpi in kpis" :key="kpi.label" class="kpi-card">
            <span>{{ kpi.label }}</span>
            <strong>{{ kpi.value }}</strong>
          </article>
        </section>

        <section v-if="tab === 'operations'" class="panel-stack">
          <section class="panel">
            <div class="panel-heading">
              <div>
                <p class="panel-kicker">Tiempo real</p>
                <h2>Estado por zona</h2>
              </div>
              <span>{{ latestByRoom.length }} zonas visibles</span>
            </div>

            <div v-if="loading" class="empty-state">Cargando telemetría del hotel...</div>
            <div v-else-if="!latestByRoom.length" class="empty-state">No hay lecturas para los filtros activos.</div>

            <div v-else :class="['room-grid', { single: latestByRoom.length === 1 }]">
              <article v-for="room in latestByRoom" :key="room.room" :class="['room-card', room.health.tone]">
                <div class="room-header">
                  <div>
                    <p>Planta {{ room.floor }}</p>
                    <h3>{{ room.room }}</h3>
                  </div>
                  <span :class="['badge', room.health.tone]">{{ room.health.label }}</span>
                </div>

                <div class="metrics">
                  <div>
                    <span>Temperatura</span>
                    <strong>{{ room.temperature !== null ? room.temperature + ' C' : 'Sin dato' }}</strong>
                  </div>
                  <div>
                    <span>Humedad</span>
                    <strong>{{ room.humidity !== null ? room.humidity + ' %' : 'Sin dato' }}</strong>
                  </div>
                  <div>
                    <span>Movimiento</span>
                    <strong>{{ room.motion === null ? 'Sin dato' : room.motion ? 'Detectado' : 'Reposo' }}</strong>
                  </div>
                  <div v-if="!room.isCorridor">
                    <span>Puerta</span>
                    <strong>{{ room.doorStatus }}</strong>
                  </div>
                </div>
              </article>
            </div>
          </section>

          <section class="panel">
            <div class="panel-heading">
              <div>
                <p class="panel-kicker">Histórico</p>
                <h2>Últimas lecturas recibidas</h2>
              </div>
              <span>{{ filteredReadings.length }} eventos</span>
            </div>

            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Planta</th>
                    <th>Zona</th>
                    <th>Tipo</th>
                    <th>Dispositivo</th>
                    <th>Dato</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in filteredReadings.slice(0, 20)" :key="item._id || item.timestamp.toISOString() + item.deviceId">
                    <td>{{ item.timestampLabel }}</td>
                    <td>{{ item.floor }}</td>
                    <td>{{ item.room }}</td>
                    <td>{{ item.displayType }}</td>
                    <td>{{ item.deviceId }}</td>
                    <td>
                      <span v-if="item.temperature !== null">Temp {{ item.temperature }} C</span>
                      <span v-else-if="item.humidity !== null">Hum {{ item.humidity }} %</span>
                      <span v-else-if="item.type === 'RFID'">{{ accessLabel(item.value) }}</span>
                      <span v-else-if="typeof item.motion === 'boolean'">Movimiento {{ item.motion ? 'Detectado' : 'Reposo' }}</span>
                      <span v-else>{{ item.value ?? 'Sin dato' }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="panel">
            <div class="panel-heading">
              <div>
                <p class="panel-kicker">MQTT en vivo</p>
                <h2>Eventos de la sesión</h2>
              </div>
              <span>{{ mqttEvents.length }} capturados</span>
            </div>

            <div v-if="!mqttEvents.length" class="empty-state">
              El panel está escuchando MQTT, pero todavía no han llegado mensajes nuevos en esta sesión.
            </div>

            <div v-else class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Zona</th>
                    <th>Tipo</th>
                    <th>Dispositivo</th>
                    <th>Dato</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in mqttEvents.slice(0, 15)" :key="item._id">
                    <td>{{ item.timestampLabel }}</td>
                    <td>{{ item.room }}</td>
                    <td>{{ item.displayType }}</td>
                    <td>{{ item.deviceId }}</td>
                    <td>
                      <span v-if="item.temperature !== null">Temp {{ item.temperature }} C</span>
                      <span v-else-if="item.humidity !== null">Hum {{ item.humidity }} %</span>
                      <span v-else-if="item.type === 'RFID'">{{ accessLabel(item.value) }}</span>
                      <span v-else-if="typeof item.motion === 'boolean'">Movimiento {{ item.motion ? 'Detectado' : 'Reposo' }}</span>
                      <span v-else>{{ item.value ?? 'Sin dato' }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </section>

        <section v-else class="panel-stack analytics-grid">
          <section class="analytics-strip full-span">
            <article v-for="item in analyticsHighlights" :key="item.label" :class="['insight-card', item.tone || 'neutral']">
              <span>{{ item.label }}</span>
              <strong>{{ item.value }}</strong>
              <small>{{ item.helper }}</small>
            </article>
          </section>

          <section class="panel full-span">
            <div class="panel-heading">
              <div>
                <p class="panel-kicker">Tendencias</p>
                <h2>Estado ambiental</h2>
              </div>
              <div class="panel-actions">
                <span>Media temporal</span>
                <select v-model="climateWindow" class="mini-select">
                  <option v-for="option in climateWindowOptions" :key="option.value" :value="option.value">
                    {{ option.label }}
                  </option>
                </select>
              </div>
            </div>
            <div v-if="climateSeries.length" class="chart-card">
              <D3LineChart :series="climateSeries" />
            </div>
            <div v-else class="empty-state">No hay suficientes datos ambientales para dibujar tendencias útiles.</div>
          </section>

          <section class="panel full-span">
            <div class="panel-heading">
              <div>
                <p class="panel-kicker">Actividad</p>
                <h2>Picos de movimiento</h2>
              </div>
              <span>Eventos de movimiento por franja horaria</span>
            </div>
            <div v-if="activitySeries.length" class="chart-card compact">
              <D3BarChart :series="activitySeries" value-label="eventos de movimiento" />
            </div>
            <div v-else class="empty-state">Todavía no hay suficiente actividad de movimiento para detectar franjas de ocupación.</div>
          </section>

          <div class="analytics-pair full-span">
            <section class="panel">
              <div class="panel-heading">
                <div>
                  <p class="panel-kicker">Consumo de luz</p>
                  <h2>Gasto de luz energético</h2>
                </div>
                <span>{{ totalLightMinutes ? totalLightMinutes + ' min' : 'Sin datos' }}</span>
              </div>
              <div class="panel-subcopy">
                Estimación basada en tramos de movimiento detectado hasta reposo. Referencia: 48 W por habitación y 180 W por pasillo.
              </div>
              <div v-if="singleLightZone" class="single-summary-card">
                <div class="summary-chip">
                  <span>Zona</span>
                  <strong>{{ singleLightZone.label }}</strong>
                </div>
                <div class="summary-chip">
                  <span>Consumo</span>
                  <strong>{{ singleLightZone.value }} kWh</strong>
                </div>
                <div class="summary-chip">
                  <span>Tiempo estimado</span>
                  <strong>{{ singleLightZone.minutes }} min</strong>
                </div>
              </div>
              <div v-else-if="lightUsageByZone.length" class="chart-card compact">
                <D3BarChart :series="lightUsageByZone" value-label="kWh estimados" />
              </div>
              <div v-else class="empty-state">Todavía no hay suficiente histórico de movimiento para estimar tiempo de luz encendida.</div>
            </section>

            <section class="panel">
              <div class="panel-heading">
                <div>
                  <p class="panel-kicker">Resumen de gasto</p>
                  <h2>Distribución por planta</h2>
                </div>
                <span>{{ estimatedLightConsumption !== null ? estimatedLightConsumption + ' kWh' : 'Sin dato' }}</span>
              </div>
              <div v-if="singleFloorUsage" class="single-summary-card single-floor-summary">
                <div class="summary-chip">
                  <span>Planta</span>
                  <strong>{{ singleFloorUsage.label }}</strong>
                </div>
                <div class="summary-chip">
                  <span>Consumo total</span>
                  <strong>{{ singleFloorUsage.value }} kWh</strong>
                </div>
              </div>
              <div v-else-if="lightUsageByFloor.length" class="mini-list">
                <article v-for="item in lightUsageByFloor" :key="item.label" class="mini-row">
                  <span>{{ item.label }}</span>
                  <strong>{{ item.value }} kWh</strong>
                </article>
              </div>
              <div v-else class="empty-state">Aún no hay suficientes sesiones de movimiento para repartir el gasto por planta.</div>
            </section>
          </div>

          <section class="panel full-span">
            <div class="panel-heading">
              <div>
                <p class="panel-kicker">Anomalías</p>
                <h2>Anomalías</h2>
              </div>
              <span>{{ anomalies.length }} incidencias · Temp {{ anomalyRanges.temperature.min }}-{{ anomalyRanges.temperature.max }} C · Hum {{ anomalyRanges.humidity.min }}-{{ anomalyRanges.humidity.max }} %</span>
            </div>
            <div v-if="!anomalies.length" class="empty-state">No se han detectado anomalías con los umbrales actuales.</div>
            <div v-else class="anomaly-list">
              <article v-for="anomaly in anomalies" :key="anomaly.timestampLabel + anomaly.room + anomaly.displayType" :class="['anomaly-card', anomaly.severity]">
                <div>
                  <p>{{ anomaly.room }} · Planta {{ anomaly.floor }}</p>
                  <h3>{{ anomaly.reasons }}</h3>
                </div>
                <div class="anomaly-meta">
                  <span>{{ anomaly.displayType }}</span>
                  <span>{{ anomaly.timestampLabel }}</span>
                </div>
              </article>
            </div>
          </section>
        </section>
      </main>
    </div>
  `
}).mount('#app');
