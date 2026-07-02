document.addEventListener('DOMContentLoaded', async () => {
    const user = await Layout.initLk('materials');
    if (!user) return;

    let filter = 'all';
    const tabs = document.querySelectorAll('.filter-tab');

    tabs.forEach((tab) => {
        tab.addEventListener('click', async () => {
            tabs.forEach((t) => t.classList.remove('active'));
            tab.classList.add('active');
            filter = tab.dataset.filter;
            await loadMaterials(filter);
        });
    });

    await loadMaterials(filter);
});

async function loadMaterials(filter) {
    const container = document.getElementById('materialsList');
    try {
        const items = await Api.getAllMaterials(filter);
        if (!items.length) {
            container.innerHTML = '<p class="empty-state">Материалы не найдены</p>';
            return;
        }
        container.innerHTML = items
            .map((m) => {
                const icon =
                    m.category === 'recordings'
                        ? 'fa-play-circle'
                        : m.type === 'pdf'
                          ? 'fa-file-pdf'
                          : 'fa-link';
                return `
            <div class="material-item">
                <div class="material-item__icon"><i class="fas ${icon}"></i></div>
                <div style="flex:1">
                    <strong>${Utils.escapeHtml(m.title)}</strong>
                    <div class="lesson-item__meta">${Utils.escapeHtml(m.courseTitle)} → ${Utils.escapeHtml(m.lessonTitle)}</div>
                </div>
                <a href="${m.url}" target="_blank" rel="noopener" class="btn btn--outline btn--sm">Открыть</a>
            </div>`;
            })
            .join('');
    } catch (err) {
        container.innerHTML = `<p class="empty-state">${Utils.escapeHtml(err.message)}</p>`;
    }
}
