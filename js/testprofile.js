// Данные пользователя (в реальном приложении будут получаться с сервера)
const userData = {
    name: "Иван Иванов",
    role: "Ученик",
    avatar: "https://via.placeholder.com/50",
    stats: {
        progress: 68,
        coursesCompleted: 4,
        totalCourses: 7,
        averageScore: 8.2,
        daysToExam: 124
    },
    courses: [
        {
            id: 1,
            title: "Основы экономики",
            description: "Базовый курс по основам экономической теории для подготовки к ОГЭ.",
            progress: 75,
            image: "https://via.placeholder.com/400x150"
        },
        {
            id: 2,
            title: "Финансовая грамотность",
            description: "Курс по управлению личными финансами и инвестициям.",
            progress: 42,
            image: "https://via.placeholder.com/400x150"
        },
        {
            id: 3,
            title: "Олимпиадная экономика",
            description: "Продвинутый курс для подготовки к олимпиадам по экономике.",
            progress: 15,
            image: "https://via.placeholder.com/400x150"
        }
    ],
    tasks: [
        {
            id: 1,
            title: "Тест по макроэкономике",
            deadline: "2025-05-15",
            completed: false,
            urgent: true
        },
        {
            id: 2,
            title: "Эссе по финансовым рынкам",
            deadline: "2025-05-20",
            completed: false,
            urgent: false
        },
        {
            id: 3,
            title: "Решение задач по спросу и предложению",
            deadline: "2025-05-10",
            completed: true,
            urgent: false
        },
        {
            id: 4,
            title: "Подготовка к пробному ОГЭ",
            deadline: "2025-05-25",
            completed: false,
            urgent: false
        }
    ],
    events: [
        {
            id: 1,
            title: "Онлайн-урок по макроэкономике",
            date: "2025-05-21",
            time: "14:00"
        },
        {
            id: 2,
            title: "Консультация с преподавателем",
            date: "2025-05-21",
            time: "16:30"
        }
    ]
};

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    // Заполняем данные пользователя
    document.querySelector('.user-name').textContent = userData.name;
    document.querySelector('.user-role').textContent = userData.role;
    document.querySelector('.user-avatar').src = userData.avatar;

    // Генерируем плашки статистики
    generateStatsCards();
    
    // Генерируем карточки курсов
    generateCourses();
    
    // Генерируем список задач
    generateTasks();
    
    // Инициализируем календарь
    initCalendar();
});

// Функция для генерации плашек статистики
function generateStatsCards() {
    const statsContainer = document.getElementById('stats-cards');
    const stats = userData.stats;
    
    statsContainer.innerHTML = `
        <div class="stats-card">
            <h3 class="stats-card__title">Прогресс обучения</h3>
            <div class="stats-card__value">${stats.progress}%</div>
            <div class="stats-card__progress">
                <div class="stats-card__progress-bar" style="width: ${stats.progress}%;"></div>
            </div>
        </div>
        <div class="stats-card">
            <h3 class="stats-card__title">Пройдено курсов</h3>
            <div class="stats-card__value">${stats.coursesCompleted}/${stats.totalCourses}</div>
            <div class="stats-card__progress">
                <div class="stats-card__progress-bar" style="width: ${Math.round(stats.coursesCompleted/stats.totalCourses*100)}%;"></div>
            </div>
        </div>
        <div class="stats-card">
            <h3 class="stats-card__title">Средний балл</h3>
            <div class="stats-card__value">${stats.averageScore}</div>
            <div class="stats-card__progress">
                <div class="stats-card__progress-bar" style="width: ${stats.averageScore/10*100}%;"></div>
            </div>
        </div>
        <div class="stats-card">
            <h3 class="stats-card__title">Дней до ОГЭ</h3>
            <div class="stats-card__value">${stats.daysToExam}</div>
            <div class="stats-card__progress">
                <div class="stats-card__progress-bar" style="width: ${100 - (stats.daysToExam/365*100)}%;"></div>
            </div>
        </div>
    `;
}

// Функция для генерации карточек курсов
function generateCourses() {
    const coursesContainer = document.getElementById('courses-grid');
    
    userData.courses.forEach(course => {
        const courseElement = document.createElement('div');
        courseElement.className = 'course-card';
        courseElement.innerHTML = `
            <img src="${course.image}" alt="${course.title}" class="course-card__image">
            <div class="course-card__content">
                <h3 class="course-card__title">${course.title}</h3>
                <p class="course-card__description">${course.description}</p>
                
                <div class="course-card__progress">
                    <div class="progress-text">
                        <span>Прогресс</span>
                        <span>${course.progress}%</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-bar__fill" style="width: ${course.progress}%;"></div>
                    </div>
                </div>
                
                <a href="#" class="btn btn--primary course-card__btn">Продолжить</a>
            </div>
        `;
        coursesContainer.appendChild(courseElement);
    });
}

// Функция для генерации списка задач
function generateTasks() {
    const tasksContainer = document.getElementById('tasks-list');
    
    userData.tasks.forEach(task => {
        const taskElement = document.createElement('li');
        taskElement.className = `task-item ${task.completed ? 'task-completed' : ''} ${task.urgent ? 'task-urgent' : ''}`;
        
        const deadlineDate = new Date(task.deadline);
        const deadlineFormatted = deadlineDate.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'numeric',
            year: 'numeric'
        });
        
        taskElement.innerHTML = `
            <div class="task-info">
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                <div>
                    <div class="task-title">${task.title}</div>
                    <div class="task-deadline">До ${deadlineFormatted}</div>
                </div>
            </div>
            <div class="task-actions">
                <button class="task-btn"><i class="fas fa-edit"></i></button>
                <button class="task-btn"><i class="fas fa-trash-alt"></i></button>
            </div>
        `;
        
        // Добавляем обработчик изменения статуса задачи
        const checkbox = taskElement.querySelector('.task-checkbox');
        checkbox.addEventListener('change', function() {
            taskElement.classList.toggle('task-completed');
            task.completed = this.checked;
            // Здесь можно добавить обновление на сервере
        });
        
        tasksContainer.appendChild(taskElement);
    });
}

// Функция для инициализации календаря
function initCalendar() {
    let currentDate = new Date();
    let currentYear = currentDate.getFullYear();
    let currentMonth = currentDate.getMonth();
    
    // Генерируем календарь для текущего месяца
    generateCalendar(currentYear, currentMonth);
    
    // Обработчики для кнопок навигации
    document.getElementById('prev-month').addEventListener('click', function() {
        currentMonth--;
        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }
        generateCalendar(currentYear, currentMonth);
    });
    
    document.getElementById('next-month').addEventListener('click', function() {
        currentMonth++;
        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        }
        generateCalendar(currentYear, currentMonth);
    });
}

// Функция для генерации календаря
function generateCalendar(year, month) {
    const calendarBody = document.getElementById('calendar-body');
    const currentMonthElement = document.getElementById('current-month');
    
    // Очищаем календарь
    calendarBody.innerHTML = '';
    
    // Устанавливаем текущий месяц и год
    const currentDate = new Date(year, month);
    currentMonthElement.textContent = currentDate.toLocaleString('ru-RU', {
        month: 'long',
        year: 'numeric'
    }).replace(/^./, c => c.toUpperCase());
    
    // Получаем первый день месяца и количество дней в месяце
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    // Корректируем первый день недели (Пн = 0, Вс = 6)
    const firstDayIndex = firstDay === 0 ? 6 : firstDay - 1;
    
    // Получаем количество дней в предыдущем месяце
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    // Получаем текущую дату для сравнения
    const today = new Date();
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
    
    let date = 1;
    let nextMonthDate = 1;
    
    // Создаем строки календаря
    for (let i = 0; i < 6; i++) {
        // Прерываем цикл если все дни месяца отображены
        if (date > daysInMonth) break;
        
        const row = document.createElement('tr');
        
        // Создаем ячейки для дней недели
        for (let j = 0; j < 7; j++) {
            const cell = document.createElement('td');
            
            if (i === 0 && j < firstDayIndex) {
                // Дни предыдущего месяца
                const prevDate = daysInPrevMonth - (firstDayIndex - j - 1);
                cell.innerHTML = `<div class="calendar-day other-month">${prevDate}</div>`;
                cell.classList.add('other-month');
            } else if (date > daysInMonth) {
                // Дни следующего месяца
                cell.innerHTML = `<div class="calendar-day other-month">${nextMonthDate}</div>`;
                cell.classList.add('other-month');
                nextMonthDate++;
            } else {
                // Дни текущего месяца
                const dayDiv = document.createElement('div');
                dayDiv.className = 'calendar-day';
                dayDiv.textContent = date;
                
                // Проверяем, является ли день сегодняшним
                if (isCurrentMonth && date === today.getDate()) {
                    dayDiv.classList.add('today');
                    updateSelectedDate(date, month, year);
                }
                
                // Проверяем, есть ли события в этот день
                const hasEvent = userData.events.some(event => {
                    const eventDate = new Date(event.date);
                    return eventDate.getDate() === date && 
                           eventDate.getMonth() === month && 
                           eventDate.getFullYear() === year;
                });
                
                if (hasEvent) {
                    dayDiv.classList.add('has-event');
                }
                
                // Добавляем обработчик клика
                dayDiv.addEventListener('click', function() {
                    updateSelectedDate(date, month, year);
                });
                
                cell.appendChild(dayDiv);
                date++;
            }
            
            row.appendChild(cell);
        }
        
        calendarBody.appendChild(row);
    }
}

// Функция для обновления выбранной даты
function updateSelectedDate(day, month, year) {
    const selectedDateElement = document.getElementById('selected-date');
    const date = new Date(year, month, day);
    
    selectedDateElement.textContent = date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
    
    // Обновляем список событий
    updateEventsList(date);
    
    // Обновляем выделение в календаре
    const calendarDays = document.querySelectorAll('.calendar-day');
    calendarDays.forEach(day => {
        day.classList.remove('current-day');
    });
    
    event.target.classList.add('current-day');
}

// Функция для обновления списка событий
function updateEventsList(date) {
    const eventsList = document.getElementById('events-list');
    
    // Фильтруем события по выбранной дате
    const filteredEvents = userData.events.filter(event => {
        const eventDate = new Date(event.date);
        return eventDate.getDate() === date.getDate() && 
               eventDate.getMonth() === date.getMonth() && 
               eventDate.getFullYear() === date.getFullYear();
    });
    
    if (filteredEvents.length > 0) {
        eventsList.innerHTML = filteredEvents.map(event => `
            <div class="calendar-event">
                <span class="event-time">${event.time}</span> - ${event.title}
            </div>
        `).join('');
    } else {
        eventsList.innerHTML = '<div class="calendar-event">Нет событий на выбранную дату</div>';
    }
}