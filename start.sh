#!/bin/bash

echo "🎉 Запуск VK Генератора Приглашений"
echo "======================================"

# Проверяем наличие Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js не установлен. Пожалуйста, установите Node.js 16+"
    exit 1
fi

# Проверяем версию Node.js
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Требуется Node.js версии 16 или выше. Текущая версия: $(node -v)"
    exit 1
fi

echo "✅ Node.js версии $(node -v) найден"

# Проверяем наличие npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm не установлен"
    exit 1
fi

echo "✅ npm найден"

# Проверяем наличие .env файла
if [ ! -f .env ]; then
    echo "⚠️  Файл .env не найден. Создаю из примера..."
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "✅ Файл .env создан из .env.example"
        echo "⚠️  Пожалуйста, отредактируйте .env файл и укажите ваши данные VK API"
    else
        echo "❌ Файл .env.example не найден"
        exit 1
    fi
fi

# Устанавливаем зависимости если node_modules не существует
if [ ! -d "node_modules" ]; then
    echo "📦 Установка зависимостей..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Ошибка установки зависимостей"
        exit 1
    fi
    echo "✅ Зависимости установлены"
else
    echo "✅ Зависимости уже установлены"
fi

# Создаем папку для сгенерированных изображений
if [ ! -d "public/generated" ]; then
    echo "📁 Создание папки для изображений..."
    mkdir -p public/generated
    echo "✅ Папка public/generated создана"
fi

# Проверяем права на запись
if [ ! -w "public/generated" ]; then
    echo "⚠️  Нет прав на запись в папку public/generated"
    echo "💡 Попробуйте: chmod 755 public/generated"
fi

echo ""
echo "🚀 Запуск приложения..."
echo "📱 Приложение будет доступно по адресу: http://localhost:3000"
echo "🔧 Для остановки нажмите Ctrl+C"
echo ""

# Запускаем приложение
npm start