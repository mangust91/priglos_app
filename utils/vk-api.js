const axios = require('axios');

class VKAPI {
    constructor() {
        this.appId = process.env.VK_APP_ID;
        this.appSecret = process.env.VK_APP_SECRET;
        this.serviceKey = process.env.VK_SERVICE_KEY;
        this.apiVersion = '5.131';
        this.baseURL = 'https://api.vk.com/method';
    }

    /**
     * Проверка валидности токена пользователя
     * @param {string} accessToken - Токен доступа пользователя
     * @returns {Promise<Object>} - Информация о пользователе
     */
    async validateToken(accessToken) {
        try {
            const response = await axios.get(`${this.baseURL}/users.get`, {
                params: {
                    access_token: accessToken,
                    v: this.apiVersion,
                    fields: 'id,first_name,last_name,photo_100,screen_name'
                }
            });

            if (response.data.response && response.data.response.length > 0) {
                return {
                    valid: true,
                    user: response.data.response[0]
                };
            } else {
                return { valid: false, error: 'Неверный токен' };
            }
        } catch (error) {
            console.error('Ошибка валидации токена VK:', error.response?.data || error.message);
            return { valid: false, error: 'Ошибка проверки токена' };
        }
    }

    /**
     * Получение информации о пользователе
     * @param {string} accessToken - Токен доступа
     * @param {string} userId - ID пользователя
     * @returns {Promise<Object>} - Информация о пользователе
     */
    async getUserInfo(accessToken, userId) {
        try {
            const response = await axios.get(`${this.baseURL}/users.get`, {
                params: {
                    user_ids: userId,
                    access_token: accessToken,
                    v: this.apiVersion,
                    fields: 'id,first_name,last_name,photo_100,screen_name,status'
                }
            });

            if (response.data.response && response.data.response.length > 0) {
                return {
                    success: true,
                    user: response.data.response[0]
                };
            } else {
                return { success: false, error: 'Пользователь не найден' };
            }
        } catch (error) {
            console.error('Ошибка получения информации о пользователе:', error.response?.data || error.message);
            return { success: false, error: 'Ошибка получения данных пользователя' };
        }
    }

    /**
     * Публикация записи на стену пользователя
     * @param {string} accessToken - Токен доступа
     * @param {string} message - Текст сообщения
     * @param {string} attachment - Вложение (например, фото)
     * @returns {Promise<Object>} - Результат публикации
     */
    async postToWall(accessToken, message, attachment = '') {
        try {
            const response = await axios.post(`${this.baseURL}/wall.post`, {
                access_token: accessToken,
                v: this.apiVersion,
                message: message,
                attachments: attachment
            });

            if (response.data.response && response.data.response.post_id) {
                return {
                    success: true,
                    postId: response.data.response.post_id
                };
            } else {
                return { success: false, error: 'Не удалось опубликовать запись' };
            }
        } catch (error) {
            console.error('Ошибка публикации на стену:', error.response?.data || error.message);
            return { success: false, error: 'Ошибка публикации' };
        }
    }

    /**
     * Загрузка изображения на сервер VK
     * @param {string} accessToken - Токен доступа
     * @param {Buffer} imageBuffer - Буфер изображения
     * @param {string} filename - Имя файла
     * @returns {Promise<Object>} - Результат загрузки
     */
    async uploadImage(accessToken, imageBuffer, filename) {
        try {
            // Получаем адрес для загрузки
            const uploadResponse = await axios.get(`${this.baseURL}/photos.getWallUploadServer`, {
                params: {
                    access_token: accessToken,
                    v: this.apiVersion
                }
            });

            if (!uploadResponse.data.response || !uploadResponse.data.response.upload_url) {
                return { success: false, error: 'Не удалось получить адрес для загрузки' };
            }

            const uploadUrl = uploadResponse.data.response.upload_url;

            // Загружаем файл
            const formData = new FormData();
            formData.append('photo', imageBuffer, {
                filename: filename,
                contentType: 'image/png'
            });

            const uploadResult = await axios.post(uploadUrl, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            if (uploadResult.data.photo) {
                // Сохраняем фото на сервере VK
                const saveResponse = await axios.post(`${this.baseURL}/photos.saveWallPhoto`, {
                    access_token: accessToken,
                    v: this.apiVersion,
                    photo: uploadResult.data.photo,
                    server: uploadResult.data.server,
                    hash: uploadResult.data.hash
                });

                if (saveResponse.data.response && saveResponse.data.response.length > 0) {
                    const photo = saveResponse.data.response[0];
                    return {
                        success: true,
                        photoId: photo.id,
                        ownerId: photo.owner_id,
                        attachment: `photo${photo.owner_id}_${photo.id}`
                    };
                }
            }

            return { success: false, error: 'Не удалось сохранить изображение' };
        } catch (error) {
            console.error('Ошибка загрузки изображения:', error.response?.data || error.message);
            return { success: false, error: 'Ошибка загрузки изображения' };
        }
    }

    /**
     * Создание OAuth URL для авторизации
     * @param {string} redirectUri - URI для перенаправления
     * @param {string} state - Состояние для безопасности
     * @returns {string} - URL для авторизации
     */
    getAuthUrl(redirectUri, state = '') {
        const params = new URLSearchParams({
            client_id: this.appId,
            redirect_uri: redirectUri,
            scope: 'offline,wall,photos',
            response_type: 'code',
            v: this.apiVersion
        });

        if (state) {
            params.append('state', state);
        }

        return `https://oauth.vk.com/authorize?${params.toString()}`;
    }

    /**
     * Обмен кода авторизации на токен доступа
     * @param {string} code - Код авторизации
     * @param {string} redirectUri - URI для перенаправления
     * @returns {Promise<Object>} - Результат обмена
     */
    async exchangeCodeForToken(code, redirectUri) {
        try {
            const response = await axios.post('https://oauth.vk.com/access_token', {
                client_id: this.appId,
                client_secret: this.appSecret,
                redirect_uri: redirectUri,
                code: code
            });

            if (response.data.access_token) {
                return {
                    success: true,
                    accessToken: response.data.access_token,
                    userId: response.data.user_id,
                    expiresIn: response.data.expires_in
                };
            } else {
                return { success: false, error: 'Не удалось получить токен' };
            }
        } catch (error) {
            console.error('Ошибка обмена кода на токен:', error.response?.data || error.message);
            return { success: false, error: 'Ошибка авторизации' };
        }
    }

    /**
     * Проверка прав доступа приложения
     * @param {string} accessToken - Токен доступа
     * @returns {Promise<Object>} - Права доступа
     */
    async checkPermissions(accessToken) {
        try {
            const response = await axios.get(`${this.baseURL}/account.getAppPermissions`, {
                params: {
                    access_token: accessToken,
                    v: this.apiVersion
                }
            });

            if (response.data.response) {
                return {
                    success: true,
                    permissions: response.data.response
                };
            } else {
                return { success: false, error: 'Не удалось получить права доступа' };
            }
        } catch (error) {
            console.error('Ошибка проверки прав доступа:', error.response?.data || error.message);
            return { success: false, error: 'Ошибка проверки прав' };
        }
    }
}

module.exports = new VKAPI();