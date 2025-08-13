const express = require('express');
const router = express.Router();

// Проверка авторизации пользователя
router.get('/check', (req, res) => {
    const { access_token, user_id } = req.query;
    
    if (!access_token || !user_id) {
        return res.status(401).json({ 
            authorized: false, 
            message: 'Требуется авторизация через VK' 
        });
    }

    // В реальном приложении здесь должна быть проверка токена через VK API
    // Для демонстрации просто возвращаем успех
    res.json({
        authorized: true,
        user_id: user_id,
        access_token: access_token
    });
});

// Получение информации о пользователе
router.get('/user', async (req, res) => {
    const { access_token, user_id } = req.query;
    
    if (!access_token || !user_id) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }

    try {
        // В реальном приложении здесь должен быть запрос к VK API
        // для получения информации о пользователе
        const userInfo = {
            id: user_id,
            first_name: 'Пользователь',
            last_name: 'VK',
            photo_100: 'https://vk.com/images/camera_100.png'
        };

        res.json(userInfo);
    } catch (error) {
        console.error('Ошибка получения информации о пользователе:', error);
        res.status(500).json({ error: 'Не удалось получить информацию о пользователе' });
    }
});

module.exports = router;