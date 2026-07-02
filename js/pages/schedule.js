let viewMode = 'week';

document.addEventListener('DOMContentLoaded', async () => {
    const user = await Layout.initLk('schedule');
    if (!user) return;

    document.querySelectorAll('[data-view]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            document.querySelectorAll('[data-view]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            viewMode = btn.dataset.view;
            await render();
        });
    });

    document.getElementById('exportCalendar')?.addEventListener('click', () => exportIcs());

    await render();
    setInterval(render, 60000);
});

async function render() {
    const list = document.getElementById('scheduleList');
    try {
        const events = await Api.getSchedule(viewMode);
        if (!events.length) {
            list.innerHTML = '<p class="empty-state">Нет занятий в выбранном периоде</p>';
            return;
        }
        list.innerHTML = events.map(renderEvent).join('');
    } catch (err) {
        list.innerHTML = `<p class="empty-state">${Utils.escapeHtml(err.message)}</p>`;
    }
}

function renderEvent(e) {
    const link = Utils.getScheduleLinkState(e);
    let actionHtml = '';
    if (link.type === 'join') {
        actionHtml = `<a href="${link.url}" target="_blank" class="btn btn--primary btn--sm">${link.label}</a>`;
    } else if (link.type === 'recording') {
        actionHtml = `<a href="${link.url}" class="btn btn--outline btn--sm">${link.label}</a>`;
    } else {
        actionHtml = `<span class="badge badge--muted">${link.label}</span>`;
    }
    return `
        <div class="schedule-event">
            <div class="section-header" style="margin-bottom:8px">
                <strong>${Utils.escapeHtml(e.title)}</strong>
                ${actionHtml}
            </div>
            <p class="lesson-item__meta">${Utils.escapeHtml(e.courseTitle)}</p>
            <p class="lesson-item__meta">${Utils.formatDateTime(e.startsAt)}</p>
        </div>`;
}

async function exportIcs() {
    try {
        const events = await Api.getSchedule('month');
        let ics = 'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Evrikon//RU\n';
        for (const e of events) {
            const start = new Date(e.startsAt);
            const end = new Date(start.getTime() + (e.durationMinutes || 60) * 60000);
            ics += `BEGIN:VEVENT\nDTSTART:${formatIcsDate(start)}\nDTEND:${formatIcsDate(end)}\nSUMMARY:${e.title}\nEND:VEVENT\n`;
        }
        ics += 'END:VCALENDAR';
        const blob = new Blob([ics], { type: 'text/calendar' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'evrikon-schedule.ics';
        a.click();
    } catch (err) {
        Layout.showToast(err.message, 'error');
    }
}

function formatIcsDate(d) {
    return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}
