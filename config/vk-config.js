module.exports = {
    // Основные настройки VK приложения
    app: {
        id: process.env.VK_APP_ID,
        secret: process.env.VK_APP_SECRET,
        serviceKey: process.env.VK_SERVICE_KEY,
        version: '5.131'
    },

    // Настройки OAuth
    oauth: {
        redirectUri: process.env.VK_REDIRECT_URI || 'http://localhost:3000/auth/callback',
        scope: 'offline,wall,photos',
        responseType: 'code'
    },

    // Настройки API
    api: {
        baseUrl: 'https://api.vk.com/method',
        timeout: 10000,
        retries: 3
    },

    // Настройки приложения
    appSettings: {
        name: 'Генератор Приглашений',
        description: 'Создавайте красивые персонализированные приглашения',
        category: 'Развлечения',
        platform: 'web'
    },

    // Настройки безопасности
    security: {
        stateLength: 32,
        tokenExpiry: 86400, // 24 часа
        maxRequestsPerMinute: 60
    },

    // Настройки изображений
    images: {
        maxWidth: parseInt(process.env.CANVAS_WIDTH) || 800,
        maxHeight: parseInt(process.env.CANVAS_HEIGHT) || 600,
        quality: 0.9,
        format: 'png'
    },

    // Настройки шаринга
    sharing: {
        defaultMessage: 'Посмотрите мое приглашение!',
        enableWallPost: true,
        enableDirectMessage: false
    },

    // Настройки уведомлений
    notifications: {
        enablePush: false,
        enableEmail: false,
        defaultLanguage: 'ru'
    },

    // Настройки кэширования
    cache: {
        enabled: true,
        ttl: 3600, // 1 час
        maxSize: 100
    },

    // Настройки логирования
    logging: {
        level: process.env.LOG_LEVEL || 'info',
        enableFileLogging: false,
        logFile: 'vk-app.log'
    },

    // Настройки мониторинга
    monitoring: {
        enableMetrics: true,
        enableHealthCheck: true,
        healthCheckInterval: 300000 // 5 минут
    },

    // Настройки для разработки
    development: {
        mockAuth: process.env.NODE_ENV === 'development',
        debugMode: process.env.NODE_ENV === 'development',
        enableHotReload: process.env.NODE_ENV === 'development'
    }
};