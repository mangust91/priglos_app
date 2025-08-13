const express = require('express');
const path = require('path');
const fs = require('fs');
const router = express.Router();

// Генерация изображения-приглашения
router.post('/generate', async (req, res) => {
    try {
        const { name, date, text, access_token, user_id } = req.body;

        // Проверяем обязательные поля
        if (!name || !date || !text) {
            return res.status(400).json({ 
                error: 'Все поля обязательны для заполнения' 
            });
        }

        if (!access_token || !user_id) {
            return res.status(401).json({ 
                error: 'Требуется авторизация' 
            });
        }

        // Получаем base64 изображение с клиента
        const { imageData } = req.body;
        
        if (!imageData) {
            return res.status(400).json({ 
                error: 'Данные изображения не получены' 
            });
        }

        // Убираем префикс data:image/png;base64, если есть
        const base64Data = imageData.replace(/^data:image\/png;base64,/, '');
        
        // Конвертируем base64 в буфер
        const buffer = Buffer.from(base64Data, 'base64');

        // Создаем уникальное имя файла
        const filename = `invitation_${user_id}_${Date.now()}.png`;
        const filepath = path.join(__dirname, '../public/generated', filename);

        // Создаем директорию если её нет
        const dir = path.dirname(filepath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        // Сохраняем файл
        fs.writeFileSync(filepath, buffer);

        res.json({
            success: true,
            filename: filename,
            downloadUrl: `/generated/${filename}`,
            message: 'Приглашение успешно создано!'
        });

    } catch (error) {
        console.error('Ошибка генерации приглашения:', error);
        res.status(500).json({ 
            error: 'Не удалось создать приглашение' 
        });
    }
});

// Скачивание изображения
router.get('/download/:filename', (req, res) => {
    const { filename } = req.params;
    const filepath = path.join(__dirname, '../public/generated', filename);

    if (!fs.existsSync(filepath)) {
        return res.status(404).json({ error: 'Файл не найден' });
    }

    res.download(filepath, `приглашение_${filename}`);
});

// Получение списка созданных приглашений пользователя
router.get('/user/:user_id', (req, res) => {
    const { user_id } = req.params;
    const generatedDir = path.join(__dirname, '../public/generated');

    try {
        if (!fs.existsSync(generatedDir)) {
            return res.json({ invitations: [] });
        }

        const files = fs.readdirSync(generatedDir);
        const userInvitations = files
            .filter(file => file.startsWith(`invitation_${user_id}_`))
            .map(file => ({
                filename: file,
                downloadUrl: `/generated/${file}`,
                createdAt: fs.statSync(path.join(generatedDir, file)).mtime
            }))
            .sort((a, b) => b.createdAt - a.createdAt);

        res.json({ invitations: userInvitations });
    } catch (error) {
        console.error('Ошибка получения списка приглашений:', error);
        res.status(500).json({ error: 'Не удалось получить список приглашений' });
    }
});

module.exports = router;