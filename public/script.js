class VKInvitationApp {
    constructor() {
        this.currentUser = null;
        this.currentInvitation = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkAuth();
        this.setDefaultDate();
    }

    bindEvents() {
        // Кнопка авторизации VK
        document.getElementById('vk-auth-btn').addEventListener('click', () => {
            this.initVKAuth();
        });

        // Форма создания приглашения
        document.getElementById('invitation-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createInvitation();
        });

        // Кнопки предварительного просмотра
        document.getElementById('download-btn').addEventListener('click', () => {
            this.downloadInvitation();
        });

        document.getElementById('share-btn').addEventListener('click', () => {
            this.showShareModal();
        });

        document.getElementById('new-invitation-btn').addEventListener('click', () => {
            this.resetForm();
        });

        // Модальное окно шаринга
        document.querySelectorAll('.share-option').forEach(option => {
            option.addEventListener('click', (e) => {
                const platform = e.currentTarget.dataset.platform;
                this.shareInvitation(platform);
            });
        });

        // Закрытие модального окна
        document.querySelector('.close').addEventListener('click', () => {
            this.hideShareModal();
        });

        // Закрытие модального окна по клику вне его
        document.getElementById('share-modal').addEventListener('click', (e) => {
            if (e.target.id === 'share-modal') {
                this.hideShareModal();
            }
        });
    }

    setDefaultDate() {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const dateInput = document.getElementById('date');
        dateInput.value = tomorrow.toISOString().split('T')[0];
        dateInput.min = today.toISOString().split('T')[0];
    }

    checkAuth() {
        // Проверяем параметры URL для авторизации VK
        const urlParams = new URLSearchParams(window.location.search);
        const accessToken = urlParams.get('access_token');
        const userId = urlParams.get('user_id');

        if (accessToken && userId) {
            this.authenticateUser(accessToken, userId);
        }
    }

    initVKAuth() {
        // В реальном приложении здесь должна быть интеграция с VK OAuth
        // Для демонстрации используем имитацию авторизации
        
        // Показываем загрузку
        this.showLoading();
        
        // Имитируем процесс авторизации
        setTimeout(() => {
            this.hideLoading();
            
            // Создаем тестовые данные пользователя
            const mockUser = {
                id: '12345',
                access_token: 'mock_token_' + Date.now(),
                first_name: 'Тестовый',
                last_name: 'Пользователь'
            };
            
            this.authenticateUser(mockUser.access_token, mockUser.id);
            this.showNotification('Авторизация прошла успешно!', 'success');
        }, 2000);
    }

    authenticateUser(accessToken, userId) {
        this.currentUser = {
            id: userId,
            access_token: accessToken
        };

        // Сохраняем данные в localStorage
        localStorage.setItem('vk_user', JSON.stringify(this.currentUser));

        // Скрываем секцию авторизации и показываем основную
        document.getElementById('auth-section').style.display = 'none';
        document.getElementById('main-section').style.display = 'block';

        // Загружаем историю приглашений
        this.loadUserInvitations();
    }

    async createInvitation() {
        if (!this.currentUser) {
            this.showNotification('Требуется авторизация', 'error');
            return;
        }

        const formData = new FormData(document.getElementById('invitation-form'));
        const invitationData = {
            name: formData.get('name'),
            date: formData.get('date'),
            text: formData.get('text'),
            access_token: this.currentUser.access_token,
            user_id: this.currentUser.id
        };

        // Валидация
        if (!invitationData.name.trim() || !invitationData.date || !invitationData.text.trim()) {
            this.showNotification('Пожалуйста, заполните все поля', 'error');
            return;
        }

        this.showLoading();

        try {
            // Генерируем изображение на клиенте
            const imageData = this.generateInvitationImage(invitationData);
            
            // Добавляем данные изображения к запросу
            invitationData.imageData = imageData;

            const response = await fetch('/api/invitation/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(invitationData)
            });

            const result = await response.json();

            if (result.success) {
                this.currentInvitation = result;
                this.showPreview(result.downloadUrl);
                this.showNotification(result.message, 'success');
                this.loadUserInvitations(); // Обновляем историю
            } else {
                throw new Error(result.error || 'Не удалось создать приглашение');
            }
        } catch (error) {
            console.error('Ошибка создания приглашения:', error);
            this.showNotification(error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    generateInvitationImage(data) {
        // Создаем canvas элемент
        const canvas = document.createElement('canvas');
        const width = 800;
        const height = 600;
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');

        // Заполняем фон
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(1, '#764ba2');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        // Добавляем декоративные элементы
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.beginPath();
        ctx.arc(width * 0.8, height * 0.2, 100, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(width * 0.2, height * 0.8, 80, 0, Math.PI * 2);
        ctx.fill();

        // Настройка текста
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.font = 'bold 48px Roboto, Arial, sans-serif';

        // Заголовок
        ctx.fillText('ПРИГЛАШЕНИЕ', width / 2, height * 0.25);

        // Имя
        ctx.font = '36px Roboto, Arial, sans-serif';
        ctx.fillText(`Дорогой(ая) ${data.name}!`, width / 2, height * 0.4);

        // Дата
        ctx.font = '28px Roboto, Arial, sans-serif';
        ctx.fillText(`Дата: ${data.date}`, width / 2, height * 0.55);

        // Текст приглашения
        ctx.font = '24px Roboto, Arial, sans-serif';
        const words = data.text.split(' ');
        let line = '';
        let y = height * 0.7;
        
        for (let word of words) {
            const testLine = line + word + ' ';
            const metrics = ctx.measureText(testLine);
            
            if (metrics.width > width * 0.8) {
                ctx.fillText(line, width / 2, y);
                line = word + ' ';
                y += 35;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, width / 2, y);

        // Подпись
        ctx.font = '20px Roboto, Arial, sans-serif';
        ctx.fillText('Создано в VK', width / 2, height * 0.9);

        // Конвертируем в base64
        return canvas.toDataURL('image/png');
    }

    showPreview(imageUrl) {
        const previewSection = document.getElementById('preview-section');
        const previewImage = document.getElementById('preview-image');
        
        previewImage.src = imageUrl;
        previewSection.style.display = 'block';
        
        // Плавная анимация появления
        previewSection.classList.add('fade-in');
        
        // Прокручиваем к предварительному просмотру
        previewSection.scrollIntoView({ behavior: 'smooth' });
    }

    downloadInvitation() {
        if (!this.currentInvitation) return;

        const link = document.createElement('a');
        link.href = this.currentInvitation.downloadUrl;
        link.download = `приглашение_${this.currentInvitation.filename}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.showNotification('Приглашение скачивается...', 'success');
    }

    showShareModal() {
        document.getElementById('share-modal').style.display = 'flex';
    }

    hideShareModal() {
        document.getElementById('share-modal').style.display = 'none';
    }

    shareInvitation(platform) {
        if (!this.currentInvitation) return;

        switch (platform) {
            case 'vk':
                // Открываем VK в новом окне для шаринга
                const vkShareUrl = `https://vk.com/share.php?url=${encodeURIComponent(window.location.origin + this.currentInvitation.downloadUrl)}&title=${encodeURIComponent('Приглашение')}&description=${encodeURIComponent('Посмотрите мое приглашение!')}`;
                window.open(vkShareUrl, '_blank', 'width=600,height=400');
                break;
                
            case 'copy':
                // Копируем ссылку в буфер обмена
                const shareUrl = window.location.origin + this.currentInvitation.downloadUrl;
                navigator.clipboard.writeText(shareUrl).then(() => {
                    this.showNotification('Ссылка скопирована в буфер обмена!', 'success');
                }).catch(() => {
                    // Fallback для старых браузеров
                    const textArea = document.createElement('textarea');
                    textArea.value = shareUrl;
                    document.body.appendChild(textArea);
                    textArea.select();
                    document.execCommand('copy');
                    document.body.removeChild(textArea);
                    this.showNotification('Ссылка скопирована в буфер обмена!', 'success');
                });
                break;
        }

        this.hideShareModal();
    }

    resetForm() {
        document.getElementById('invitation-form').reset();
        this.setDefaultDate();
        document.getElementById('preview-section').style.display = 'none';
        this.currentInvitation = null;
        
        // Прокручиваем к форме
        document.getElementById('invitation-form').scrollIntoView({ behavior: 'smooth' });
    }

    async loadUserInvitations() {
        if (!this.currentUser) return;

        try {
            const response = await fetch(`/api/invitation/user/${this.currentUser.id}`);
            const result = await response.json();

            this.displayInvitations(result.invitations);
        } catch (error) {
            console.error('Ошибка загрузки приглашений:', error);
        }
    }

    displayInvitations(invitations) {
        const invitationsList = document.getElementById('invitations-list');
        
        if (!invitations || invitations.length === 0) {
            invitationsList.innerHTML = '<p class="empty-state">У вас пока нет созданных приглашений</p>';
            return;
        }

        const invitationsHTML = invitations.map(invitation => `
            <div class="invitation-item fade-in">
                <img src="${invitation.downloadUrl}" alt="Приглашение" onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjUwIiBoZWlnaHQ9IjE1MCIgdmlld0JveD0iMCAwIDI1MCAxNTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyNTAiIGhlaWdodD0iMTUwIiBmaWxsPSIjRjVGNUY1Ii8+Cjx0ZXh0IHg9IjEyNSIgeT0iNzUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+6JCo0J3QntCe0J7QniDQv9GA0LjQvNC10YIg0L/QvtC00L7Qu9GM0YfQtdC90LjQtTwvdGV4dD4KPC9zdmc+'">
                <div class="invitation-info">
                    <div class="invitation-date">${new Date(invitation.createdAt).toLocaleDateString('ru-RU')}</div>
                </div>
                <div class="invitation-actions">
                    <button class="btn btn-outline" onclick="app.downloadInvitationFile('${invitation.filename}')">
                        📥 Скачать
                    </button>
                    <button class="btn btn-primary" onclick="app.shareInvitationFile('${invitation.downloadUrl}')">
                        📤 Поделиться
                    </button>
                </div>
            </div>
        `).join('');

        invitationsList.innerHTML = invitationsHTML;
    }

    downloadInvitationFile(filename) {
        const link = document.createElement('a');
        link.href = `/api/invitation/download/${filename}`;
        link.download = `приглашение_${filename}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    shareInvitationFile(downloadUrl) {
        this.currentInvitation = { downloadUrl };
        this.showShareModal();
    }

    showLoading() {
        document.getElementById('loading').style.display = 'flex';
    }

    hideLoading() {
        document.getElementById('loading').style.display = 'none';
    }

    showNotification(message, type = 'success') {
        // Удаляем существующие уведомления
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notification => notification.remove());

        // Создаем новое уведомление
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;

        document.body.appendChild(notification);

        // Автоматически скрываем через 3 секунды
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 3000);
    }
}

// Инициализация приложения при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.app = new VKInvitationApp();
});

// Обработка ошибок
window.addEventListener('error', (event) => {
    console.error('Ошибка приложения:', event.error);
});

// Обработка необработанных промисов
window.addEventListener('unhandledrejection', (event) => {
    console.error('Необработанная ошибка промиса:', event.reason);
});