// Показываем уведомление через 3 секунды
setTimeout(() => {
    document.getElementById('notification').classList.add('active');
}, 3000);

// Закрытие по кнопке
document.getElementById('notificationClose').addEventListener('click', function() {
    document.getElementById('notification').classList.remove('active');
});

// Дополнительно: закрытие при клике вне уведомления
document.addEventListener('click', function(e) {
    const notification = document.getElementById('notification');
    if (!notification.contains(e.target) && notification.classList.contains('active')) {
        notification.classList.remove('active');
    }
});

// Бургер меню
const burgerMenu = document.getElementById('burgerMenu');
const nav = document.getElementById('nav');

burgerMenu.addEventListener('click', function() {
    this.classList.toggle('active');
    nav.classList.toggle('active');
});

// Закрытие меню при клике на ссылку
const navLinks = document.querySelectorAll('.nav__link');
navLinks.forEach(link => {
    link.addEventListener('click', function() {
        burgerMenu.classList.remove('active');
        nav.classList.remove('active');
    });
});